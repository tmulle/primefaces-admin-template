def app = new File(basedir, 'project/form-portal')
def read = { path -> new File(app, path).getText('UTF-8') }
def local = true
assert read('pom.xml').contains('quarkus-elytron-security-properties-file') == local
assert read('pom.xml').contains('quarkus-oidc') == !local
assert new File(app, 'config/application.properties').isFile() == local
assert new File(app, 'dev/portal-realm.json').isFile() == !local
assert read('src/main/resources/application.properties').contains('quarkus.http.auth.form.enabled=true')
assert read('src/main/resources/META-INF/resources/index.xhtml').contains('SECURITY.md#development-accounts')
assert read('SECURITY.md').contains('## Development accounts')
assert read('scripts/smoke.cjs').contains("const auth = 'form';")
assert read('src/main/resources/application.properties').contains('quarkus.security.users.embedded.enabled=true')
assert !read('src/main/resources/application.properties').contains('admin-demo')
assert read('config/application.properties').contains('%dev.quarkus.security.users.embedded.users.samantha=')
return true
