"""Build the reactor and exercise generated portals in disposable working directories."""
import argparse
import json
import os
from pathlib import Path
import shutil
import signal
import socket
import subprocess
import tempfile
import time
import zipfile
from contextlib import ExitStack, contextmanager
from http.client import HTTPConnection
from urllib.parse import urlparse
from xml.etree import ElementTree

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parents[1]
WRAPPER = ROOT / 'primefaces-admin-starter/mvnw'
WEB = Path('src/main/resources/META-INF/resources')
THEMES = ROOT / 'primefaces-admin-themes' / WEB
VERSION = ElementTree.parse(SCRIPTS.parent / 'pom.xml').findtext('{*}version')
# Generated projects run in a temporary directory outside the local Node module tree.
NODE_MODULES = SCRIPTS.parent / 'node_modules'


def run(directory, *args, env=None, failure=None):
    result = subprocess.run(args, cwd=directory, env=env, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, text=True, timeout=600)
    if failure:
        if not result.returncode or failure not in result.stdout:
            raise RuntimeError(f'Expected rejection containing {failure}\n{result.stdout[-3000:]}')
    elif result.returncode:
        raise RuntimeError(f'{args} failed in {directory}\n{result.stdout[-4000:]}')
    elif args[0] == 'node' and result.stdout.strip():
        print(result.stdout.strip(), flush=True)


def generate(work, name, *options, failure=None, version=VERSION):
    run(work, WRAPPER, '-B', 'org.apache.maven.plugins:maven-archetype-plugin:3.4.1:generate',
        '-DarchetypeCatalog=local', '-DarchetypeGroupId=io.github.mullet',
        '-DarchetypeArtifactId=primefaces-admin-archetype', f'-DarchetypeVersion={version}',
        '-DgroupId=org.example', f'-DartifactId={name}', '-Dversion=1.0.0',
        '-Dpackage=org.example.portal', *options, failure=failure)
    return work / name


def local_port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


@contextmanager
def server(app, *, dev=False, demo=False, disabled=False, port=None, options=None):
    port = port or local_port()
    url = f'http://127.0.0.1:{port}'
    flags = ['-Dquarkus.http.host=127.0.0.1', f'-Dquarkus.http.port={port}']
    if disabled:
        flags += [f'-Dapp.features.{section}-preferences=false'
                  for section in ('language', 'navigation', 'date-time', 'theme', 'appearance')]
    if dev:
        realm = app / 'dev/portal-realm.json'
        if realm.exists():
            realm.write_text(realm.read_text().replace(':8082/', f':{port}/'))
        cmd = ['./mvnw', '-B', '-Ddebug=false', *flags]
        if demo:
            cmd.append('-Pform')
        cmd.append('quarkus:dev')
    else:
        cmd = ['java', *flags, '-jar', 'target/quarkus-app/quarkus-run.jar']
    log = app / f'server-{port}.log'
    with log.open('w') as output:
        proc = subprocess.Popen(cmd, cwd=app, env={**os.environ, **(options or {})},
                                start_new_session=True, stdout=output, stderr=subprocess.STDOUT)
        try:
            for _ in range(150):
                if proc.poll() is not None:
                    break
                if 'Listening on: ' + url in log.read_text():
                    paths = [str(NODE_MODULES), os.environ.get('NODE_PATH', '')]
                    yield dict(os.environ, BASE_URL=url, NODE_PATH=os.pathsep.join(filter(None, paths)))
                    return
                time.sleep(1)
            raise RuntimeError(f'{app.name} failed to start\n{log.read_text()[-4000:]}')
        except Exception:
            # Include the first server-side error without dumping configuration or request logs.
            for line in log.read_text().splitlines():
                if ' ERROR ' in line:
                    print(line[:450], flush=True)
                    break
            raise
        finally:
            if proc.poll() is None:
                os.killpg(proc.pid, signal.SIGTERM)
                try:
                    proc.wait(timeout=30)
                except subprocess.TimeoutExpired:
                    os.killpg(proc.pid, signal.SIGKILL)
                    proc.wait()


def packaged_oidc(app, dev_url, port):
    """Reuse only the disposable local realm while the dev server owns its lifetime."""
    conn = HTTPConnection('127.0.0.1', urlparse(dev_url).port, timeout=15)
    try:
        conn.request('GET', '/profile.xhtml')
        challenge = urlparse(conn.getresponse().getheader('Location', ''))
    finally:
        conn.close()
    if challenge.hostname not in ('localhost', '127.0.0.1') or not challenge.path.startswith('/realms/portal/'):
        raise RuntimeError('Expected the isolated local Keycloak realm')
    client = json.loads((app / 'dev/portal-realm.json').read_text())['clients'][0]
    options = {'OIDC_ISSUER': f'{challenge.scheme}://{challenge.netloc}/realms/portal',
               'OIDC_CLIENT_ID': client['clientId'], 'OIDC_CLIENT_SECRET': client['secret']}
    with server(app, port=port, options=options) as env:
        run(app, 'node', SCRIPTS / 'release.cjs', 'oidc', 'default', env=env)
        run(app, 'node', SCRIPTS / 'security.cjs', 'oidc', 'packaged', env=env)
        run(app, 'node', 'scripts/smoke.cjs', env=env)


def register_callback(app):
    port = local_port()
    realm = app / 'dev/portal-realm.json'
    data = json.loads(realm.read_text())
    data['clients'][0]['redirectUris'].append(f'http://127.0.0.1:{port}/*')
    realm.write_text(json.dumps(data))
    return port


def inspect_notices(archive):
    for name in ('LICENSE', 'THIRD-PARTY-NOTICES.md'):
        if archive.read('META-INF/' + name) != (ROOT / name).read_bytes():
            raise RuntimeError(f'Incorrect {name} in {archive.filename}')


def inspect_artifact(app):
    jars = list((app / 'target/quarkus-app/app').glob('*.jar'))
    if not jars:
        raise RuntimeError(f'No packaged application JAR in {app}')
    for jar in jars:
        with zipfile.ZipFile(jar) as archive:
            inspect_notices(archive)
            for name in archive.namelist():
                if name.endswith(('.properties', '.json', '.xhtml')):
                    data = archive.read(name)
                    if any(x in data for x in [b'user-demo', b'admin-demo', b'both-demo', b'local-portal-demo-secret']):
                        raise RuntimeError(f'Development identity packaged in {jar.name} {name}')


def verify_coexistence(work, q3_version=None):
    """Exercise both installed archetypes without installing or publishing any artifact."""
    prefix, separator, qualifier = VERSION.rpartition('-Q')
    if not separator or qualifier.split('-')[0] not in ('3', '4'):
        raise ValueError(f'Expected a Q3 or Q4 Admin version, got {VERSION}')
    apps = []
    for major in ('3', '4'):
        version = f"{prefix}-Q{major}{qualifier[1:]}"
        if major == "3" and q3_version:
            version = q3_version
        app = generate(work, f'portal-q{major}', version=version)
        pom = ElementTree.parse(app / 'pom.xml')
        runtime = pom.findtext('{*}properties/{*}quarkus.version', '')
        core = pom.findtext("{*}dependencies/{*}dependency[{*}artifactId='primefaces-admin-core']/{*}version")
        if core != version or not runtime.startswith(major + '.') or pom.findtext('{*}version') != '1.0.0':
            raise RuntimeError(f'Unexpected versions in {app.name}: core={core}, Quarkus={runtime}')
        run(app, './mvnw', '-B', 'clean', 'verify')
        apps.append((app, version, runtime))
        print(f'Built {app.name} with {version} and Quarkus {runtime}', flush=True)

    # Keep both servers alive through both browser checks to catch cross-version conflicts.
    with ExitStack() as servers:
        environments = [servers.enter_context(server(app)) for app, _, _ in apps]
        for (app, version, runtime), env in zip(apps, environments):
            env.update(EXPECTED_ADMIN_VERSION=version, EXPECTED_QUARKUS_VERSION=runtime,
                       EXPECTED_APP_VERSION='1.0.0')
            run(app, 'node', 'scripts/smoke.cjs', env=env)
            print(f'{app.name} runtime versions verified at {env["BASE_URL"]}', flush=True)


def verify(work):
    print('Building the five modules and testing archetype generation', flush=True)
    run(ROOT, WRAPPER, '-B', '-f', 'pom.xml', 'clean', 'install')
    for module in ('core', 'themes', 'archetype'):
        artifact = 'primefaces-admin-' + module
        with zipfile.ZipFile(ROOT / artifact / 'target' / f'{artifact}-{VERSION}.jar') as archive:
            inspect_notices(archive)
    for auth, store in [('none', 'properties'), ('form', 'none'), ('basic', 'none'), ('oidc', 'properties')]:
        generate(work, 'invalid-' + auth, '-Dauth=' + auth, '-DidentityStore=' + store, failure='Incompatible')
    generate(work, 'missing-theme', '-Dtheme=unknown', failure='Unknown theme')
    generate(work, 'partial-theme', '-Dtheme=partial',
             '-DthemeFile=' + str(ROOT / 'primefaces-admin-starter' / WEB / 'resources/admin/application.css'),
             failure='complete PrimeFaces 17 theme')
    for mode, theme in [('guest', 'aura'), ('form', 'ocean'), ('basic', 'quarkus'), ('oidc', 'glass')]:
        print('Generating', mode, theme, flush=True)
        options = [] if mode == 'guest' else ['-Dauth=' + mode, '-Dtheme=' + theme]
        if theme in ('ocean', 'quarkus'):
            options.append('-DthemeFile=' + str(THEMES / ('primefaces-' + theme) / 'theme.css'))
        app = generate(work, mode + '-portal', *options)
        if theme in ('ocean', 'quarkus'):
            resource = Path('primefaces-' + theme) / 'theme.css'
            if (app / WEB / resource).read_bytes() != (THEMES / resource).read_bytes():
                raise RuntimeError(f'Incorrect custom theme copy: {theme}')
            if 'primefaces-admin-themes' in (app / 'pom.xml').read_text():
                raise RuntimeError('A copied theme must work without the themes JAR')
        run(app, './mvnw', '-B', 'clean', 'verify')
        inspect_artifact(app)
        if mode == 'oidc':
            prod_port = register_callback(app)
        with server(app, dev=True) as env:
            env['EXPECTED_THEME'] = theme
            run(app, 'node', SCRIPTS / 'appearance.cjs', env=env)
            run(app, 'node', SCRIPTS / 'security.cjs', mode, env=env)
            for test in ['smoke', 'locales'] + (['preferences', 'date-time'] if mode == 'guest' else []):
                run(app, 'node', f'scripts/{test}.cjs', env=env)
            if mode == 'oidc':
                packaged_oidc(app, env['BASE_URL'], prod_port)
        if mode != 'oidc':
            with server(app) as env:
                run(app, 'node', SCRIPTS / 'release.cjs', mode, 'default', env=env)
                run(app, 'node', 'scripts/smoke.cjs', env=env)
        if mode == 'guest':
            with server(app, disabled=True) as env:
                run(app, 'node', SCRIPTS / 'release.cjs', mode, 'disabled', env=env)
    demo = work / 'demo'
    shutil.copytree(ROOT / 'primefaces-admin-demo', demo, ignore=shutil.ignore_patterns('target', 'node_modules'))
    inspect_artifact(ROOT / 'primefaces-admin-demo')
    inspect_artifact(ROOT / 'primefaces-admin-starter')
    with server(demo, dev=True, demo=True) as env:
        run(demo, 'node', SCRIPTS / 'appearance.cjs', 'demo', env=env)
        for test in ['smoke', 'navigation', 'date-time', 'idle', 'changes', 'notifications', 'locales']:
            run(demo, 'node', f'scripts/{test}.cjs', env=env)
    # The account test needs an empty in-memory preference store.
    with server(demo, dev=True, demo=True) as env:
        run(demo, 'node', 'scripts/preference-accounts.cjs', env=env)
    print('Release checks passed', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--coexistence', action='store_true',
                        help='Test both locally installed Q3 and Q4 archetypes without reinstalling')
    parser.add_argument('--q3-version', help='Installed Q3 archetype when its milestone differs from Q4')
    args = parser.parse_args()
    if args.q3_version and not args.coexistence:
        parser.error('--q3-version requires --coexistence')
    if os.name != 'posix':
        raise SystemExit('Run this local browser suite on macOS or Linux.')
    run(SCRIPTS.parent, 'node', '-e', "require('playwright')")
    with tempfile.TemporaryDirectory(prefix='admin-verify-') as temp:
        if args.coexistence:
            verify_coexistence(Path(temp), args.q3_version)
        else:
            verify(Path(temp))
