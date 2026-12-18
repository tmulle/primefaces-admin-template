# Developer cookbook

## Configure your portal

Open [the application property reference](../ARCHITECTURE.md#settings) before
editing `src/main/resources/application.properties`. The [examples](../ARCHITECTURE.md#configuration-examples)
show how to simplify the sidebar and test the idle warning in dev mode.

## Add a page

Use `src/main/resources/META-INF/resources` as the web root. Copy
`empty.xhtml` to `customers.xhtml`. Keep the absolute Facelets template path
and change the title and content. Add `customers=Customers` in
`src/main/resources/messages.properties` and `customers=Clientes` in
`messages_es.properties`. Add the following inside the menu in
`template/menu.xhtml`.

```xml
<h:link id="customers" outcome="/customers">
    <i class="pi pi-users" aria-hidden="true"/>#{msg.customers}
</h:link>
```

Group related links with HTML `details` and `summary`. Wrap a group in a
`ui:fragment` with a `rendered` condition when its visibility depends on a role.
Protect the destination independently on the server.

Use ordinary Faces backing beans and PrimeFaces components. See the
[PrimeFaces Showcase](https://www.primefaces.org/showcase/) for component examples.
The application requires no page annotations or custom registry.

## Sign in and protect a page

The portal starts in guest mode. See [Optional authentication](../SECURITY.md)
to add a provider, customize the account menu and protect both Faces mappings.

## Localize values and messages

Use Preferences → Language to preview a language. Saving the selection reloads
the page, so finish unrelated edits first. In a Facelet, declare
`xmlns:a="jakarta.faces.composite/admin"` and use an Instant for timestamps.

```xml
<a:timestamp value="#{customerView.updatedAt}"/>
<h:outputText value="#{customerView.balance}">
    <f:convertNumber type="currency" currencyCode="USD"/>
</h:outputText>
```

The browser zone is the default, with UTC as fallback. Users can override
the zone independently of the formats. For ISO output, save **ISO 8601** in
both format selectors and check **About → Regional settings**. The
[timestamp guide](../ARCHITECTURE.md#displaying-timestamps) covers offsets,
explicit source zones for `LocalDateTime` and the `admin.timestamp` converter.

Currency formatting
preserves the amount. To show a localized error, use
`Notifications.builder().error().summary("failure").send();`.
See [the builder guide](../ARCHITECTURE.md#notifications) for redirects,
field validation and lifetime settings. Use `p:confirm` inside a command
to reuse the global confirmation dialog.

## Errors and deployment

In dev, preview `/errors/403.xhtml`, `/errors/404.xhtml` and
`/errors/500.xhtml`. These direct previews return 200. A missing page
exercises actual 404 handling. The templates use the same bundles as Home.
See [Inactivity and session expiry](../ARCHITECTURE.md#inactivity-and-session-expiry)
for idle settings and [Protecting edits](../ARCHITECTURE.md#protecting-edits)
for form integration.

```sh
./mvnw clean verify
java -jar target/quarkus-app/quarkus-run.jar
```

Deploy the entire quarkus-app directory. See [theme installation](themes.md) for branding.
