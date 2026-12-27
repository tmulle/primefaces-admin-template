# PrimeFaces Admin release checks

Follow the [PrimeFaces upgrade checklist](../docs/primefaces-upgrade.md) for each milestone.

## Compatibility

| Component | Baseline |
| --- | --- |
| Java | Compile for 21. Check the reactor on JDK 21 and 25 |
| Maven | 3.9.11 via the included wrapper |
| PrimeFaces | 17.0.0-M3 |
| Quarkus | 4.0.2.1 |
| Quarkiverse PrimeFaces | 5.17.0-M3 |
| Quarkiverse OmniFaces | 6.5.5.9 |
| Maven Archetype Plugin | 3.4.1 |

All five modules and the reactor use `17.0.0-M3-Q4-SNAPSHOT` on `Quarkus4`. Generated projects
own their application version. Check the core dependency in a generated POM
after any version change. For a new PrimeFaces milestone, compare token
coverage in both custom themes and retest the configurator's Save and Cancel
behavior before updating the compatibility table.

## Verify both installed generations

Follow the [side-by-side installation steps](../README.md#using-both-quarkus-versions).
From either checkout root, with the browser prerequisites below, run

```sh
python3 primefaces-admin-archetype/scripts/verify.py --coexistence --q3-version 17.0.0-M2-Q3-SNAPSHOT
```

Omit `--q3-version` when both generations use the same milestone.
This check skips installation. It generates two temporary guest apps, verifies
their POMs, builds them, starts both on separate loopback ports and checks the
running versions in Chrome. It stops both processes on exit.

For applications built with the earlier unqualified M2 snapshot, update the
core and optional themes versions together to match your Quarkus generation.
Keep your application version. Compare platform and extension dependencies
with a freshly generated project before moving between Quarkus generations.

## Run the release checks

Use a disposable checkout on macOS or Linux with Python 3.9+, a JDK,
Node.js, Chrome and a running Docker-compatible container engine.
Run from the repository root. Stop local dev servers using this checkout
first because the Maven build cleans module targets. The suite installs
snapshots and updates the local archetype catalog. It does not publish.

```sh
npm install --prefix primefaces-admin-archetype --no-save --no-package-lock playwright
python3 primefaces-admin-archetype/scripts/verify.py
```

The verifier builds all five modules, generates temporary apps, starts each
on a loopback port and stops its own processes. It uses local fixtures only.
Run it without production credentials or provider overrides in the environment.

| Check | Expected result |
| --- | --- |
| Invalid authentication and theme arguments | Generation fails with a specific diagnostic |
| Guest | No local accounts. Protected routes deny access |
| Form and Basic | Development accounts work. Packaged apps reject those accounts |
| OIDC | An isolated Keycloak realm handles login, role checks and logout for both dev and packaged apps |
| Assets | Custom theme files work in generated projects. The demo exercises six built-ins and both JAR themes |
| User preferences | English and Spanish, ISO and mixed formats, the saved About label, time zones, Save, Cancel and the disabled panel |
| Packaged portal | No development credentials in the application JAR, no guides or error preview URLs, safe 404 content, expected headers and HttpOnly session cookie |
| Responsive navigation | Chrome at 1440, 768 and 375 CSS pixels, keyboard controls and focus return |
| Demo workflows | Form login, idle warning, unsaved edits, notifications and table editing |

The browser checks sample specific behaviors. Before deployment test the
real public URL, proxy, TLS, cookies, target browsers, assistive technology
and production identity provider. Use [deployment checks](../primefaces-admin-starter/SECURITY.md#verify-the-deployment).
For OIDC exercise the provider's token lifetime and refresh policy with the
[demo expiration test](../primefaces-admin-demo/SECURITY.md). For a database
store, verify identities and role mappings against the intended schema.
Run the organization's dependency and license checks on the release build.

## Upgrade an existing application

### Restore appearance before rendering

Update the shared core and the two templates together. In
`src/main/resources/META-INF/resources/template/template.xhtml` and
`error.xhtml`, add the following inside `h:head`. If a `last` facet
already exists, put the include inside it.

```xml
<f:facet name="last">
    <ui:include src="/template/appearance.xhtml"/>
</f:facet>
```

Remove the old `h:outputScript` for `primefaces:theme.js` from both templates.
Remove the `saved-appearance` group and its `preferences.js` script from
the error template only. Keep the main template's `preferences.js` and
synchronization commands even if the editor lives on a settings page.
The [starter templates](../primefaces-admin-starter/src/main/resources/META-INF/resources/template)
show the complete wiring. Keep your own fixed theme in `web.xml`.

### Optional theme configurator

Applications using the full configurator need the new `admin:js/theme-configurator.js`
resource before `admin:js/preferences.js`. Copy the script declarations and
the sync and cancel callbacks from the current starter template. See
[the adapter wiring](../primefaces-admin-starter/ARCHITECTURE.md#editing-preferences).
Fixed-theme applications can keep the standard editor without the adapter.

### Earlier releases

For an M1 or M2 portal, install the M3 reactor first. Update the application's
`primefaces-quarkus.version` to `5.17.0-M3` and the core and optional themes
dependencies to `17.0.0-M3-Q4-SNAPSHOT`. Compare the license files and packaging
settings with a newly generated portal before distributing your build.

For portals generated with the former `admin:menu` tag, upgrade the templates
and core together. Use the current `template/menu.xhtml`, `template/topbar.xhtml`
and `template/template.xhtml` as a baseline. Move custom links and rendered
conditions to `h:link` and native disclosure groups. The former component and
renderer are no longer registered. Keep your own favicon or copy `favicon.svg`
and update `app.favicon`. Add the `navigation` label in each message bundle.

Generating another project does not update an existing one. Generate a
temporary baseline and compare the templates, configuration and dependencies
with your application. Preserve application-specific pages and store code.

1. Upgrade the core dependency and update the main and error templates together.
2. Rename only the application stylesheet to `resources/admin/application.css`.
   Keep full themes at `primefaces-<name>/theme.css`. Use either the themes
   JAR or an application-owned copy for each library name.
3. Keep the embedded provider enabled only if using properties. Move sample
   accounts to `config/application.properties` under the project root with
   `%dev.` prefixes. Remove the old development users from classpath resources.
   Keep OIDC development client credentials outside the packaged resources.
4. Run a clean build, start from the project directory, and test login, logout,
   access denial, theme selection, saved preferences and a missing URL.

## Publication gate

A passing local build is suitable for evaluating the starter. Before any
public distribution, confirm redistribution rights for the original layout,
images, icons and third-party themes. Check that the MIT license and third-party
notices are present at project root and in the packaged JARs. Preserve the
license comments in any custom themes.

For an internal release, choose a repository, verify namespace ownership
and publish only approved artifacts. Replace snapshot references consistently
and generate a project using a fresh Maven repository to check resolution.
Keep signing keys and repository credentials outside the checkout.

For Maven Central, first complete the [Central requirements](https://central.sonatype.org/publish/requirements/)
including verified coordinates, project URL, licensing, developer and SCM
metadata, sources, Javadoc, checksums and signatures. Test the publishing
workflow separately. No public release is configured by this project.
