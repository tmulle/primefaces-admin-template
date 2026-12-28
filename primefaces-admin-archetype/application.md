# ${applicationName}

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Run commands from this application's root, where its `pom.xml` lives.
Authentication was selected during generation. The demo's Maven profiles
do not apply here. For local OIDC with Keycloak, start Docker or Podman first.

**OIDC in development (Quarkus 4 and 3.40.1.2).** If Docker and Podman are unavailable
and no external issuer is configured, Quarkus can start its lightweight OIDC provider.
A login screen with `alice`, `bob` and **Custom user** identifies this provider.
It does not import the Keycloak realm or its demo accounts. To test the supplied users,
roles and Keycloak sign-out, stop dev mode, start Docker or Podman, then restart dev mode.

Use JDK 21 or newer. Run `./mvnw clean verify` and then `./mvnw quarkus:dev`.
On Windows, use `mvnw.cmd`. Open [Home](http://localhost:8082/index.xhtml).

This project targets Quarkus 3. Install or publish the matching
`io.github.mullet:primefaces-admin-core:17.0.0-M3-Q3-SNAPSHOT` for new machines
and CI. Keep any optional Admin themes dependency at that same version.
The supplied [preferences panel](ARCHITECTURE.md#editing-preferences) is optional.
Keep it, reuse its fields on a dedicated page, or provide your own settings UI.
A fixed theme works without the PrimeFaces configurator.

Your application's own version can change independently. Check **About**
to see the running Quarkus, Admin core and application versions.
The application owns its menus, page templates, translations and security configuration.
Start with `src/main/resources/META-INF/resources/index.xhtml` and
`src/main/resources/application.properties`.

#[[## Next steps

1. [Add a page and menu entry](docs/cookbook.md#add-a-page) using the empty page as a template.
2. [Install your own theme](docs/themes.md#install-your-own-theme) or keep the theme selected during generation.
3. [Choose guest access or authentication](SECURITY.md#choose-an-identity-store) and protect your routes.
4. [Choose how to store preferences](ARCHITECTURE.md#storage), [configure the editor](ARCHITECTURE.md#editing-preferences) and [localize messages](docs/cookbook.md#localize-values-and-messages).
5. [Display timestamps](ARCHITECTURE.md#displaying-timestamps) and check the [saved regional settings](ARCHITECTURE.md#reading-the-regional-summary) on About.
6. [Verify deployment](SECURITY.md#verify-the-deployment) before going live.

[Browse the application properties](ARCHITECTURE.md#settings) for all
`app.*` keys, defaults, valid values and configuration examples.
In dev mode, open [the rendered reference](http://localhost:8082/guides/ARCHITECTURE.md#settings).

[Brand the portal](docs/themes.md#brand-the-portal) with a logo, favicon, styles and scripts.

In dev mode, open **Next steps → Configure the app** on the home page for
the property reference and configuration examples. Packaged applications
omit these developer links. Replace the
welcome content when your first page is ready.

## Run and test

For a packaged run, use `java -jar target/quarkus-app/quarkus-run.jar` after verification.
Run browser checks against dev mode with Chrome and Playwright installed using
`node scripts/smoke.cjs`, `node scripts/locales.cjs`, `node scripts/date-time.cjs`
and `node scripts/preferences.cjs`.

## License

This project includes code from [PrimeFaces Admin](https://github.com/tmulle/primefaces-admin-template)
under the [MIT License](LICENSE). The generated POM defaults to MIT. If you choose
different terms for your additions, update the POM and this README. Preserve the
original copyright and permission notice in copies or substantial portions of the
starter. Review [third-party notices](THIRD-PARTY-NOTICES.md) and any custom theme licenses.
]]#
