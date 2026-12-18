# PrimeFaces Admin Maven archetype

Generate a guest-first Quarkus application that depends on
`io.github.mullet:primefaces-admin-core:17.0.0-M2-Q4-SNAPSHOT`. The generated
project owns its POM, Java package, templates, menus, message bundles,
application configuration, tests, Dockerfiles, documentation and wrapper.
Guest projects contain no sample accounts. The other modes include development identities.
All modes omit the demo pages and use the shared core JAR.

Each generated application includes `LICENSE` and `THIRD-PARTY-NOTICES.md`
at its root and packages them under `META-INF`. The application POM defaults
to MIT. Keep the original attribution if you change the terms for your code.

## Install from source

This guide uses the version for the current branch. To keep Quarkus 3 and 4
installed together, follow the [two-version guide](../README.md#using-both-quarkus-versions).
Maven may list only the last installed M2 variant in the local catalog.
Pass the exact `-DarchetypeVersion` to select either installed variant.


For your first application, follow the [five-step quick start](../README.md#generate-an-application).
With JDK 21 or 25, you can also install both modules in one command from the checkout root.

```sh
./mvnw -f pom.xml \
  -pl :primefaces-admin-core,:primefaces-admin-archetype clean install
```

This installs both artifacts and updates your local Maven archetype catalog.
Repeat after changing the starter or the archetype. The starter supplies
the archetype's source files directly. It does not need to be installed.
For another developer or a CI agent, run the same install or provide the
artifacts through your Maven repository. The generated application's build
only requires the core artifact.

## Generate an application

From the `primefaces-admin-template` checkout root, move into a separate
workspace beside the clone. Keep `PrimeFacesAdminDemo` free of a `pom.xml`.
The checkout's wrapper generates `PrimeFacesAdminDemo/service-desk`.
Choose a fresh artifact ID if that directory already exists. Replace
`-Dauth=none` with a [sign-in mode](#select-authentication) if desired.

```sh
mkdir -p ../PrimeFacesAdminDemo
cd ../PrimeFacesAdminDemo
../primefaces-admin-template/mvnw -B org.apache.maven.plugins:maven-archetype-plugin:3.4.1:generate \
  -DarchetypeCatalog=local \
  -DarchetypeGroupId=io.github.mullet \
  -DarchetypeArtifactId=primefaces-admin-archetype \
  -DarchetypeVersion=17.0.0-M2-Q4-SNAPSHOT \
  -DgroupId=org.example \
  -DartifactId=service-desk \
  -Dversion=1.0.0-SNAPSHOT \
  -Dauth=none \
  -Dpackage=org.example.support \
  -DapplicationName="Service Desk"
cd service-desk
./mvnw clean verify
./mvnw quarkus:dev
```

Open [the generated application](http://localhost:8082/index.xhtml).
For a different port use `./mvnw quarkus:dev -Dquarkus.http.port=8090`.
Use `mvnw.cmd` on Windows.

The Java package defaults to the group ID. Supply `-Dpackage` when the group
is not a valid Java package. The display name defaults to the artifact ID.
Use letters, numbers, spaces, dots, underscores and hyphens for the name.
Application versions are independent of the archetype and core versions.

The generated application includes the shared About page. Select **ISO 8601**
in both date and time menus, save and open **About → Regional settings**.
The [formatting guide](../primefaces-admin-starter/ARCHITECTURE.md#displaying-timestamps)
ships in the generated application as `ARCHITECTURE.md`. These preferences
work in every authentication mode.

The [application property reference](../primefaces-admin-starter/ARCHITECTURE.md#settings)
ships in every generated project. It explains the runtime settings written by
the archetype and the optional values supplied by the shared core.

## Select authentication

Guest access is the default. To add sign-in, change the `-Dauth` argument
during generation. The [demo profiles](../README.md#run-the-demo) apply only
to the demo. Generated applications use `./mvnw quarkus:dev` in every mode. Leave
`-DidentityStore=auto` at its default unless you want to specify the store
explicitly. The archetype rejects incompatible pairs.

| Authentication argument | Resolved local identity store | Development behavior |
| --- | --- | --- |
| `-Dauth=none` (default) or `-Dauth=guest` | `none` | Public home page and protected routes, no sign-in |
| `-Dauth=form` | `properties` | Themed login page and cookie-based sign-out |
| `-Dauth=basic` | `properties` | Browser challenge. Start a new private session to switch accounts |
| `-Dauth=oidc` | `none` | OpenID Connect with Keycloak Dev Services as the local provider |

For example, `-Dauth=basic -DidentityStore=properties` and `-Dauth=basic`
generate the same security setup. The properties option uses the Quarkus
Elytron extension with embedded users in `config/application.properties`.
Run from the generated project root. Only the dev profile loads the sample
accounts. A packaged form or Basic portal has an empty provider until configured.
Disable the embedded provider when adding JDBC or a custom store. See `SECURITY.md`.

Start the generated project with `./mvnw quarkus:dev`. For OIDC, start Docker
or Podman first. If you change port 8082, update the local client redirects
in `dev/portal-realm.json`. The generated home page links to the development
accounts, their roles and the deployment instructions. Sign in through the
avatar menu. Use `alex` for user access, `samantha` for administration and
`jordan` for both roles. Production deployments need their own identities.
For OIDC set `OIDC_ISSUER`, `OIDC_CLIENT_ID` and `OIDC_CLIENT_SECRET`.

## Select a theme

Omit both parameters for Aura. For another built-in theme, add just
`-Dtheme=glass` to the generation command. The other built-ins are
`lara`, `nora`, `material` and `metal`.

For a complete custom theme, add both arguments to the same command.

```sh
-Dtheme=ocean -DthemeFile="/absolute/path/to/primefaces-ocean/theme.css"
```

Use a new lowercase name beginning with a letter. Digits and hyphens are
allowed after the first letter. The generator checks for representative
PrimeFaces 17 tokens, copies the file unchanged into the new Faces resource
library, registers the name for the optional editor and sets `primefaces.THEME`.
The file must be self-contained. A configurator export alone is insufficient.
No demo dependency or external file is needed after generation.

See [Ocean and Quarkus](../primefaces-admin-themes/README.md) for working
examples and [theme installation](../primefaces-admin-starter/docs/themes.md) for existing projects.

## Brand a generated portal

Both the main and error templates load `resources/admin/application.css`
after the shared layout. The archetype creates no empty asset folders.
Add images and scripts as needed using the [branding guide](../primefaces-admin-starter/docs/themes.md#brand-the-portal).
Complete PrimeFaces themes retain their `primefaces-<name>/theme.css` paths.

## Verify changes

See [release checks](RELEASE.md) for prerequisites, compatibility and upgrade
instructions. Run the complete suite from the repository root after installing
Playwright in the archetype directory.

```sh
python3 primefaces-admin-archetype/scripts/verify.py
```

See the [changelog](CHANGELOG.md) for changes to generated applications.

Running `verify` generates and validates projects for all four modes.
See `src/test/resources/projects` for the generation assertions.
With a generated app running locally, use `node scripts/security.cjs form`
from the archetype directory to check sign-in and roles in Chrome with
Playwright installed. Substitute `basic`, `oidc` or `guest` as appropriate. To exercise the complete
application, install both artifacts, generate as above and run the browser
checks from the generated directory with Node.js and Chrome available.

```sh
npm install --no-save --no-package-lock playwright
EXPECTED_APP_NAME="Service Desk" node scripts/smoke.cjs
node scripts/locales.cjs
node scripts/preferences.cjs
node scripts/date-time.cjs
```

The locale checks include development-only error previews. For a production
smoke check stop dev mode, run `java -jar target/quarkus-app/quarkus-run.jar`
and repeat the smoke check. Set `BASE_URL` when using a different port.

## Maintain the template

Edit shared behavior in core and application defaults in the starter.
`assemble.xml` stages selected starter files under the archetype build output.
The metadata relocates Java sources and tests. Facelets, bundles and binary
files bypass Velocity. The post-generation script applies the display name,
restores the ignore file and sets the Unix wrapper's executable permission.
The generated README is specific to standalone projects.

## License

[MIT License](../LICENSE) · [Third-party notices](../THIRD-PARTY-NOTICES.md)
