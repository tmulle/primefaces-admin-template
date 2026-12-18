# Optional portal authentication

Run `./mvnw quarkus:dev` for a public portal. No provider, accounts or login
configuration are required. The avatar opens guest preferences. The starter
uses `quarkus-security` to read the request identity and enforce URL policies.
The profile and administration routes remain protected even without a provider.

## Choose an identity store

See [authentication links](ARCHITECTURE.md#authentication-links) and
[session warnings](ARCHITECTURE.md#session-warnings) for the `app.*` settings
that work alongside the Quarkus security configuration.

An identity store supplies user accounts, credential verification data and
roles. The login mechanism determines how a user authenticates. Choose them
separately when using [form login](#form-login) or [HTTP Basic](#http-basic).

- Guest access needs no identity store.
- For development, the embedded properties example below defines local users and roles.
- For a relational database, see [Quarkus JDBC security](https://quarkus.io/guides/security-jdbc).
  Configure the datasource, credential verifier and role queries for your schema.
- With [OpenID Connect](#openid-connect), Keycloak or Authentik handles login
  and supplies claims. The application does not need a local password store.

An application may still use a database for profiles or preferences independently
of its authentication choices.

## Connect an identity

Quarkus supplies a request identity through `SecurityIdentity`. Override
`getDisplayName()`, `getTitle()` and `getAvatarUrl()` in `PortalUser` for your
directory or verified claims. A null avatar selects the account icon.
Use `#{currentUser.authenticated}` and `#{currentUser.hasRole('editor')}`
to control presentation. In Java, inject `CurrentUser` for the same checks.

Protect the URLs separately. Both `/profile.xhtml` and `/profile.jsf` require
authentication. The `/admin/*` policy requires authentication and
`AdminAccessFilter` checks the admin role before rendering the page. Match
your provider's role names and protect business methods with `@RolesAllowed`
where appropriate. Hiding a link or disabling the profile feature alone
does not establish an access policy.

The profile badge and account menu use these settings from `application.properties`.

| Setting | Purpose |
| --- | --- |
| `app.auth.mode` | Profile badge label (`guest`, `form`, `basic` or `oidc`). The archetype sets this automatically. It does not enable authentication. |
| `app.auth.login-page` | Faces outcome for sign-in. Defaults to `/login` for form authentication. Use a protected page such as `/profile` to trigger a browser or provider challenge. |
| `app.auth.logout-path` | Local endpoint such as `/auth/logout` that completes provider logout after the Faces session ends. Leave unset for built-in form logout. |

Use a trusted application path for logout. Keep the profile feature enabled
when using it as the login destination. The session timer combines servlet inactivity
with the available authentication deadlines.

## Form login

Choose an identity store that validates usernames and passwords. For a
local exercise, add `io.quarkus:quarkus-elytron-security-properties-file`
to Maven dependencies and use the following development settings.
Supply the two environment variables with local test passwords.

```properties
%dev.quarkus.security.users.embedded.enabled=true
%dev.quarkus.security.users.embedded.plain-text=true
%dev.quarkus.security.users.embedded.users.reader=${READER_PASSWORD}
%dev.quarkus.security.users.embedded.roles.reader=user
%dev.quarkus.security.users.embedded.users.manager=${MANAGER_PASSWORD}
%dev.quarkus.security.users.embedded.roles.manager=admin
%dev.app.auth.mode=form
%dev.quarkus.http.auth.form.enabled=true
%dev.quarkus.http.auth.form.login-page=/login.xhtml
%dev.quarkus.http.auth.form.error-page=/login.xhtml?failed=true
%dev.quarkus.http.auth.form.landing-page=/profile.xhtml
%dev.quarkus.http.auth.form.http-only-cookie=true
```

The themed login page posts to Quarkus at `/j_security_check`. Sign-out
clears the authentication cookie and invalidates the local session.
Keep plaintext users local to development. For deployment use HTTPS,
a production identity store and a persistent session encryption key shared
by all instances. See [Quarkus form authentication](https://quarkus.io/guides/security-authentication-mechanisms#form-auth).

## HTTP Basic

Use the same local identity store and replace the form settings with these
two entries.

```properties
%dev.app.auth.mode=basic
%dev.quarkus.http.auth.basic=true
%dev.app.auth.login-page=/profile
```

Opening the protected profile triggers a browser challenge. Browsers cache
credentials, so the portal omits sign-out in this mode. Use a new private
browser session to switch users. Use HTTPS for deployments.

## OpenID Connect

Add `io.quarkus:quarkus-oidc` and register a confidential web client.
The following example uses Keycloak realm roles. Adapt the role and
principal claims for your provider. Supply connection settings through
the deployment environment.

```properties
app.auth.login-page=/profile
app.auth.logout-path=/auth/logout
quarkus.http.auth.permission.logout.paths=/auth/logout
quarkus.http.auth.permission.logout.policy=authenticated
quarkus.oidc.auth-server-url=${OIDC_ISSUER}
app.auth.mode=oidc
quarkus.oidc.application-type=web-app
quarkus.oidc.client-id=${OIDC_CLIENT_ID}
quarkus.oidc.credentials.secret=${OIDC_CLIENT_SECRET}
quarkus.oidc.token.principal-claim=preferred_username
quarkus.oidc.roles.source=accesstoken
quarkus.oidc.roles.role-claim-path=realm_access/roles
quarkus.oidc.authentication.restore-path-after-redirect=true
quarkus.oidc.logout.path=${app.auth.logout-path}
quarkus.oidc.logout.post-logout-path=/index.xhtml
```

Register the public application URLs that initiate login as allowed
redirects and the home URL ending in `/index.xhtml` as the post-logout
redirect. Use narrowly scoped HTTPS URLs in production. Check that the
provider supports RP-initiated logout. See the
[Quarkus authorization code flow guide](https://quarkus.io/guides/security-oidc-code-flow-authentication).

## Verify the deployment

Deploy only the contents of `target/quarkus-app`. Never deploy the source
tree, local `config` directory or development realm. Keep demo accounts out
of the production identity store. Launch without development profiles.
For form login, configure a stable, private
`QUARKUS_HTTP_AUTH_SESSION_ENCRYPTION_KEY` shared by the application instances.

Terminate TLS at a trusted endpoint. Check the actual browser response
for Secure and HttpOnly session cookies, including after redirects through
a proxy. Limit proxy forwarding to trusted hosts. Test your provider's
redirect flow before tightening SameSite. See the [Quarkus HTTP
reference](https://quarkus.io/guides/http-reference) and
[authentication settings](https://quarkus.io/guides/security-authentication-mechanisms).

The default HTTP headers prevent content sniffing, restrict framing to
the same origin, block object embeds and restrict the base URL. They do
not restrict scripts. Test a stricter script policy with your Faces and
PrimeFaces scripts before enforcing it. Confirm that guide links and
development error previews are absent, `/guides/SECURITY.md` returns 404,
and errors contain no stack traces.

Visit both profile mappings and both admin mappings in a fresh browser.
Guests must be challenged or denied. A signed-in user should reach the
profile and receive 403 on the admin page. A user with the admin role
should reach both. After form or provider logout, opening the profile
again should require authentication.

## Session warnings and renewal

See [session expiration providers](ARCHITECTURE.md#session-expiration-providers)
for the timing policy. Quarkus Faces uses Undertow servlet sessions. A
[JDBC identity store](https://quarkus.io/guides/security-jdbc) can supply users
and roles for Basic or form login without a separate timeout provider.
To align form cookie renewal with every authenticated request, set
`quarkus.http.auth.form.new-cookie-interval=0S`. Review the cost of frequent
cookie writes in the [Quarkus authentication guide](https://quarkus.io/guides/security-authentication-mechanisms).

For a Keycloak or Authentik client that can issue refresh tokens, add the
following settings. Keep the warning shorter than the ID token lifetime.

```properties
quarkus.oidc.token.refresh-expired=true
quarkus.oidc.token.refresh-token-time-skew=${app.session.warning-duration}
```

For [Authentik](https://docs.goauthentik.io/add-secure-apps/providers/oauth2/),
use the application-specific issuer from discovery, typically
`https://auth.example.org/application/o/portal/`. Enable the provider's
`offline_access` mapping and request `quarkus.oidc.authentication.scopes=profile,email,offline_access`.
Replace the Keycloak role settings with mappings matching your issuer.
For example, if the ID token contains the desired application roles in
`groups`, use `quarkus.oidc.roles.source=idtoken` and
`quarkus.oidc.roles.role-claim-path=groups`. Verify role names and logout
redirects against the registered application before deployment.

## Preferences across sign-in and sign-out

The identity provider authenticates the user. A separate preference store
holds the signed-in user's settings. After logout the guest's browser
preferences apply again. HTTP Basic credentials can remain cached by the
browser. Use a fresh browser context to test a different Basic user.
See [preference storage](ARCHITECTURE.md#storage) for provider selection,
expiration and capacity.
