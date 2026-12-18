// Keep reactor verification independent of a previously installed core snapshot.
def app = new File(basedir, 'project/service-portal')
def content = { path -> new File(app, path).getText('UTF-8') }
def pom = content('pom.xml')
assert content('LICENSE').contains('PrimeFaces Admin contributors')
assert content('THIRD-PARTY-NOTICES.md').contains('Apache Maven Wrapper')
assert content('README.md').contains('[MIT License](LICENSE)')
assert pom.contains('<name>MIT License</name>')
assert pom.contains('<directory>${project.basedir}</directory>')
assert pom.contains('<groupId>org.example</groupId>')
assert pom.contains('<artifactId>service-portal</artifactId>')
assert pom.contains('<version>1.2.3-SNAPSHOT</version>')
assert pom.contains('<name>Service Portal</name>')
assert pom.contains('<groupId>io.github.mullet</groupId>')
assert pom.contains('<artifactId>primefaces-admin-core</artifactId>')
assert pom.contains('${project.artifactId}')
assert content('src/main/java/org/example/support/portal/PortalUser.java').contains('import io.github.mullet.admin.view.CurrentUser;')
assert content('src/main/java/org/example/support/security/AdminAccessFilter.java').contains('import org.example.support.portal.ApplicationSettings;')
assert content('src/test/java/org/example/support/portal/BundleTest.java').contains('package org.example.support.portal;')
assert content('src/main/resources/application.properties').contains('app.name=Service Portal')
assert content('src/main/resources/application.properties').contains('${quarkus.application.version}')
assert content('src/main/resources/META-INF/resources/template/menu.xhtml').contains('<h:link id="m_home"')
assert content('src/main/resources/META-INF/resources/template/topbar.xhtml').contains('#{app.name}')
assert !new File(app, 'src/main/resources/META-INF/resources/examples').exists()
assert new File(app, '.gitignore').isFile()
assert new File(app, '.mvn/wrapper/maven-wrapper.properties').isFile()
assert new File(app, 'mvnw.cmd').isFile()
assert File.separator != '/' || new File(app, 'mvnw').canExecute()
assert content('README.md').contains('## Next steps')
assert content('README.md').contains('ARCHITECTURE.md#reading-the-regional-summary')
assert content('ARCHITECTURE.md').contains('### Reading the regional summary')
['messages.properties', 'messages_es.properties'].each { bundle ->
    assert content('src/main/resources/' + bundle).contains('dtIso=ISO 8601')
}
assert content('README.md').contains('docs/themes.md#install-your-own-theme')
assert content('docs/themes.md').contains('## Install your own theme')
assert content('SECURITY.md').contains('## Choose an identity store')
assert content('src/main/resources/META-INF/resources/index.xhtml').contains('id="next-steps"')
def web = content('src/main/resources/META-INF/web.xml')
assert web =~ /primefaces.THEME<\/param-name>\s*<param-value>aura</
assert web =~ /primefaces.THEME_CONFIGURATOR<\/param-name>\s*<param-value>false</
assert !new File(app, 'dev/portal-realm.json').exists()
assert !new File(app, 'config/application.properties').exists()
assert !pom.contains('quarkus-oidc')
assert !pom.contains('quarkus-elytron-security-properties-file')
// The core JAR supplies the layout assets. Only the application stylesheet belongs here.
def resources = 'src/main/resources/META-INF/resources'
def admin = new File(app, resources + '/resources/admin')
assert admin.list().toList() == ['application.css']
def styles = new File(admin, 'application.css').getText('UTF-8')
assert styles.count('--app-menu-indicator:') == 4
assert !styles.replaceAll(/(?s)\/\*.*?\*\//, '').contains('--app-menu-indicator:')
['template', 'error'].each { view ->
    assert content(resources + '/template/' + view + '.xhtml').contains('library="admin" name="application.css"')
}
return true
