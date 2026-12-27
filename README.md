# PrimeFaces Admin Template

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Build a Jakarta Faces portal on **Quarkus 4.0.2.1** and **PrimeFaces 17.0.0-M3**.
Start with a public site or choose form login, HTTP Basic or OpenID Connect.
The generated application has its own Maven build, Java package, Facelets pages,
navigation, configuration and tests.

[![Demo dashboard with horizontal navigation in the Quarkus light theme](docs/screenshots/dashboard.png)](docs/screenshots/dashboard.png)

[Quick start](#generate-an-application) · [Screenshots](#screenshots) · [Demo profiles](#run-the-demo) · [Choose authentication](#choose-authentication) · [Customize the layout](#customize-the-layout) · [Build and test](#build-and-test)

## Screenshots

Expand a section and select any image to see it at full size. These examples use the form-login demo and its sample data. The generated starter includes the layout and leaves the service request pages in the demo.

<details>
<summary><strong>Dashboard themes in light and dark mode</strong></summary>

| Light | Dark |
| --- | --- |
| **Aura**<br>[![Aura dashboard in light mode](docs/screenshots/themes/aura-light.png)](docs/screenshots/themes/aura-light.png) | **Aura**<br>[![Aura dashboard in dark mode](docs/screenshots/themes/aura-dark.png)](docs/screenshots/themes/aura-dark.png) |
| **Glass**<br>[![Glass dashboard in light mode](docs/screenshots/themes/glass-light.png)](docs/screenshots/themes/glass-light.png) | **Glass**<br>[![Glass dashboard in dark mode](docs/screenshots/themes/glass-dark.png)](docs/screenshots/themes/glass-dark.png) |
| **Ocean**<br>[![Ocean dashboard in light mode](docs/screenshots/themes/ocean-light.png)](docs/screenshots/themes/ocean-light.png) | **Ocean**<br>[![Ocean dashboard in dark mode](docs/screenshots/themes/ocean-dark.png)](docs/screenshots/themes/ocean-dark.png) |
| **Quarkus**<br>[![Quarkus dashboard in light mode](docs/screenshots/dashboard.png)](docs/screenshots/dashboard.png) | **Quarkus**<br>[![Quarkus dashboard in dark mode](docs/screenshots/themes/quarkus-dark.png)](docs/screenshots/themes/quarkus-dark.png) |

</details>

<details>
<summary><strong>Navigation layouts on the Notifications page</strong></summary>

| Horizontal | Static |
| --- | --- |
| [![Horizontal menu with Examples expanded](docs/screenshots/navigation/horizontal.png)](docs/screenshots/navigation/horizontal.png) | [![Static menu with Examples expanded](docs/screenshots/navigation/static.png)](docs/screenshots/navigation/static.png) |
| **Overlay** | **Popup** |
| [![Overlay menu with Examples expanded](docs/screenshots/navigation/overlay.png)](docs/screenshots/navigation/overlay.png) | [![Popup menu with Examples expanded](docs/screenshots/navigation/popup.png)](docs/screenshots/navigation/popup.png) |

</details>

<details>
<summary><strong>Preferences, authentication and sample pages</strong></summary>

| Preferences | Theme configurator |
| --- | --- |
| [![User preferences panel](docs/screenshots/features/preferences.png)](docs/screenshots/features/preferences.png) | [![Theme and color choices](docs/screenshots/features/configurator.png)](docs/screenshots/features/configurator.png) |
| **Form login** | **Profile and session countdown** |
| [![Demo sign-in page](docs/screenshots/features/login.png)](docs/screenshots/features/login.png) | [![Signed-in profile and expiration times](docs/screenshots/features/profile.png)](docs/screenshots/features/profile.png) |
| **Idle warning** | **Unsaved changes** |
| [![Idle session countdown dialog](docs/screenshots/features/idle-warning.png)](docs/screenshots/features/idle-warning.png) | [![Confirmation before leaving an edited request](docs/screenshots/features/unsaved-changes.png)](docs/screenshots/features/unsaved-changes.png) |

**Service requests**

[![Service requests in a searchable data table](docs/screenshots/features/data-table.png)](docs/screenshots/features/data-table.png)

</details>

<details>
<summary><strong>Mobile layout</strong></summary>

| Dashboard | Navigation |
| --- | --- |
| [![Mobile dashboard](docs/screenshots/mobile/dashboard.png)](docs/screenshots/mobile/dashboard.png) | [![Mobile navigation](docs/screenshots/mobile/navigation.png)](docs/screenshots/mobile/navigation.png) |

</details>

[Regenerate the screenshots](#regenerate-the-screenshots)

## Why this project exists

A portal needs working navigation, a responsive header, a consistent theme,
localized messages and useful error pages before you write the first business
screen. PrimeFaces Admin began as a conversion of an earlier version of
PrimeTek’s Verona template. The current shell uses PrimeFaces design tokens,
standard Faces links and native HTML disclosure groups.

The project keeps recurring behavior in a shared JAR and puts decisions about
pages, branding and access in your application. You can start with a dashboard,
a search screen or a single form. Add pages with ordinary Facelets and CDI.
There is no page registry, required database or mandatory identity provider.

## Where to start

| Goal | Start here |
| --- | --- |
| Explore themes, layouts and authentication | Run the [demo](#run-the-demo) on port 8083. |
| Start a real application | [Generate a separate project](#generate-an-application) on port 8082. |
| Change the defaults for future projects | Edit the [starter](primefaces-admin-starter/README.md), reinstall the archetype and generate a fresh project. |
| Change behavior shared by existing applications | Edit [core](primefaces-admin-core/README.md), reinstall it and rebuild the consuming applications. |

## Generate an application

Follow these steps in order to create a guest portal named `customer-portal`.
You need **Git and JDK 21 or 25**. The checkout includes the Maven wrapper.
No environment variables or separate Maven installation are required.
These commands use a POSIX shell on macOS or Linux. On Windows, use Git Bash
or adapt the line continuations and use `mvnw.cmd` in Command Prompt.

### 1. Clone the repository

Start in a directory where you can create two folders. Keep the checkout and
your generated applications separate. After step 5 the layout will be

```text
your-workspace/
├── primefaces-admin-template/     # Git checkout with the Maven wrapper
└── PrimeFacesAdminDemo/           # Your projects, outside the checkout
    └── customer-portal/           # Generated app with its own pom.xml
```

If you already cloned the repository, open a terminal in its root and go to step 2.

```sh
git clone --branch Quarkus4 https://github.com/tmulle/primefaces-admin-template.git
cd primefaces-admin-template
```

### 2. Build and install the shared core

Run this from the repository root. Maven tests the shared code and installs
the core JAR into your local Maven repository. Generated applications depend
on this JAR, so teammates and CI runners also need access to this snapshot.

```sh
./mvnw -pl :primefaces-admin-core clean install
```

### 3. Install the Maven archetype

Stay in the repository root. This packages the starter files and registers
the generator in your local Maven archetype catalog. You can skip the demo,
themes and standalone starter builds.

```sh
./mvnw -pl :primefaces-admin-archetype clean install
```

If you already ran `./mvnw clean install` at the repository root, that full
build covers steps 2 and 3. Repeat step 2 after changing core and step 3
after changing the starter or generator.

### 4. Generate the application skeleton

From the checkout root, create and enter `PrimeFacesAdminDemo`. This is a
plain directory with no `pom.xml`. Run the checkout's wrapper from there.
Maven creates a subdirectory named after `artifactId`. Choose an unused name.

This example generates a guest portal with Aura. For sign-in, replace
`-Dauth=none` with `-Dauth=basic`, `-Dauth=form` or `-Dauth=oidc` before
running the command. See [authentication options](#choose-authentication).

```sh
mkdir -p ../PrimeFacesAdminDemo
cd ../PrimeFacesAdminDemo
../primefaces-admin-template/mvnw -B org.apache.maven.plugins:maven-archetype-plugin:3.4.1:generate \
  -DarchetypeCatalog=local \
  -DarchetypeGroupId=io.github.mullet \
  -DarchetypeArtifactId=primefaces-admin-archetype \
  -DarchetypeVersion=17.0.0-M3-Q4-SNAPSHOT \
  -DgroupId=org.example \
  -DartifactId=customer-portal \
  -Dversion=1.0.0-SNAPSHOT \
  -Dauth=none \
  -Dpackage=org.example.portal \
  -DapplicationName="Customer Portal"
```

### 5. Build and run the new application

Switch to the generated directory and use its own Maven wrapper. If you
changed `artifactId`, use that directory name instead of `customer-portal`.

```sh
cd customer-portal
./mvnw clean verify
./mvnw quarkus:dev
```

Open [Customer Portal](http://localhost:8082/index.xhtml). The home page has
development-only **Next steps** links. Open the avatar menu to try preferences.
The default portal has no sample users or sign-in provider. Profile and
administration routes remain protected.

Stop the server with Ctrl+C. For another application, repeat steps 4 and 5
starting in the original checkout with a different artifact ID.

## Create a form-based portal with Ocean

Start in the root of the original `primefaces-admin-template` checkout after steps 1–3.
This example creates `PrimeFacesAdminDemo/service-desk` alongside `customer-portal`.
Stop the first server before starting the second. The generator copies the
complete Ocean stylesheet, so the new application can use it without the themes JAR.

```sh
mkdir -p ../PrimeFacesAdminDemo
cd ../PrimeFacesAdminDemo
../primefaces-admin-template/mvnw -B org.apache.maven.plugins:maven-archetype-plugin:3.4.1:generate \
  -DarchetypeCatalog=local \
  -DarchetypeGroupId=io.github.mullet \
  -DarchetypeArtifactId=primefaces-admin-archetype \
  -DarchetypeVersion=17.0.0-M3-Q4-SNAPSHOT \
  -DgroupId=org.example \
  -DartifactId=service-desk \
  -Dversion=1.0.0-SNAPSHOT \
  -Dpackage=org.example.desk \
  -DapplicationName="Service Desk" \
  -Dauth=form \
  -Dtheme=ocean \
  -DthemeFile="$(pwd)/../primefaces-admin-template/primefaces-admin-themes/src/main/resources/META-INF/resources/primefaces-ocean/theme.css"

cd service-desk
./mvnw quarkus:dev
```

Open [Service Desk](http://localhost:8082/index.xhtml), select **Sign in**
from the avatar menu and sign in as `jordan` with `both-demo`. Try the
Administration link, sign out, then compare access as `alex`.

## Using both Quarkus versions

Install each generation once in the same local Maven repository. With two
checkouts, run the following command from each root. With one clean checkout,
run it on `main`, switch to `Quarkus4` and repeat. A full reactor install
also includes the optional themes JAR and both example applications.

```sh
./mvnw -pl :primefaces-admin-core,:primefaces-admin-archetype clean install
```

| Branch | Runtime | `-DarchetypeVersion` and matching Admin artifacts |
| --- | --- | --- |
| `main` | Quarkus 3 | `17.0.0-M2-Q3-SNAPSHOT` |
| `Quarkus4` | Quarkus 4 | `17.0.0-M3-Q4-SNAPSHOT` |

The local catalog may list only the last installed variant. Both JARs
remain available by their full coordinates. Use either wrapper in step 4.
Set the exact `-DarchetypeVersion` from the
table and choose distinct artifact IDs such as `portal-q3` and `portal-q4`.
No branch switch or reinstall is needed between generations. Each generated
POM pins its matching Quarkus platform and Admin core. Keep `-Dversion`
independent for your application's own releases. To run both apps at once,
pass `-Dquarkus.http.port=8090` to the second dev server.

[Check both local installs](primefaces-admin-archetype/RELEASE.md#verify-both-installed-generations)
with two generated applications.

## Generation options

Keep `archetypeGroupId` and `archetypeArtifactId` as shown above. Select
`archetypeVersion` from the table. The remaining properties belong to your new application.

| Maven argument | Default or example | Purpose |
| --- | --- | --- |
| `-DgroupId` | `org.example` | Your Maven group. |
| `-DartifactId` | `customer-portal` | Artifact name and new directory. |
| `-Dversion` | `1.0.0-SNAPSHOT` | Your application version, independent of the shared JAR. |
| `-Dpackage` | Defaults to `groupId` | Base Java package. Specify a valid package if the group contains hyphens. |
| `-DapplicationName` | Defaults to `artifactId` | Display name. Quote names containing spaces. |
| `-Dauth` | `none` | `none`, `guest`, `form`, `basic` or `oidc`. |
| `-DidentityStore` | `auto` | Selects the compatible local identity store. Explicit values are `none` and `properties`. |
| `-Dtheme` | `aura` | Built-in preset or the lowercase name of a custom theme. |
| `-DthemeFile` | `none` | Absolute path to a complete, self-contained custom `theme.css`. |

See the [archetype reference](primefaces-admin-archetype/README.md) for validation
rules and installation instructions for just the core and generator.

## Choose authentication

Local Keycloak development requires Docker or Podman. Guest, form and Basic run without it.

Authentication determines how a user signs in. The identity store determines
where credentials and roles come from. Leave `identityStore=auto` unless you
need to specify the pairing explicitly. The generator rejects incompatible pairs.

| `auth` | Resolved `identityStore` | What to expect |
| --- | --- | --- |
| `none` or `guest` | `none` | Public landing page. No login mechanism or sample credentials. |
| `form` | `properties` | Themed sign-in page and cookie-based sign-out. |
| `basic` | `properties` | Browser authentication prompt. Use a new private browser session to switch users. |
| `oidc` | `none` | The external provider manages accounts. Local development starts Keycloak with a sample realm. |

The archetype applies `-Dauth` **once during generation**. Start any generated
application from its own directory with `./mvnw quarkus:dev` and open
[the portal](http://localhost:8082/index.xhtml). For OIDC, start Docker or
Podman first. To compare modes without generating another project, switch profiles in the
[separate demo](#run-the-demo). Generated projects have no demo profiles.

### Development accounts

The demo and generated sign-in examples use these public test accounts.
The last two columns refer to the demo's additional role checks.

| Username | Password | Roles | Administration | Either role | Both roles |
| --- | --- | --- | --- | --- | --- |
| `alex` | `user-demo` | `user` | Denied | Allowed | Denied |
| `samantha` | `admin-demo` | `admin` | Allowed | Allowed | Denied |
| `jordan` | `both-demo` | `user`, `admin` | Allowed | Allowed | Allowed |

**Keep these accounts in development.** Generated form and Basic projects load
sample users from `config/application.properties` in dev mode. The packaged
provider has no sample accounts. Configure a real identity store before deployment.

Generated OIDC projects use `dev/portal-realm.json` locally. If you change the
HTTP port, update the registered redirect URLs too. For deployment, configure
`OIDC_ISSUER`, `OIDC_CLIENT_ID` and `OIDC_CLIENT_SECRET` and check how your
provider supplies roles. See [starter security](primefaces-admin-starter/SECURITY.md)
and [demo authentication walkthroughs](primefaces-admin-demo/SECURITY.md).

## What each module does

| Module | What it supplies | How it relates to your application |
| --- | --- | --- |
| [primefaces-admin-core](primefaces-admin-core/README.md) | Responsive layout CSS and JavaScript, design tokens, Faces components, notifications, localization, preferences and session handling | A dependency shared by the starter, demo and generated applications. |
| [primefaces-admin-starter](primefaces-admin-starter/README.md) | A small runnable guest portal with a home page, page template, account menu, preferences, error views and development guides | The maintained source that the archetype copies and customizes. |
| [primefaces-admin-archetype](primefaces-admin-archetype/README.md) | Maven generation rules, authentication setup, theme installation and generation tests | Runs when you create a project. The generated app builds independently of the generator. |
| [primefaces-admin-themes](primefaces-admin-themes/README.md) | Ocean and Quarkus, two complete examples of PrimeFaces 17 themes | Optional resource JAR. You can also copy a single theme during generation. |
| [primefaces-admin-demo](primefaces-admin-demo/README.md) | A service request dashboard, data table, board, forms, role checks, session details and full theme configurator | A separate reference application that uses core and themes. Its example pages stay out of the starter. |

## Run the demo

Use the demo to try all four authentication modes without generating projects.
From the `primefaces-admin-template` checkout root, install the demo dependencies
once and enter the demo module. Skip the install if you already built all five modules.

```sh
./mvnw -pl :primefaces-admin-core,:primefaces-admin-themes clean install
cd primefaces-admin-demo
```

### Switch authentication in dev mode

Run **one** command below from `primefaces-admin-demo` so Quarkus reads its
`config/` directory. Open [the dashboard](http://localhost:8083/index.xhtml).
The dashboard is public in every mode. Use the avatar menu to test sign-in.

| Mode | Maven command | What to expect |
| --- | --- | --- |
| NONE (guest) | `./mvnw quarkus:dev` | No sign-in option. Omit `-P` entirely. There is no `-Pnone` profile. |
| BASIC | `./mvnw -Pbasic quarkus:dev` | Open [My profile](http://localhost:8083/profile.xhtml) for the browser's credentials prompt. |
| FORM | `./mvnw -Pform quarkus:dev` | Select sign-in to open the themed login page. Sign out from the avatar menu. |
| OIDC | `./mvnw -Poidc quarkus:dev` | Start Docker or Podman first. Quarkus starts Keycloak and imports the demo realm. Sign-in redirects to Keycloak. |

**OIDC in development (Quarkus 4 and 3.40.1.2).** If Docker and Podman are unavailable
and no external issuer is configured, Quarkus can start its lightweight OIDC provider.
A login screen with `alice`, `bob` and **Custom user** identifies this provider.
It does not import the Keycloak realm or its demo accounts. To test the supplied users,
roles and Keycloak sign-out, stop dev mode, start Docker or Podman, then restart dev mode.

Try `jordan` with `both-demo` for both roles, or compare the
[development accounts](#development-accounts). Open **My profile** to check
the active mode, roles and session deadlines.

To switch modes, stop Quarkus with Ctrl+C, run another command in the same
directory and open a fresh private browser session. Close all previous private
windows first, especially after BASIC, because browsers can cache credentials.
See the [demo security guide](primefaces-admin-demo/SECURITY.md) for browser checks.

### Explore the demo

1. Open **Preferences** and switch between Glass, Ocean and Quarkus. Preview
   horizontal, static, overlay and popup navigation. Cancel a change, then save
   another and reload the page.
2. In **Examples**, filter and edit a request in the data table. Try leaving an
   edited form before saving, then move a request on the board.
3. Open **Notifications** to try localized toast messages, validation and
   messages that survive a redirect. Preview the themed error pages.
4. Change language and time zone. Compare the regional date, number and
   currency examples. The browser supplies the initial time zone with UTC as fallback.

To inspect the bare starter, run `./mvnw quarkus:dev` from
`primefaces-admin-template/primefaces-admin-starter` and open [the starter](http://localhost:8082/index.xhtml).
Stop it before starting a generated application on the same port.

## Make the application your own

Paths below are relative to the **generated project**. The Faces web root is
`src/main/resources/META-INF/resources/`.

| Change | Start here |
| --- | --- |
| Application name, logo icon, favicon, layout and feature switches | `src/main/resources/application.properties` |
| Default theme and servlet configuration | `src/main/resources/META-INF/web.xml` |
| Landing page and blank page | `index.xhtml` and `empty.xhtml` in the web root |
| Page composition, branding and navigation | `template/template.xhtml`, `template/topbar.xhtml`, `template/menu.xhtml` and `template/footer.xhtml` in the web root |
| Styles, images and scripts | `resources/admin/` in the web root. Create asset directories as needed. |
| Account name, title and avatar | `portal/PortalUser.java` under your chosen Java package |
| Text and validation | `messages.properties` and `ValidationMessages.properties` under `src/main/resources/`, with `_es` examples |
| Application-specific code | `src/main/java/` under the package you supplied during generation |

### Add a first page

1. Copy `empty.xhtml` to `customers.xhtml` in the web root. Keep the template
   reference and change the title and content.
2. Add `customers=Customers` to `messages.properties` and
   `customers=Clientes` to `messages_es.properties`.
3. Inside the `nav` element in `template/menu.xhtml`, add the following link.

```xml
<h:link id="customers" outcome="/customers">
    <i class="pi pi-users" aria-hidden="true"/>#{msg.customers}
</h:link>
```

Open [the new page](http://localhost:8082/customers.xhtml). Use `details` and
`summary` to group links. The shell identifies the active page and its ancestors
from the URL. If access is restricted, enforce authorization on the destination
as well as controlling menu visibility. See the [developer cookbook](primefaces-admin-starter/docs/cookbook.md).

## Customize the layout

### Themes and branding

Choose `aura`, `glass`, `lara`, `material`, `metal` or `nora` with `-Dtheme`.
For a custom theme, supply a unique name and an absolute `-DthemeFile` path.
The generator installs the stylesheet as `primefaces-<name>/theme.css` in the
web root and updates `primefaces.THEME` and `app.theme.presets`.

For the optional Quarkus theme, add these arguments to the [generation command](#generate-an-application)
from `PrimeFacesAdminDemo`. The generator copies the full Lara-based theme, including its grid and glow.

```sh
-Dtheme=quarkus \
  -DthemeFile="$(pwd)/../primefaces-admin-template/primefaces-admin-themes/src/main/resources/META-INF/resources/primefaces-quarkus/theme.css"
```

Start with a complete theme from the matching PrimeFaces release. A configurator
export contains individual settings and needs to be merged into a complete theme.
For an existing application, see [installing and branding themes](primefaces-admin-starter/docs/themes.md)
and [using the optional themes JAR](primefaces-admin-themes/README.md).

Use `application.css` for application-wide adjustments. For example, uncomment
one of the four rules in [the starter stylesheet](primefaces-admin-starter/src/main/resources/META-INF/resources/resources/admin/application.css)
to hide the active bar, make it thicker, move it to the bottom or use the green palette.

```css
:root {
    --app-menu-indicator: none;
}
```

This hides the colored bar while preserving the active background, text weight
and current-page announcement. Put the token in a custom theme instead if it
should apply only to that theme.

### Preferences and sessions

Use the [complete `app.*` property reference](primefaces-admin-starter/ARCHITECTURE.md#settings)
for defaults, accepted values, units, authentication-specific keys and examples.
The [demo overrides](primefaces-admin-demo/ARCHITECTURE.md#configuration) cover
the example pages and development accounts.

The [preferences sidebar](primefaces-admin-starter/ARCHITECTURE.md#editing-preferences)
is an example. Keep it, reuse individual fields on a settings page, or build
your own editor. The starter exposes language, date and time, navigation and appearance.
The demo also enables the full theme configurator. Use `app.features.*` in
`application.properties` to choose which sections your application offers.

Open **About → Regional settings** for date, time, number and currency examples.
Choose **ISO 8601** for both date and time to display timestamps such as
`2026-12-18T03:13:04Z`. Either field can also use ISO independently.
Choosing UTC alone preserves the locale's formatting. After Save, the About
card labels a pair of ISO formats **ISO 8601** in any zone. It shows
**Locale default** for untouched regional settings and **Custom** for other
[combinations](primefaces-admin-starter/ARCHITECTURE.md#reading-the-regional-summary).
Choose **Custom** in either date or time preferences for patterns such as
`yyyy-MM-dd` and `HH:mm:ss`. See the [formatting guide](primefaces-admin-starter/ARCHITECTURE.md#displaying-timestamps)
for component overrides and when to use a standard Faces converter.

PrimeFaces AJAX refreshes the Java-formatted time sample when settings change.
The sample stays still between edits. The idle warning counts down live.
Users preview changes before saving. **Save** commits the draft. **Cancel**
restores the previous settings. The header’s light/dark switch saves immediately, even
while another preference is being previewed.

| Visitor | Where saved preferences live |
| --- | --- |
| Guest | This application's browser local storage. Signing out restores these choices. |
| Signed in | A server-side store keyed by the authenticated principal. Each account starts with application and browser defaults. |

The default store keeps up to 1,000 accounts in memory per application instance.
It expires entries after seven days without a store read or write and resets on restart.
For durable or multi-instance deployments, provide a CDI implementation of
`UserPreferencesStore`. [Storage and configuration](primefaces-admin-starter/ARCHITECTURE.md#storage)
explains how to replace it and use `<a:themeToggle/>` on another page.

The [architecture guide](primefaces-admin-starter/ARCHITECTURE.md) covers
storage, localization, notifications, idle warnings and unsaved form changes.

## Build and test

From the generated project's root, stop dev mode and run a packaged build.

```sh
./mvnw clean verify
java -jar target/quarkus-app/quarkus-run.jar
```

Keep the entire `target/quarkus-app/` directory together. The packaged app
omits the development guides and preview routes. Review the generated
`SECURITY.md` before deploying a portal with sign-in.

For contributor checks, start in the root of the cloned `primefaces-admin-template` repository.
The [GitHub workflow](.github/workflows/build.yml) builds on JDK 21 and 25 and
verifies all four generated authentication variants. For local browser checks
on macOS or Linux, install Node.js, Python 3.9+, Chrome and a Docker-compatible
container engine. Stop dev servers using this checkout before the suite cleans
the build directories.

```sh
npm install --prefix primefaces-admin-archetype --no-save --no-package-lock playwright
python3 primefaces-admin-archetype/scripts/verify.py
```

### Regenerate the screenshots

Use Node.js 20 or newer and Google Chrome. From the repository root, build the shared modules and start the demo with the form profile and default sample accounts.

```sh
./mvnw clean install
cd primefaces-admin-demo
./mvnw -Pform quarkus:dev
```

In a second terminal at the repository root, install Playwright locally and run the capture script.

```sh
npm install --prefix . --no-save --no-package-lock playwright
node scripts/screenshots.cjs
```

For a different local port, set `BASE_URL=http://127.0.0.1:8084` when running the script. To use Playwright's bundled browser instead of Chrome, run `npx playwright install chromium` and then `CHROME_CHANNEL=chromium node scripts/screenshots.cjs`.

The [script](scripts/screenshots.cjs) signs in as Jordan in a fresh browser context, switches themes and menus through Preferences, and advances the browser clock to show the idle warning. It uses English (US), the New York time zone and viewports of 1440 × 1024 and 390 × 844. Dates and countdowns can vary between runs.

After all captures succeed, the script replaces the PNGs in [docs/screenshots](docs/screenshots). Review the gallery before committing. The screenshots and Playwright tooling stay outside generated applications.

### Troubleshooting and upgrades

| Symptom | What to check |
| --- | --- |
| Maven cannot find the archetype or shared core | Install the source checkout with the same Maven settings and local repository used for generation. Check `17.0.0-M3-Q4-SNAPSHOT`. |
| A generated app reports an existing Maven project | Run generation outside the checkout in a directory without a `pom.xml`. Choose an unused artifact ID. |
| Port 8082 is busy | Stop the starter or another generated app, or run `./mvnw quarkus:dev -Dquarkus.http.port=8090`. Update OIDC redirects if needed. |
| Changes to core or themes are missing | Reinstall the changed JAR and restart the consuming app. Check saved preferences if a theme selection persists. |
| A generated project still has older pages | Generation is a one-time copy. Generate a fresh comparison project and merge template changes into your application. |

Before changing PrimeFaces versions, follow the [upgrade checklist](docs/primefaces-upgrade.md).
See the [release checks and upgrade guide](primefaces-admin-archetype/RELEASE.md)
and [changelog](primefaces-admin-archetype/CHANGELOG.md) before upgrading or distributing a portal.

## License

Copyright (c) 2026 PrimeFaces Admin contributors.

The [MIT License](LICENSE) covers PrimeFaces Admin's original code. Generated
projects include the license, attribution and [third-party notices](THIRD-PARTY-NOTICES.md).
The Maven Wrapper, dependencies and optional themes retain their own notices.
