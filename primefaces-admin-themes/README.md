# PrimeFaces Admin themes

This optional resource JAR provides two complete PrimeFaces 17.0.0-M2 themes.
The [demo](../primefaces-admin-demo/README.md) uses the JAR. The starter
and shared core have no dependency on it.

| Theme file | Appearance |
| --- | --- |
| [Ocean](src/main/resources/META-INF/resources/primefaces-ocean/theme.css) | Teal accents, dark navigation and cool surfaces |
| [Security](src/main/resources/META-INF/resources/primefaces-security/theme.css) | Faces Security blue accents, neutral surfaces and rounded cards |

## Use both themes through Maven

From the repository root, install the JAR locally.

```sh
./primefaces-admin-starter/mvnw -f primefaces-admin-themes/pom.xml clean install
```

Add the dependency to the application's POM.

```xml
<dependency>
    <groupId>io.github.mullet</groupId>
    <artifactId>primefaces-admin-themes</artifactId>
    <version>17.0.0-M2-SNAPSHOT</version>
</dependency>
```

Faces discovers the libraries under `META-INF/resources` on the classpath.
Set `primefaces.THEME` in `src/main/resources/META-INF/web.xml` to `ocean`
or `security` to make it the startup theme. To offer both in the optional
configurator, append `,ocean,security` to `app.theme.presets` in
`application.properties` and enable `app.features.theme-preferences`.

After updating a theme, reinstall the JAR and restart the consuming app.
Run a clean build when switching from local copies so stale resources
cannot shadow the JAR. Keep each library name unique on the classpath.

## Copy one theme into a generated project

For a project that owns its own stylesheet, add these arguments to the
[archetype command](../primefaces-admin-archetype/README.md#select-a-theme).
Substitute the absolute path to your checkout.

```sh
-Dtheme=ocean -DthemeFile=/path/to/primefaces-admin-themes/src/main/resources/META-INF/resources/primefaces-ocean/theme.css
```

For Security, substitute `security` in both places. Set `app.logo=pi-shield`
for a shield icon. The demo's logo decoration stays in the demo.

The copied file includes the full token set and license notices. This approach
requires no themes dependency. See the [installation guide](../primefaces-admin-starter/docs/themes.md#install-your-own-theme)
for existing applications.

## License

[MIT License](../LICENSE) · [Third-party notices](../THIRD-PARTY-NOTICES.md)
