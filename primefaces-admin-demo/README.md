# PrimeFaces Admin Demo

This checkout targets Quarkus 4 with Admin version `17.0.0-M2-Q4-SNAPSHOT`.
See [using both Quarkus versions](../README.md#using-both-quarkus-versions)
for side-by-side installation and generation.

Reference application preserving the dashboard, CRUD, localization examples and custom theme switcher. For new applications use the [clean starter](../primefaces-admin-starter/README.md).

Both applications use the same [PrimeFaces Admin Core](../primefaces-admin-core/README.md)
JAR. The demo also uses [PrimeFaces Admin Themes](../primefaces-admin-themes/README.md)
for Ocean and Quarkus. From this directory, install both dependencies.
Repeat after editing either library and restart dev mode. After migrating
from local theme files, run `./mvnw clean` once before starting the demo.

```sh
./mvnw -f ../pom.xml -pl :primefaces-admin-core,:primefaces-admin-themes clean install
```

Run from the demo directory so the development profiles in `config/` are available.
Use JDK 21 or newer and the included Maven wrapper. Run `./mvnw quarkus:dev` and open
[the dashboard](http://localhost:8083/index.xhtml). To run the packaged app,
use `./mvnw clean verify` followed by `java -jar target/quarkus-app/quarkus-run.jar`.

See [demo settings and profile overrides](ARCHITECTURE.md#configuration)
and the [complete starter property reference](../primefaces-admin-starter/ARCHITECTURE.md#settings)
before changing `application.properties`.

## Test sign-in and role-based access

Choose one command from this directory. Each named Maven profile adds the
required dependencies and activates the matching Quarkus configuration.

| Mode | Start dev mode | Test on [the dashboard](http://localhost:8083/index.xhtml) |
| --- | --- | --- |
| NONE | `./mvnw quarkus:dev` | Guest access is the default. Omit `-P`. |
| BASIC | `./mvnw -Pbasic quarkus:dev` | Open [My profile](http://localhost:8083/profile.xhtml) to trigger the browser prompt. |
| FORM | `./mvnw -Pform quarkus:dev` | Use the avatar menu to sign in through the themed form. |
| OIDC | `./mvnw -Poidc quarkus:dev` | Start Docker or Podman first. Use the avatar menu to sign in through Keycloak Dev Services. |

**OIDC in development (Quarkus 4 and 3.40.1.2).** If Docker and Podman are unavailable
and no external issuer is configured, Quarkus can start its lightweight OIDC provider.
A login screen with `alice`, `bob` and **Custom user** identifies this provider.
It does not import the Keycloak realm or its demo accounts. To test the supplied users,
roles and Keycloak sign-out, stop dev mode, start Docker or Podman, then restart dev mode.

To switch, press Ctrl+C and restart with another command. Close all private
windows and open a fresh private session to clear cached BASIC credentials.
The following accounts work in BASIC, FORM and OIDC. See
[Security examples](SECURITY.md) for configuration files and browser checks.

| Username | Password | Roles | Administration | User-only | Either role | Both roles |
| --- | --- | --- | --- | --- | --- | --- |
| alex | user-demo | user | 403 | Allowed | Allowed | 403 |
| samantha | admin-demo | admin | Allowed | 403 | Allowed | 403 |
| jordan | both-demo | admin, user | Allowed | Allowed | Allowed | Allowed |

Use **My profile** to compare access, or open [Either role](http://localhost:8083/examples/either-role.xhtml)
and [Both roles](http://localhost:8083/examples/both-roles.xhtml) directly.

In development the dashboard and examples are public. Both Faces mappings of the profile
require authentication. Quarkus authenticates requests under `/admin/*` and
`AdminAccessFilter` checks the admin role before rendering a page. Only admins see the Administration link. Other users can try the protected route through Examples in development. Form and OIDC users can sign out from the avatar menu. Basic uses browser-managed credentials.

Use these publicly documented accounts only for local development. The
packaged application disables the embedded realm and form sign-in. Configure
an identity provider and appropriate roles before deploying.

## Preview and verify error pages

Select a preset and color scheme, then open **Examples → Error Pages**.
The preview links return HTTP 200 and use the same Faces views as the
servlet error mappings. They do not deliberately throw exceptions.

- **403** — sign in as alex and open [Administration](http://localhost:8083/admin/index.xhtml).
- **404** — open [a missing page](http://localhost:8083/missing.xhtml).
- **500** — [preview the server error](http://localhost:8083/errors/500.xhtml).
  Uncommitted servlet failures are logged on the server and dispatched through
  the 500 mapping. No stack trace is included in the themed response.

The views in `errors/` share `template/error.xhtml`. The standalone template
uses the same theme resources as the dashboard. Responses generated before
servlet dispatch, such as a rejection by a production identity provider, are
handled by that layer.

`io.github.mullet.admin.view.CurrentUser` reads the request's SecurityIdentity.
Replace its sample mapping with your own profile lookup and return a trusted
photo URL or null for the user icon. See `template/topbar.xhtml` for the
guest and signed-in views, and `login.xhtml` for the Quarkus form POST.

## Add an application page

The web root is `src/main/resources/META-INF/resources`.

1. Copy `empty.xhtml` to a new page. Keep the template path absolute and
   replace the title and content definitions.
2. Add a menu item with a unique ID and an absolute Faces outcome in
   `template/menu.xhtml`. For example, use `outcome="/reports/monthly"` for
   `reports/monthly.xhtml`.
3. Put form state in a named, view-scoped bean. Keep persistent data access in
   a separate service. Use a separate Faces form for each independent action group.

## Reuse or remove the examples

The dashboard, table, board and wizard share the session-scoped `RequestDesk`.
A new session gets fresh sample requests. Changes disappear when the session
ends. The table uses a view-local list so sorting does not reorder the dashboard.

The packaged app defaults to a clean dashboard. For the same view in dev, set
`%dev.app.features.examples=false` and `%dev.app.features.error-previews=false`.
Edit `template/home.xhtml` for the real landing page. See [architecture](ARCHITECTURE.md)
for feature switches, custom pages, and session behavior.

## Start a separate application

For a clean application, use the [Maven archetype](../README.md#generate-an-application).
The demo's Maven profiles are specific to this module.

To copy the demo instead, run the optional helper from this directory with Python 3.9 or newer. The generator copies source, tests, docs and the Maven wrapper,
updates names and Faces registrations, and leaves the original untouched.

```sh
mkdir -p ../../PrimeFacesAdminDemo
python3 scripts/create.py ../../PrimeFacesAdminDemo/helpdesk org.example helpdesk "Help Desk"
cd ../../PrimeFacesAdminDemo/helpdesk
./mvnw clean verify
./mvnw quarkus:dev
```

The Java package is the group plus `.admin`. Choose a group with valid Java
identifiers. Run each app on a different port if starting both locally.

## Browser checks

Run `./mvnw -Pform quarkus:dev` on port 8083. In another terminal with Node.js and Google
Chrome installed, run the following from the project directory.

```sh
npm install --no-save --no-package-lock playwright
node scripts/smoke.cjs
node scripts/navigation.cjs
node scripts/locales.cjs
node scripts/preferences.cjs
node scripts/date-time.cjs
```

Set `BASE_URL` to test another local port.

### Check account preferences

Run `node scripts/preference-accounts.cjs` against a freshly started FORM demo
with the default in-memory store. Run it separately from other browser checks.
It saves different settings for Alex and Samantha, switches accounts in one
browser, verifies both sign-ins and checks the guest settings after every logout.
It leaves the two test accounts customized until the demo restarts.

To try it manually, save a guest theme, then sign in as `alex` and choose another
theme and language. **My profile → Security identity** shows the storage provider.
Sign out to return to the guest theme. Sign in as `samantha` to verify she has her
own settings. The light/dark button saves immediately for the current visitor.

## Language and regional formats

Open **Preferences → Language**. The first supported browser language selects
English or Spanish. A regional browser preference such as en-GB or es-MX is
preserved alongside English (US) and Español (España). Unsupported languages
fall back to English (US). Preview edits in Preferences. Save applies the language
across the page with a reload. Cancel restores the previous settings.
See [Editing preferences](ARCHITECTURE.md#editing-preferences) for custom pages
and backend storage.

Open **About → Regional settings** to see the saved date, time, number and
currency formats. The currency example uses the locale's currency without
converting the amount. Try these changes under **Preferences → Date and time**.

1. Set both formats to **ISO 8601** and the zone to UTC. The preview ends
   in `Z`. Save and check that the About label reads **ISO 8601**.
2. Change the zone to America/New_York. Save and compare the offset.
   The label stays **ISO 8601**.
3. Try **Custom** with `dd MMM yyyy` and `HH:mm:ss`. The sample refreshes
   after typing pauses. Cancel to keep ISO or save to see **Custom**.
4. Reset the editor and save to restore **Locale default**.

The session countdown continues independently of the preview.
[Timestamp examples](ARCHITECTURE.md#displaying-timestamps) cover the supported
patterns, application defaults and standard Faces converters.

## Customize the theme

Open Preferences and select a theme. Ocean and Quarkus are complete
PrimeFaces 17 themes alongside the six built-ins. Switching away from Glass
replaces its wallpaper. Preview colors independently for each theme, then
save the active selection or cancel to restore the previous appearance.

See the [theme files and installation guide](../primefaces-admin-themes/README.md).
The core shell reads navigation and surface tokens from the active theme.

This application builds as `io.github.mullet:primefaces-admin-demo`.

[MIT License](../LICENSE) · [Third-party notices](../THIRD-PARTY-NOTICES.md)
