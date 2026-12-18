import java.nio.file.Files

// Resolve one compatible pair before writing any provider-specific configuration.
def auth = request.properties.getProperty('auth', 'none')
if (auth == 'guest') auth = 'none'
def localUsers = auth in ['form', 'basic']
def store = request.properties.getProperty('identityStore', 'auto')
def expectedStore = localUsers ? 'properties' : 'none'
if (!(auth in ['none', 'form', 'basic', 'oidc'])) {
    throw new IllegalArgumentException('Choose -Dauth=none, form, basic or oidc.')
}
if (store != 'auto' && store != expectedStore) {
    throw new IllegalArgumentException("Incompatible -Dauth=${auth} and -DidentityStore=${store}. Omit identityStore or use ${expectedStore}.")
}

def project = new File(request.outputDirectory, request.artifactId)
Files.move(new File(project, 'gitignore.txt').toPath(), new File(project, '.gitignore').toPath())

// Maven copies archive entries without preserving executable permissions.
def wrapper = new File(project, 'mvnw')
if (File.separator == '/' && !wrapper.canExecute() && !wrapper.setExecutable(true, false)) {
    throw new IOException("Could not make the Maven wrapper executable at " + wrapper)
}

// Keep Quarkus property expressions and all Faces resources out of Velocity.
def settings = new File(project, 'src/main/resources/application.properties')
def name = request.properties.getProperty('applicationName')
settings.setText(settings.getText('UTF-8').replace('app.name=PrimeFaces Admin', 'app.name=' + name), 'UTF-8')

// A custom theme is a Faces resource library, independent of the shell stylesheet.
def theme = request.properties.getProperty('theme', 'aura')
def source = request.properties.getProperty('themeFile', 'none')
def properties = settings.getText('UTF-8')
def presets = properties.readLines().find { it.startsWith('app.theme.presets=') }
def builtIn = presets.substring(presets.indexOf('=') + 1).split(',').contains(theme)
if (!(theme ==~ /[a-z][a-z0-9-]*/)) {
    throw new IllegalArgumentException('Use a lowercase theme name starting with a letter, followed by letters, digits or hyphens.')
}
if (source != 'none') {
    if (builtIn) {
        throw new IllegalArgumentException('Choose a unique -Dtheme name for your custom stylesheet.')
    }
    def css = new File(source)
    if (!css.absolute || !css.isFile() || !css.canRead() || !css.name.endsWith('.css')) {
        throw new IllegalArgumentException('Supply an absolute path to a readable .css file with -DthemeFile.')
    }
    def tokens = css.getText('UTF-8')
    if (!tokens.contains('primefaces.tokens') || !tokens.contains('--p-primary-color') ||
            !tokens.contains('--p-surface-0') || !tokens.contains('--p-button-primary-background')) {
        throw new IllegalArgumentException('Supply a complete PrimeFaces 17 theme, including the token layer, surface, primary and button tokens.')
    }
    def target = new File(project, "src/main/resources/META-INF/resources/primefaces-${theme}/theme.css").toPath()
    Files.createDirectories(target.parent)
    Files.copy(css.toPath(), target)
    settings.setText(properties.replace(presets, presets + ',' + theme), 'UTF-8')
} else if (!builtIn) {
    throw new IllegalArgumentException("Unknown theme '${theme}'. Supply -DthemeFile=/absolute/path/to/theme.css.")
}

def web = new File(project, 'src/main/resources/META-INF/web.xml')
web.setText(web.getText('UTF-8').replace('<param-value>aura</param-value>', "<param-value>${theme}</param-value>"), 'UTF-8')

// Guest applications keep the starter's public home page and protected routes.
if (auth == 'none') return

// Keep the generated browser checks independent of the server's reported mode.
['smoke.cjs', 'locales.cjs'].each { script ->
    def check = new File(project, 'scripts/' + script)
    check.setText(check.getText('UTF-8').replace("const auth = 'none';", "const auth = '${auth}';"), 'UTF-8')
}

def extension = localUsers ? 'quarkus-elytron-security-properties-file' : 'quarkus-oidc'
def pom = new File(project, 'pom.xml')
def anchor = '<artifactId>quarkus-security</artifactId>'
pom.setText(pom.getText('UTF-8').replace(anchor, anchor + """
        </dependency>
        <dependency>
            <groupId>io.quarkus</groupId>
            <artifactId>${extension}</artifactId>"""), 'UTF-8')

def config = [
    form: '''
quarkus.http.auth.form.enabled=true
quarkus.http.auth.form.login-page=/login.xhtml
quarkus.http.auth.form.error-page=/login.xhtml?failed=true
quarkus.http.auth.form.landing-page=/profile.xhtml
quarkus.http.auth.form.http-only-cookie=true
quarkus.http.auth.form.timeout=30M
quarkus.http.auth.form.new-cookie-interval=0S
''',
    basic: '''
app.auth.login-page=/profile
quarkus.http.auth.basic=true
''',
    oidc: '''
app.auth.login-page=/profile
app.auth.logout-path=/auth/logout
quarkus.http.auth.permission.logout.paths=/auth/logout
quarkus.http.auth.permission.logout.policy=authenticated
quarkus.oidc.application-type=web-app
quarkus.oidc.token.refresh-expired=true
quarkus.oidc.token.refresh-token-time-skew=${app.session.warning-duration}
quarkus.oidc.token.principal-claim=preferred_username
quarkus.oidc.roles.source=accesstoken
quarkus.oidc.roles.role-claim-path=realm_access/roles
quarkus.oidc.authentication.restore-path-after-redirect=true
quarkus.oidc.logout.path=${app.auth.logout-path}
quarkus.oidc.logout.post-logout-path=/index.xhtml

# Isolate the development realm from other local Quarkus applications.
%dev.quarkus.keycloak.devservices.shared=false
%dev.quarkus.keycloak.devservices.realm-path=dev/portal-realm.json
%dev.quarkus.keycloak.devservices.realm-name=portal
%dev.quarkus.oidc.client-id=portal
%prod.quarkus.oidc.auth-server-url=${OIDC_ISSUER}
%prod.quarkus.oidc.client-id=${OIDC_CLIENT_ID}
%prod.quarkus.oidc.credentials.secret=${OIDC_CLIENT_SECRET}
'''
]
settings.append("\n# See SECURITY.md for ${auth} authentication and deployment settings.\napp.auth.mode=${auth}\n" + config[auth], 'UTF-8')
if (localUsers) {
    // A packaged login mechanism still needs a provider. Supply no default identities.
    settings.append("""
# Replace this empty provider when connecting your production identity store.
quarkus.security.users.embedded.enabled=true
""", 'UTF-8')
}
if (auth == 'oidc') {
    // Keep the local realm's client secret out of the application artifact.
    def devConfig = new File(project, 'config/application.properties')
    Files.createDirectories(devConfig.parentFile.toPath())
    devConfig.setText('%dev.quarkus.oidc.credentials.secret=local-portal-demo-secret\n', 'UTF-8')
}
if (auth == 'form') {
    def cookie = request.artifactId.replaceAll('[^a-zA-Z0-9_-]', '-')
    settings.append("quarkus.http.auth.form.cookie-name=${cookie}-auth\n", 'UTF-8')
}

def labels = [
    form: ['Form login', 'Acceso por formulario'],
    basic: ['HTTP Basic', 'HTTP Basic'],
    oidc: ['OpenID Connect', 'OpenID Connect']
]
def help = localUsers ?
    ['Development users and roles are in config/application.properties. See the accounts in the security guide.',
     'Los usuarios y roles de desarrollo están en config/application.properties. Consulta las cuentas en la guía de seguridad.'] :
    ['Keycloak provides development accounts and roles. See the security guide for the local realm and production settings.',
     'Keycloak gestiona las cuentas y los roles de desarrollo. Consulta la guía de seguridad para configurar el entorno local y la producción.']
['messages.properties', 'messages_es.properties'].eachWithIndex { file, i ->
    def bundle = new File(project, 'src/main/resources/' + file)
    bundle.setText(bundle.getText('UTF-8').replaceAll('(?m)^stepsAuth=.*', 'stepsAuth=' + labels[auth][i])
            .replaceAll('(?m)^stepsAuthHelp=.*', 'stepsAuthHelp=' + help[i]), 'UTF-8')
}
def guide = new File(project, 'SECURITY.md')
def intro = [
    form: 'Choose Sign in from the avatar menu. Quarkus handles the form submission and manages the login cookie. Use Sign out to end the session.',
    basic: 'Choose Sign in from the avatar menu to open the browser login prompt. Use a new private browser session to switch users. Browsers cache Basic credentials.',
    oidc: 'Start Docker or Podman before launching dev mode. Quarkus starts Keycloak and imports dev/portal-realm.json. Choose Sign in from the avatar menu. If you change port 8082, update the local redirect URIs in that file before starting dev mode.'
]
def deployment = localUsers ?
    'Quarkus reads the embedded users and roles from config/application.properties only in dev mode. The packaged provider has no sample users. Disable the embedded provider when replacing it with your production identity store. Use HTTPS.' :
    'Keycloak supplies the users and realm roles. Set OIDC_ISSUER, OIDC_CLIENT_ID and OIDC_CLIENT_SECRET for production. Register the login and logout redirects with your provider. Check role claim mappings before deploying.'
def section = """# ${labels[auth][0]}

## Development accounts

Run `./mvnw quarkus:dev` from the project root. ${intro[auth]}

| Username | Development password | Roles | Profile | Administration |
| --- | --- | --- | --- | --- |
| alex | user-demo | user | Allowed | Denied |
| samantha | admin-demo | admin | Allowed | Allowed |
| jordan | both-demo | admin, user | Allowed | Allowed |

Test `/profile.xhtml` and `/admin/index.xhtml` with each role. ${deployment}

The generated application already includes ${labels[auth][0]}. The configuration examples below are for switching providers. Keep the development accounts above when following this guide locally.

"""
def body = guide.getText('UTF-8')
guide.setText(section + body.substring(body.indexOf('## Choose an identity store')), 'UTF-8')
def readme = new File(project, 'README.md')
readme.setText(readme.getText('UTF-8').replace('## Next steps',
        "## ${labels[auth][0]}\n\n${intro[auth]}\n\n[Development accounts and deployment](SECURITY.md#development-accounts)\n\n## Next steps"), 'UTF-8')
def home = new File(project, 'src/main/resources/META-INF/resources/index.xhtml')
home.setText(home.getText('UTF-8').replace('SECURITY.md#choose-an-identity-store', 'SECURITY.md#development-accounts'), 'UTF-8')
