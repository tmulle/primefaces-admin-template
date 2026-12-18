# Portal authentication examples

Run one mode at a time from this module. Restart Maven when changing modes.
Open http://localhost:8083/index.xhtml and use the avatar menu.

| Command | Sign-in behavior | Browser check |
| --- | --- | --- |
| `./mvnw quarkus:dev` | Guest access only | `node scripts/security.cjs guest` |
| `./mvnw -Pform quarkus:dev` | Themed form | `node scripts/security.cjs form` |
| `./mvnw -Pbasic quarkus:dev` | HTTP Basic challenge | `node scripts/security.cjs basic` |
| `./mvnw -Poidc quarkus:dev` | Keycloak via Dev Services | `node scripts/security.cjs oidc` |

Use `alex` with `user-demo` for an ordinary user, `samantha` with
`admin-demo` for an administrator or `jordan` with `both-demo` for both roles. All sample credentials and client secrets
are public development fixtures. The Maven profiles select dependencies
and activate the matching Quarkus configuration for the dev goal.
The default packaged build has no active login mechanism. Run dev mode from
the demo directory so Quarkus finds the external `config` directory. Keep that
directory out of production deployments.

Form and Basic use embedded accounts in `config/application-form.properties`
and `config/application-basic.properties`. The Basic challenge begins on the
profile page. Use a fresh private browser session to change users because
browsers cache credentials and offer no reliable application logout.

**OIDC in development (Quarkus 4 and 3.40.1.2).** If Docker and Podman are unavailable
and no external issuer is configured, Quarkus can start its lightweight OIDC provider.
A login screen with `alice`, `bob` and **Custom user** identifies this provider.
It does not import the Keycloak realm or its demo accounts. To test the supplied users,
roles and Keycloak sign-out, stop dev mode, start Docker or Podman, then restart dev mode.

For Keycloak, start Docker or Podman first. Quarkus imports `config/portal-realm.json`
and reads `config/application-oidc.properties`. The demo client allows localhost
and 127.0.0.1 on port 8083. Update its redirect URIs before using a different
port and restart Dev Services with the new realm. Sign-out ends the local
session and redirects through Keycloak. To test another port, set
`BASE_URL` for the browser check as well.

The browser checks require Chrome and Playwright as described in README.md.
They exercise both Faces mappings, both roles and available account actions.
The OIDC check expects local Keycloak. Use the
[starter security guide](../primefaces-admin-starter/SECURITY.md) to configure
your own portal. The examples follow the approach in
[Quarkus Faces Security](https://github.com/melloware/quarkus-faces-security).

## Verify renewal

With the local Keycloak demo running, use `node scripts/expiration.cjs`.
The check waits in real time for the ID token renewal window, clicks
Stay signed in and checks that the server returned a later expiration.
This can take several minutes. See the
[session policy](ARCHITECTURE.md#session-expiration-providers) for other
authentication methods and the [starter guide](../primefaces-admin-starter/SECURITY.md#session-warnings-and-renewal)
for Authentik settings.

## Multiple roles

The demo keeps `admin` and `user` independent. The profile uses the same
predicates as the servlet filter for the two multi-role pages. Quarkus
requires authentication for both Faces mappings. The servlet filter then
checks the roles even when the request bypasses the menu. Only jordan can
open Both roles. All three accounts can open Either role.

If an existing Keycloak Dev Service still uses the old realm, restart the
demo with a fresh Dev Service or add the account and both realm roles to
that development realm. Importing the JSON is a provisioning step.

## Preferences across sign-in and sign-out

The identity provider authenticates the user. A separate preference store
holds the signed-in user's settings. After logout the guest's browser
preferences apply again. HTTP Basic credentials can remain cached by the
browser. Use a fresh browser context to test a different Basic user.
See [preference storage](ARCHITECTURE.md#storage) for provider selection,
expiration and capacity.
