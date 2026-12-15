# PrimeFaces Admin

A Quarkus and PrimeFaces 17 starter with responsive navigation,
six native presets, English and Spanish translations, optional sign-in and
themed error pages. Use JDK 21 or newer and the included Maven wrapper.

Both applications use the same [PrimeFaces Admin Core](../primefaces-admin-core/README.md)
JAR. From this directory, install it once and repeat after edits to core.
Restart dev mode after reinstalling the JAR.

```sh
./mvnw -f ../primefaces-admin-core/pom.xml clean install
```

```sh
./mvnw quarkus:dev
```

Open [Home](http://localhost:8082/index.xhtml). Edit `index.xhtml` to replace
the welcome card. The web root is `src/main/resources/META-INF/resources`.

- [Optional authentication](SECURITY.md) explains guest access, form login, Basic and OIDC.
- [Developer cookbook](docs/cookbook.md) covers pages, navigation, authentication, formatting, messages and deployment.
- [Theme installation](docs/themes.md) covers installing a complete PrimeFaces theme and [branding your portal](docs/themes.md#brand-the-portal).
- [Configuration and source layout](ARCHITECTURE.md) covers the main extension points.

The sidebar offers color scheme, language, date/time and navigation. To enable the optional
PrimeFaces configurator, set `app.features.theme-preferences=true`.
See [Editing preferences](ARCHITECTURE.md#editing-preferences) to replace
the sidebar with your own page and connect a storage provider.

## Start a separate application

The [release guide](../primefaces-admin-archetype/RELEASE.md) covers all five modules,
the four authentication modes and upgrades to existing portals.

Use the [Maven archetype](../primefaces-admin-archetype/README.md) to generate
a project with its own coordinates, Java package and application name.
From the repository root, install the core and archetype once.

```sh
./primefaces-admin-starter/mvnw -f pom.xml -pl :primefaces-admin-core,:primefaces-admin-archetype clean install
```

From a directory outside a Maven project, run the following with JDK 21+
and Maven. The generated application includes its own Maven wrapper.

```sh
mvn -B org.apache.maven.plugins:maven-archetype-plugin:3.4.1:generate \
  -DarchetypeCatalog=local \
  -DarchetypeGroupId=io.github.mullet \
  -DarchetypeArtifactId=primefaces-admin-archetype \
  -DarchetypeVersion=17.0.0-M2-SNAPSHOT \
  -DgroupId=org.example -DartifactId=helpdesk -Dversion=1.0.0-SNAPSHOT \
  -Dpackage=org.example.helpdesk -DapplicationName="Help Desk"
cd helpdesk
./mvnw clean verify
./mvnw quarkus:dev
```

The existing Python helper remains available for local copies. Change the HTTP
port if running two applications at once.

The [separate demo](../primefaces-admin-demo/README.md) retains the dashboard,
service requests, table, board, wizard, regional formatting and theme switcher.
Browse [optional theme files](../primefaces-admin-themes/README.md) to install
Ocean or Faces Security. Generated projects include one only when you supply its file.

## Browser checks

With the development server running, use another terminal with Node.js and
Google Chrome installed.

```sh
npm install --no-save --no-package-lock playwright
node scripts/smoke.cjs
node scripts/locales.cjs
node scripts/preferences.cjs
node scripts/date-time.cjs
```

Set `BASE_URL` to test another local port. The checks expect a fresh starter,
guest access, the default application palette and the default preferences panel.
Use `./mvnw clean verify` for the Java tests and packaged application.

[MIT License](../LICENSE) · [Third-party notices](../THIRD-PARTY-NOTICES.md)
