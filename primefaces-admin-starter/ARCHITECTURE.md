# Starter structure

The shared JAR owns the toast renderer, composite components,
layout CSS and tokens, browser behavior, localization, notifications, session
clock and preference services. The application owns the templates, pages,
navigation, translated bundles, security rules and theme overrides.
Customize `portal/PortalUser.java` for account presentation. The base
`CurrentUser` in core handles authentication and logout.
Date and time edits preview immediately in the current view. Save commits
them and Cancel restores the previous values.

The protected `profile.xhtml` page uses the shared Facelets template
`/WEB-INF/admin/profile.xhtml`. It shows the signed-in user's roles, security
identity, session deadlines and selected OIDC claims when available. The timers
use the existing session clock so viewing the countdown does not renew the session.
To add an application-specific card, define `profileExtra` inside `ui:decorate`.
The demo uses that slot for its page access examples.


The web root is `src/main/resources/META-INF/resources`. The main template
includes navigation, account menu, preferences and global feedback.
`template/error.xhtml` has fewer dependencies and shares the styles and
message bundles. Both load the application-owned `resources/admin/application.css`
last. See [themes](docs/themes.md) and the [cookbook](docs/cookbook.md).

## Navigation

Edit `template/menu.xhtml` in the application. Use `h:link` with a Faces outcome for
each page. A top-level group uses `details`, with a `summary` for its name and a
`div` with class `flyout` around its links. Give groups unique IDs so inline
navigation can restore expanded sections in a guest tab. Use a `ui:fragment`
to conditionally render a group and protect each destination on the server.

The shell matches the current URL path to a navigation link and marks its
ancestor groups automatically. In static, overlay and popup layouts, each level
indents by 1rem. In every layout, the bar follows the deepest visible selection.
Expanded ancestors retain their background and font weight. No selection classes or
backing bean flags are required.

The `--app-menu-indicator` token controls the selection bar. Its default is
`inset .2rem 0 var(--p-primary-color)`. To hide the bar across all themes, add
`:root { --app-menu-indicator: none; }` to `resources/admin/application.css`.
For one theme, define the token in its stylesheet instead. The background,
font weight and current-page announcement remain unchanged.

The shell positions the same links as a pinned sidebar, an overlay, a popup or a
horizontal bar. Narrow screens use a collapsible drawer. Native controls provide
keyboard activation. Escape dismisses an open flyout or drawer.

## Settings

Edit `src/main/resources/application.properties` in your application. The
tables cover the starter, generated applications and defaults supplied by
the shared core. In dev mode, open
[the local guide](http://localhost:8082/guides/ARCHITECTURE.md#settings)
on the starter's default port. The packaged application omits the guide.

- [Branding and navigation](#branding-and-navigation)
- [Preference controls and themes](#preference-controls-and-themes)
- [Account and error pages](#account-and-error-pages)
- [Authentication links](#authentication-links)
- [Regional defaults and storage](#regional-defaults-and-storage)
- [Toast messages](#toast-messages)
- [Session warnings](#session-warnings)
- [Configuration examples](#configuration-examples)

**Reading the defaults.** The starter supplies the values below in its
properties file unless a row says *core* or *optional*. Keep the supplied
keys when customizing the file. Several CDI injection points require them.
For an optional setting, omit the key to use its fallback. Boolean switches
accept `true` or `false`. A prefix such as `%dev.` overrides a value only
for that Quarkus profile.

Facelets use the CDI bean `ApplicationSettings` under the name `app`.
For example, `#{app.languagePreferences}` reads
`app.features.language-preferences`. Other beans read the settings for
authentication, saved preferences, Growl and session timing. Only the keys
in these tables are application properties. Maven generation arguments
such as `-Dtheme` and `-Dauth` choose files and initial settings at generation
time. Quarkus configuration uses its own `quarkus.*` namespace.

### Branding and navigation

| Property | Starter value | Effect |
| --- | --- | --- |
| `app.name` | `PrimeFaces Admin` | Display name in the shell and page titles. The archetype writes the chosen application name here. |
| `app.version` | `${quarkus.application.version}` | Application version shown in the footer and About. Normally follows your project's Maven version. Quarkus and core runtime versions are listed separately. |
| `app.logo` | `pi-th-large` | PrimeIcons class for the brand icon. The template adds `pi`. For an image, change the markup using the [branding guide](docs/themes.md#brand-the-portal). |
| `app.favicon` | `favicon.svg` | Path relative to the web root, for example `images/portal.svg`. Omit the leading slash. |
| `app.layout.menu-mode` | `horizontal` | Initial navigation for visitors without a saved layout. Choose `horizontal`, `static`, `overlay` or `popup`. Small screens use a drawer. |
| `app.layout.configurator-enabled` | `true` | Master switch for the preferences sidebar, gear and account link. The sidebar also hides when all five preference sections are off. A separate preferences page and header toggle can still operate. |

### Preference controls and themes

These switches control which sections appear in the supplied editor.
Hiding a control leaves existing saved choices intact. Test initial values
in a fresh guest browser context or with a new account.

| Property | Starter value | Effect |
| --- | --- | --- |
| `app.features.language-preferences` | `true` | Offer the supported Faces locales. Saving a language change reloads the page. See [locale selection](#locale-selection-and-message-lookup). |
| `app.features.date-time-preferences` | `true` | Offer the browser zone, UTC or a chosen zone, date and time formats, seconds and the zone label. Preview edits before saving. |
| `app.features.navigation-preferences` | `true` | Allow visitors to preview and save a menu layout. The initial value comes from `app.layout.menu-mode`. |
| `app.features.appearance-preferences` | `true` | Show the simple System, Light and Dark picker when the full theme configurator is off. The header quick switch saves independently. |
| `app.features.theme-preferences` | `false` | Show the full PrimeFaces theme configurator with its own color scheme control. It takes precedence over the simple picker. |
| `app.theme.presets` | `aura,lara,nora,material,metal,glass` | Comma-separated theme identifiers offered by the configurator. A generated custom theme is appended. Each theme must be available as a Faces resource. |

The startup theme is set by `primefaces.THEME` in
`src/main/resources/META-INF/web.xml`. Changing the list alone neither
installs a theme nor selects it at startup. See [theme installation](docs/themes.md)
and [moving the editor to a page](#editing-preferences).

### Account and error pages

| Property | Starter value | Effect |
| --- | --- | --- |
| `app.features.profile` | `true` | Show profile links for signed-in users. When disabled, the application filter redirects profile requests reaching it to the home page. Quarkus can still challenge a guest first. |
| `app.features.messages` | `false` | Show the signed-in account's messages section. Implement `AccountFeed` to supply entries. |
| `app.features.notifications` | `false` | Show the signed-in account's notifications section. The starter feed is empty. Growl messages use separate settings below. |
| `app.features.error-previews` | `false`, `true` in dev | Allow direct requests to example error pages. With previews disabled, direct requests return 404 and actual container errors still render the themed pages. |

### Authentication links

The guest starter omits these keys. The archetype adds the appropriate
settings when you choose authentication. Changing a label or hiding a link
does not secure a route. Configure the provider, URL policies and role checks
as described in [the security guide](SECURITY.md).

| Property | Starter value | Effect |
| --- | --- | --- |
| `app.auth.mode` | `guest` (application fallback) | Mode label for the profile badge. Values are `guest`, `form`, `basic` and `oidc`. The generator maps `-Dauth=none` and `-Dauth=guest` to guest access. |
| `app.auth.login-page` | Optional | Faces navigation outcome for Sign in. Form login defaults to `/login`. Basic and OIDC use the protected `/profile` outcome to trigger a challenge. Guests see no link when there is no outcome. |
| `app.auth.logout-path` | Optional | Context-relative provider endpoint starting with `/`. OIDC uses `/auth/logout`. Keep the Quarkus logout path and HTTP permission paths aligned. Form uses built-in logout. Basic credentials remain under browser control. |

### Regional defaults and storage

| Property | Starter value | Effect |
| --- | --- | --- |
| `app.preferences.date-pattern` | Optional, locale date | Initial custom date pattern, for example `yyyy-MM-dd`. Omit it to use the locale's medium date. |
| `app.preferences.time-pattern` | Optional, locale time | Initial custom time pattern, for example `HH:mm:ss`. Omit it to use the locale's short time. Custom patterns specify their own seconds. |
| `app.preferences.max-entries` | `1000` (core) | Positive integer limit for signed-in users in the default in-memory store, per application instance. The least recently accessed entry is evicted when capacity is exceeded. |
| `app.preferences.expire-after-access` | `P7D` (core) | Positive duration since the last store load or save. The default is seven days. Expired entries are removed during store operations. This timer is independent of login expiry. |

Set either pattern or both. Each accepts up to 48 characters from the
[supported pattern set](#custom-date-and-time-patterns). Invalid configured
patterns fail initialization. Select ISO 8601 in the editor for an offset
timestamp. The pattern keys take patterns rather than preset names.

These defaults apply before a visitor has saved settings. Guests save in
browser storage. The built-in signed-in store loses entries on restart.
A replacement `UserPreferencesStore` controls its own retention policy.
See [storage](#storage) for the extension point.

### Toast messages

| Property | Starter value | Effect |
| --- | --- | --- |
| `app.toasts.enabled` | `true` | Render the global Growl. Turning it off leaves inline Faces validation available. |
| `app.toasts.position` | `top-right` | Choose `top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center` or `bottom-right`. |
| `app.toasts.show-detail` | `true` | Include message detail alongside the summary when supplied. |
| `app.toasts.prevent-duplicates` | `true` | Suppress matching queued notifications for the same client ID, severity, summary and detail. The notification builder can allow repeats. |
| `app.toasts.success-life` | `3000` | Success confirmation, three seconds. |
| `app.toasts.info-life` | `5000` | Informational message, five seconds. |
| `app.toasts.warn-life` | `8000` | Warning message, eight seconds. |
| `app.toasts.error-life` | `0` | Error message, stays visible until dismissed. |
| `app.toasts.fatal-life` | `0` | Fatal message, stays visible until dismissed. |

Lifetimes are integer **milliseconds**. Use zero for manual dismissal.
Hover or keyboard focus pauses the timer. See [notifications](#notifications)
for the Java API and redirected messages.

### Session warnings

These settings control the signed-in browser experience. Servlet session
and identity provider timeouts are configured separately. The earliest
applicable deadline drives the warning. See [session expiration providers](#session-expiration-providers)
for form cookies, Basic and OIDC refresh behavior.

| Property | Starter value | Effect |
| --- | --- | --- |
| `app.session.idle-enabled` | `true` | Track user inactivity. Disabling this leaves server expiration warnings available. |
| `app.session.idle-timeout` | `15M` | Total inactivity duration, including the warning period. Use a duration such as `30M` or `PT1H`. When enabled, this must exceed the warning duration. |
| `app.session.expiration-enabled` | `true` | Include servlet and authentication deadlines in the browser warnings. Disabling this leaves idle tracking available and does not change server enforcement. |
| `app.session.warning-duration` | `1M` | Lead time before expiry, at least one whole second. Defaults warn after 14 minutes of inactivity. Generated OIDC configuration also uses this for the token refresh skew. |
| `app.session.auto-logout` | `true` | Submit the logout action at idle expiry when available. Set to `false` for a warning only. HTTP Basic always uses warning-only behavior. |
| `app.session.sync-tabs` | `true` | Share activity and logout events across tabs in the same session using `BroadcastChannel` where available. Otherwise each tab tracks activity independently. |
| `app.session.oidc-expiration-claim` | Optional | Name of a top-level numeric ID token claim containing the absolute session deadline in Unix epoch seconds. Set only when your issuer supplies a reliable boundary. This takes precedence over an optional refresh opportunity. |

### Configuration examples

For a portal with a static initial layout and a simpler preferences panel,
change these entries in `application.properties`. Use a fresh guest context
to see the initial layout.

```properties
app.layout.menu-mode=static
app.features.navigation-preferences=false
app.features.theme-preferences=false
app.features.appearance-preferences=false
```

To exercise the idle dialog locally with an authenticated user, add the
following profile overrides. After 45 seconds without activity, the warning
starts its 15-second countdown unless another deadline intervenes.

```properties
%dev.app.session.idle-timeout=60S
%dev.app.session.warning-duration=15S
```

## Reuse

The application uses ordinary Facelets and CDI. Optional composites in
`resources/admin` provide a page header, form actions, empty state and
timestamp. The application builds without any other project in the repository.

## Editing preferences

The starter can use a fixed theme and a standalone settings page. The sidebar
uses the same fields and actions. Each switch controls the corresponding
sidebar section.

See [preference controls and themes](#preference-controls-and-themes)
for the switches and defaults.

The sidebar hides automatically when all preference sections are off. To hide the entire sidebar and its links, set
`app.layout.configurator-enabled=false`. Create a regular Facelets view
using `/template/template.xhtml` and declare `xmlns:a="jakarta.faces.composite/admin"`.
For example, this form offers language and time settings without any theme controls.

```xml
<h:form id="personal">
    <a:preferenceFields/>
    <a:preferenceActions/>
</h:form>
```

Pass `language="false"` or `dateTime="false"` to omit a field group.
For only the clock, pair `a:dateTimePreferences` with `a:preferenceActions`.
These composites use the template's shared commands. No account menu or
PrimeFaces theme configurator is required.

Each Faces view has a `PreferencesView` draft shared by editors in that view.
Language previews translate the editor and reformat timestamps. Saving a
language change reloads the page to translate the entire view. Finish any
unrelated unsaved form edits first. Navigation and theme previews update the
layout in place. Reset modifies the draft. Cancel, Escape, closing the panel
or clicking outside it restores committed settings. A normal page reload also
discards the draft. Save commits the full snapshot.

### Storage

The session holds an immutable `UserPreferences` snapshot. The signed-in principal
comes from Quarkus `SecurityIdentity`. Authentication providers verify users and
roles. A separate `UserPreferencesStore` saves their settings.

* **Guests** share the application's `localStorage` entry in the current browser
  profile. The key includes the context path and application name. When storage
  is blocked, settings last for the current server session. Expanded menu groups
  use guest-only `sessionStorage` for the tab.
* **Signed-in users** load their own saved settings or start with the browser's
  negotiated language, detected time zone and application defaults. Signing in
  does not import the guest's choices. No account identifier or authenticated
  preference snapshot is written to Web Storage. Normal session and authentication
  cookies still apply.
* **Sign-out** restores the guest settings. BASIC browsers may reuse cached
  credentials until the browser session ends.

The default `InMemoryUserPreferencesStore` runs in one JVM. These optional
`application.properties` values show the defaults.

```properties
app.preferences.max-entries=1000
app.preferences.expire-after-access=P7D
```

Both limits must be positive. The store evicts the least recently accessed account
at capacity and removes expired entries on the next read or write. The duration
runs from the last store load or save, independently of session activity. Active
sessions keep their current snapshot. Restarting the application clears the store.

For durable or shared storage, implement
`io.github.mullet.admin.view.UserPreferencesStore` in one `@ApplicationScoped`
CDI bean. Quarkus replaces the default store automatically. No provider
setting or changes to `CurrentUser` are required.

1. Return an `Optional<UserPreferences>` from `load(String principal)`. An empty
   result selects defaults. Include the tenant or issuer in the key if names can repeat.
2. Implement `save(String principal, UserPreferences preferences)` with an atomic
   write. Throw on failure so the session keeps its previous settings.
3. Store the language tag, menu mode, date/time settings string, preset and theme
   JSON together. The clock uses `DateTimeSettings.getSettings()`. The theme
   includes the color scheme and PrimeFaces token overrides.

### Quick light and dark switch

Declare `xmlns:a="jakarta.faces.composite/admin"` on a page using the main
template. Place `<a:themeToggle/>` anywhere in the page, including outside a form.
Multiple switches share the same state. The template's feedback form handles
the request even when the sidebar is disabled.

The switch saves only Light or Dark immediately. Cancel discards other draft
changes and keeps the switch selection. To follow the device again, choose
System in appearance preferences and save.

### Applying appearance before the first paint

Keep the shared `/template/appearance.xhtml` include in the `last` facet of
`h:head` in both the page and error templates. PrimeFaces has written the
theme stylesheet link at that point. The synchronous scripts restore the
application's appearance before the body renders. With the theme editor
enabled, PrimeFaces applies the saved tokens. A fixed preset only needs
the CSS color scheme. The quick switch updates the saved scheme.

When moving the controls to a settings page, keep the head include and
the preference synchronization commands in the layout. Disable the sidebar
with `app.layout.configurator-enabled=false`. Keep the relevant preference
features enabled so the application can still apply saved choices.

The sidebar and its theme configurator are examples. You can replace either
without changing the preference store. The shared `preferences.js` handles
preview, Save, Cancel and the header toggle. For the optional configurator,
load the following script immediately before `preferences.js` in the main template.

```xml
<h:outputScript library="admin" name="js/theme-configurator.js" target="body" rendered="#{app.themePreferences}"/>
```

The PF 17 M3 adapter in `resources/admin/js/theme-configurator.js` stages the
configurator's native save operations and switches preset stylesheets in
place. The M3 configurator uses SelectOneButton for scheme and density.
When upgrading a generated app with the full configurator, copy the
`syncAdminPreferences` and `cancelAdminPreferences` commands from the M3
starter. Keep their `onsuccess` callbacks so PrimeFaces disposes the previous
editor before binding controls with the same IDs. The fixed theme picker
does not require this step. Recheck the configurator events and preset resource URLs when upgrading
PrimeFaces. Run `node scripts/preferences.cjs` and `node scripts/date-time.cjs`
against a development server to check editing, storage and cancellation.

## Displaying timestamps

Use the standard Faces converter for input conversion, date-only values or a
fixed server-rendered format. For example, a birthday stored as `LocalDate`
should keep the same date wherever the user is located.

```xml
<h:outputText value="#{customer.birthday}">
    <f:convertDateTime type="localDate" pattern="dd MMM yyyy" locale="#{i18n.locale}"/>
</h:outputText>
```

For a `java.util.Date`, use `type="both"` and
`timeZone="#{dateTimePreferences.timeZone}"` to share the saved zone.
The [Faces converter](https://jakarta.ee/specifications/faces/3.0/jakarta-faces-3.0.pdf#page=290)
applies its settings when Faces processes the component.

Use `<a:timestamp>` to render a semantic HTML `time` element. Java formats
the timestamp on the initial request and on PrimeFaces AJAX updates. The
browser reports its time zone during preference synchronization. UTC is the
fallback. The preview takes a fresh sample when you edit a setting and stays
still between edits. Pattern edits wait 250 ms after typing before validation.

Use `Instant`, `OffsetDateTime`, `ZonedDateTime`, `Calendar`, `java.util.Date`
or `java.sql.Timestamp` directly. For a `LocalDateTime`, supply the original
`sourceZone` as a zone ID. The separate `timeZone` controls display. When
clocks change, a local time can occur twice or never occur. The converter
rejects both cases so the application can resolve them explicitly using an
offset or instant. Use standard Faces converters for input, date-only values,
time-only values and local appointments that should stay at the same wall time.

The composite uses the output-only `admin.timestamp` converter. To reuse it
on an existing output component, pass the same options as Faces attributes.
Give the output an ID and the `dt-stamp` class to include it in AJAX previews.

```xml
<h:outputText id="created" styleClass="dt-stamp" value="#{order.createdAt}">
    <f:converter converterId="admin.timestamp"/>
    <f:attribute name="sourceZone" value="America/New_York"/>
</h:outputText>
```

```xml
<a:timestamp value="#{order.createdAt}"/>
<a:timestamp value="#{audit.recordedAt}" timeZone="UTC"
             datePattern="yyyy-MM-dd" timePattern="HH:mm:ss" showTimeZone="true"/>
<a:timestamp value="#{event.startsAt}" type="date" dateStyle="long" showTimeZone="false"/>
<a:timestamp value="#{ticket.updatedAt}" timePattern="hh:mm a"/>
```

Type accepts `date`, `time` or `both`. A component pattern overrides only
its own field. An explicit `dateStyle` overrides the user's date pattern.
When both are specified, `datePattern` takes precedence. A custom time
pattern controls seconds directly, so include `ss` when needed. The separate
time-zone suffix still follows `showTimeZone`. Standard date styles are
`default`, `short`, `medium`, `long`, `full` and `iso`. Locale defaults use a medium
date and short time. Inject `DateTimePreferences` for `format(instant)` and
`getZoneId()` in Java.

### Reading the regional summary

**About → Regional settings** describes the saved configuration. Preview
edits leave this summary unchanged until **Save**. **Cancel** discards edits.

| Saved date and time settings | Label |
| --- | --- |
| Both formats set to ISO 8601, in any time zone | ISO 8601 |
| Browser time zone, both locale formats, seconds off and zone label on | Locale default |
| Any other combination, including just one ISO field | Custom |

The shared Facelet reads `dateTimePreferences.formatLabelKey` and looks up
the label in the application's message bundle. The number and currency
examples use the active locale independently of these settings.

### ISO 8601

Choose **ISO 8601** independently in either format menu. Selecting UTC alone
leaves the locale's date and time conventions intact.

| Selection | Example in UTC |
|---|---|
| ISO date with a 12-hour clock and zone label off | `2026-12-18 3:13 AM` |
| Custom date (`dd/MM/yyyy`) with ISO time | `18/12/2026 03:13:04Z` |
| Both ISO | `2026-12-18T03:13:04Z` |

ISO time always includes whole seconds and the offset for that instant.
Zero offset appears as `Z`. The same instant in New York appears as
`2026-12-17T22:13:04-05:00` with both ISO options. **Show seconds** and
**Show time zone** are disabled for ISO time. Their previous values apply
again when you switch back. Display precision leaves the original instant intact.

Use `dateStyle="iso"` for a component-level ISO date. A date-only ISO value
has no zone suffix. Only the combined ISO preset joins date and time with
`T`. The stored preference key is `iso` for each selector.

### Custom date and time patterns

Choose **Custom** in either format menu. The live preview accepts this
case-sensitive subset of Java `DateTimeFormatter` patterns, up to 48 characters
per field. The same rules apply to component attributes and application defaults.

| Field | Supported tokens | Examples |
| --- | --- | --- |
| Date | `yy`, `yyyy`, `M`, `MM`, `MMM`, `MMMM`, `d`, `dd`, `EEE`, `EEEE` | `yyyy-MM-dd`, `EEE, dd MMM yyyy` |
| Time | `H`, `HH` (24-hour), `h`, `hh` (12-hour), `m`, `mm`, `s`, `ss`, `a` (AM/PM) | `HH:mm:ss`, `h:mm a` |

Both fields allow spaces, periods and hyphens. Dates also allow commas and
slashes, and times allow colons. Use uppercase `M` for month and lowercase
`m` for minute. Use `a` with a 12-hour clock. Quoted literals, week years and
zone tokens are outside the supported set.

**Save** validates and persists both fields with the existing preferences.
**Cancel** restores the saved display. **Reset** previews browser and locale
defaults. Existing standard preferences retain their original six-field
representation. Custom settings append the date and time patterns. Treat
the full settings string as opaque in a custom store and allow 256 characters.

To set initial formats for visitors without saved preferences, optionally add
either or both of these lines to `application.properties`.

```properties
app.preferences.date-pattern=yyyy-MM-dd
app.preferences.time-pattern=HH:mm:ss
```

Check the committed example on **About → Regional settings**. Run
`node scripts/date-time.cjs` against the development server to test
preview, validation, persistence and cancellation.

## Validation messages

Use `messages.properties` and `messages_es.properties` for UI text, including
page titles, menu labels, error descriptions and toast messages. Access these
with `#{msg.key}` or `I18n.text("key")`.

Use `ValidationMessages.properties` and `ValidationMessages_es.properties`
for validation. Faces uses this bundle for required fields, validators and
converters. Provide a localized label with `p:outputLabel` or the component's
`label` attribute. Faces messages use positional placeholders such as `{0}`.
Use `#{validation['login.username']}` for an explicit validation message.

Jakarta Bean Validation reads the same files by convention. For example,
`@Size(max = 80, message = "{customer.name.length}")` can use
`customer.name.length=must contain at most {max} characters.`
Supply the corresponding Spanish key too. Keep the field name out of this
message because Faces adds the localized label. Constraints without an
application override use the provider's built-in translations.

PrimeFaces client message interpolation is enabled. Automatic constraint
metadata transformation is disabled so that @Size violations can reach the
validator without a generated maxlength truncating the input. Set explicit
HTML limits only when truncation or preventing further typing is intended.

## Locale selection and message lookup

The session-scoped `I18n` bean reads the default and supported locales from
`src/main/resources/META-INF/faces-config.xml`. The first matching browser
preference wins. A language-only preference uses its configured region.
A regional browser locale can retain its own formatting. For example, fr-FR
uses French text with French regional formats when fr-CA is configured.
An unmatched browser uses the Faces default, then the JVM formatting locale
when no default is available. The selection lasts until reset or sign-out.

To add French for Canada, for example, follow these steps.

1. Add `<supported-locale>fr-CA</supported-locale>` under `locale-config`.
   Change `default-locale` to set a different application fallback.
2. Add `messages_fr.properties` and `ValidationMessages_fr.properties`.
   Use the language files for shared text and optional `_fr_CA.properties`
   files for regional differences. Missing keys fall back to the base files.
3. Optionally add `language.fr-CA=Français (Canada)` to the UI bundle.
   Otherwise the selector uses the locale's own display name.
4. Include the regional locales in `quarkus.locales` for native builds.
   PrimeFacesLocale loads available client scripts, trying the region first,
   and skips the script when the library ships no matching translation.
   The configurator adapter translates `tc.` labels from the base bundle.

Inject `I18n` into a CDI bean to change the session and active view.

```java
i18n.setLanguageTag("fr-CA");
i18n.setLocale(Locale.JAPAN);
i18n.resetLocale();  // Negotiate again using this request.
```

Explicit choices accept valid locales beyond the browser selection list.
Use the supported list for user-facing choices. Changing a locale does not
supply new translations. Refresh the full page after a change to reload
client scripts and previously rendered labels.

```java
Locale active = I18n.currentLocale();
Locale fromView = I18n.resolveLocale(facesContext);
Locale requested = I18n.requestLocale(facesContext);
String title = I18n.text("home");
String translated = I18n.text(Locale.CANADA_FRENCH, "home");
String required = I18n.message("ValidationMessages", Locale.JAPAN, "login.username");
```

`currentLocale()` reads the Faces view first and negotiates when there is
no view. Outside Faces, pass a locale explicitly for deterministic formatting.
`text`, `message` and the session method `formatMessage` accept MessageFormat
arguments. An unknown key raises MissingResourceException. Use
`I18n.bundle(baseName, locale).containsKey(key)` for optional labels.

### Dedicated message bundles

Add properties files under `src/main/resources` as needed. For example,
put `job.started=Job started.` and `job.failed=Job {0} failed.` in
`logging.properties` and `customer.missing=Customer {0} was not found.`
in `exceptions.properties`. Add translations such as `exceptions_fr.properties`
alongside the base file.

```java
private static final I18n.Bundle LOG_MESSAGES = I18n.bundle("logging");
private static final I18n.Bundle ERRORS = I18n.bundle("exceptions");
```

The reference stores only the bundle name. Each call resolves the current
Faces locale or, outside Faces, the JVM formatting locale. Pass a locale
explicitly to keep logs consistent across requests. Preserve the original
exception when logging a failure.

```java
log.info(LOG_MESSAGES.text(Locale.ENGLISH, "job.started"));
log.error(LOG_MESSAGES.text(Locale.ENGLISH, "job.failed", jobId), failure);
throw new IllegalArgumentException(ERRORS.text("customer.missing", customerId));
```

For a file such as `i18n/orders.properties`, use `I18n.bundle("i18n.orders")`.
For native builds, append the corresponding patterns to
`quarkus.native.resources.includes` in `application.properties`, for example
`logging*.properties,exceptions*.properties,i18n/orders*.properties`.

## Notifications

Start a new builder in a Faces action. `summary` and `detail` accept keys in
the UI message bundle and independent MessageFormat arguments. Add your own
keys to every supported translation. These examples use `saved=Saved` and
`savedDetail=Saved {0} changes.`.

```java
Notifications.builder().success().summary("saved").send();

Notifications.builder()
        .success()
        .summary("saved")
        .detail("savedDetail", count)
        .keepOnRedirect()
        .send();
```

The default level is info. Choose `success()`, `info()`, `warn()`, `error()` or
`fatal()`. For already translated text, use `summaryText` and `detailText`.
Growl escapes all text. Avoid displaying internal exception details.

For a business validation failure, use the full client ID and return from
the action. Include the field and its message in the AJAX update.

```java
if (isTaken(username)) {
    Notifications.builder()
            .validationError("account:username")
            .summary("usernameTaken", username)
            .send();
    return;
}
```

```xml
<p:message for="username"/>
```

`validationError` marks validation failed and requests rendering. It cannot
redirect. For a field hint without a validation failure use
`forComponent("account:username")`. Ordinary error toasts leave validation
state alone. The global Growl ignores field messages.

`keepOnRedirect()` uses the standard Faces flash, which retains **all** messages
in the request. Duplicate checks compare the target, severity, summary and
detail in the Faces message queue. Use `allowDuplicates()` to opt out for one
send. The builder requires an active Faces request.

Configure the global Growl with `app.toasts.*` in application.properties.
Each severity has its own lifetime in milliseconds. A value of zero keeps
a message until dismissal. Default lifetimes are 3000 for success, 5000 for
information, 8000 for warnings and zero for errors and fatal messages.
Choose top-right, top-left, top-center, bottom-right, bottom-left or
bottom-center for `position`. Other switches are `enabled`, `show-detail`
and `prevent-duplicates`. Disabling the Growl leaves field validation intact.
Account menu notifications have their own `app.features.notifications` switch.

Faces stores success as an informational message. ToastRenderer recognizes
the marker and asks PrimeFaces to render its success severity. The small
toasts.js adapter handles keyboard dismissal and per-item timers. Recheck
the Growl markup and severity names when upgrading PrimeFaces.

## Inactivity and session expiry

Authenticated users see a countdown during the last minute of a
15-minute idle period. Stay signed in renews the session without submitting
the page's business forms. Pointer, keyboard, touch and scrolling activity
extend the idle period until the dialog opens. Background AJAX can extend
the estimated servlet session lifetime without postponing idle logout.

Configure these defaults in `application.properties`.

```properties
app.session.idle-enabled=true
app.session.idle-timeout=15M
app.session.expiration-enabled=true
app.session.warning-duration=1M
app.session.auto-logout=true
app.session.sync-tabs=true
```

Use whole seconds or longer for the warning and keep it shorter than the
idle timeout. Disabling idle detection keeps the servlet expiry warning.
Disabling automatic logout leaves the dialog open until the user responds
or the session expires. HTTP Basic always uses this warning-only behavior
because browsers retain the credentials. Where logout is available, the
timer submits the same Faces action as the account menu. Forced expiry
takes priority over edits and can discard drafts.

Tabs sharing a session exchange activity and logout events via
`BroadcastChannel` when available. Otherwise each tab runs independently.
Suspended tabs can run timers late. Enforce session limits on the server
and configure the identity provider independently.

## Protecting edits

Opt in per form. Search fields and other unmarked forms stay independent.

```xml
<h:form id="editor" xmlns:a="jakarta.faces.composite/admin">
    <a:unsavedChanges/>
    <!-- Application fields and save action -->
</h:form>
```

Alternatively set `pt:data-track-changes="true"` on the form using
`xmlns:pt="jakarta.faces.passthrough"`. Place `data-ignore-changes` on
a field or wrapper to exclude it. The tracker compares enabled, named
controls with their initial values across AJAX wizard steps. It ignores
hidden inputs. For custom widgets call `AdminChanges.markDirty('editor')`.
Pass the rendered form client ID, including any naming container prefixes.

Internal links and manual account logout offer Keep editing and Discard
changes. Browsers control the native reload, back and close prompt and
may suppress it. For a scripted action such as closing a dialog, use
`AdminChanges.confirm(() => PF('editDialog').hide(), 'editor')`.
Omit the ID for actions that leave the whole page.

Call `AdminChanges.reset('editor')` after loading another record or after
a confirmed save. For example, return a `saved` callback parameter from
the action and use `oncomplete="if (args?.saved) AdminChanges.reset('editor')"`.
Keep the baseline on validation and persistence failures. For a successful
Faces AJAX redirect, use `AdminChanges.savedRedirect` in `onsuccess` with
the form ID, XML response and expected destination path including the
context root. Unsaved values live only in the current page.

## Session expiration providers

The default warning starts one minute before the earliest known deadline.
Set `app.session.warning-duration` once for both idle and session warnings.
Use `app.session.expiration-enabled=false` to retain only the idle policy.
The browser compares server timestamps from the initial view and subsequent
PrimeFaces AJAX responses. The server sends timing information only.
An AJAX response without timing information cannot extend the deadline.

| Authentication | What the clock measures |
| --- | --- |
| Guest | No timer |
| Basic | Servlet inactivity. Browser credentials may survive expiry. |
| Form | Earlier of servlet inactivity and the estimated authentication cookie limit |
| OIDC web app | Servlet inactivity plus the available ID token or issuer session information |
| JDBC identity store | Same rules as the configured login mechanism |

Form login uses the shorter of the configured timeout and cookie max age,
less the cookie renewal interval. This conservative estimate can warn early.
If the interval spans the entire lifetime, the cookie age is unknown and
the clock falls back to the servlet session. The demo renews cookies on
each authenticated request at the cost of more cookie writes.

A nonrenewable ID token provides a fixed deadline. With proactive refresh,
the warning offers a refresh and the response supplies the new deadline.
Passing a refresh opportunity alone does not force logout. Without proactive
refresh, Quarkus can renew on the next request and the clock uses the servlet
limit. If the issuer provides a reliable absolute end time, set
`app.session.oidc-expiration-claim` to its top-level numeric ID token claim
in epoch seconds. This fixed boundary takes priority over optional refresh.
An issuer can end its session early without telling the browser.

For custom authentication or tenant-specific policy, implement
`io.github.mullet.admin.session.SessionExpirationProvider` on a CDI bean
with request scope. It replaces the default authentication calculation.
Return an empty optional for unknown expiry. Use `Kind.FIXED` for a deadline
that cannot move, `Kind.RENEWABLE` for sliding expiry, or `Kind.REFRESH`
for an optional token refresh. The servlet limit always applies independently.

## Browser responsibilities

PrimeFaces handles partial updates, dialogs and growl rendering. Java validates
and formats date and time patterns. The profile uses the browser's localized
clock with seconds for moving session deadlines. The idle warning counts down
locally and coordinates activity across tabs without polling for each tick.

The other scripts handle layout and appearance, browser preference storage,
localized browser validation and configurator labels, unsaved edits during
navigation and toast timing. These behaviors depend on browser events or
state that survives a page transition.
