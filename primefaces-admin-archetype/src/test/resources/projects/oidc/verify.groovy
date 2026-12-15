def app = new File(basedir, 'project/oidc-portal')
def read = { path -> new File(app, path).getText('UTF-8') }
def local = false
assert read('pom.xml').contains('quarkus-elytron-security-properties-file') == local
assert read('pom.xml').contains('quarkus-oidc') == !local
assert read('config/application.properties').contains('%dev.quarkus.oidc.credentials.secret=')
assert new File(app, 'dev/portal-realm.json').isFile() == !local
assert read('src/main/resources/application.properties').contains('quarkus.oidc.application-type=web-app')
assert read('src/main/resources/META-INF/resources/index.xhtml').contains('SECURITY.md#development-accounts')
assert read('SECURITY.md').contains('## Development accounts')
assert read('scripts/smoke.cjs').contains("const auth = 'oidc';")
return true
