# Starter structure

The shared JAR owns the toast renderer, composite components,
layout CSS and tokens, browser behavior, localization, notifications, session
clock and preference services. The application owns the templates, pages,
navigation, translated bundles, security rules and theme overrides.
Customize `portal/PortalUser.java` for account presentation. The base
`CurrentUser` in core handles authentication and logout.
Date and time edits preview immediately in the current view. Save commits
them and Cancel restores the previous values.


The web root is `src/main/resources/META-INF/resources`. The main template
includes navigation, account menu, preferences and global feedback.
`template/error.xhtml` has fewer dependencies and shares the styles and
message bundles. Both load the application-owned `resources/admin/application.css`
last. See [themes](docs/themes.md) and the [cookbook](docs/cookbook.md).

## Navigation

Edit `template/menu.xhtml` in the application. Use `h:link` with a Faces outcome for
each page. A top-level group uses `details`, with a `summary` for its name and a
`div` with class `flyout` around its links. Give groups unique IDs so inline
navigation can restore expanded sections in the current tab. Use a `ui:fragment`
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

Edit `src/main/resources/application.properties`. ApplicationSettings is
available as `app`. AdminPreferences holds committed preferences.
See [Editing preferences](#editing-preferences) for storage and custom pages.

| Property | Default | Purpose |
| --- | --- | --- |
| app.name | PrimeFaces Admin | Application name |
| app.version | Quarkus version of the app | Footer |
| app.logo | pi-th-large | PrimeIcons class |
| app.favicon | favicon.svg | Path relative to the web root |
| app.layout.menu-mode | horizontal | horizontal, static, overlay or popup |
| app.layout.configurator-enabled | true | Preferences panel and links |
| app.features.error-previews | dev only | Direct error page previews |
| app.features.profile | true | Authenticated profile |
| app.features.messages | false | Optional account messages |
| app.features.notifications | false | Optional account notifications |

AccountFeed returns empty lists until you implement a per-user lookup.
Quarkus authenticates protected URLs before AdminAccessFilter checks admin
roles. ServerErrorFilter handles uncommitted failures. Session warnings use
the timeout in web.xml. The identity provider controls its own session.

## Reuse

The application uses ordinary Facelets and CDI. Optional composites in
`resources/admin` provide a page header, form actions, empty state and
timestamp. The application builds without any other project in the repository.

## Editing preferences

The starter can use a fixed theme and a standalone settings page. The sidebar
uses the same fields and actions. Each switch controls the corresponding
sidebar section.

| Property | Default | Section |
| --- | --- | --- |
| app.features.language-preferences | true | Language |
| app.features.date-time-preferences | true | Date and time |
| app.features.navigation-preferences | true | Menu layout |
| app.theme.presets | aura,lara,nora,material,metal,glass | Available theme libraries |
| app.features.appearance-preferences | true | System, Light and Dark when the full configurator is off |
| app.features.theme-preferences | false | PrimeFaces configurator and registered themes |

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

`UserPreferences` is immutable and independent of `CurrentUser`. The session
holds the committed values. By default local storage restores the last saved
snapshot for the application on this browser, including across sign-outs.
If storage is blocked, the session still works. The clock uses the same
validated representation as `DateTimeSettings.getSettings()`. The preset and
PrimeFaces theme token JSON are separate fields.

To use file storage, JPA or a service, implement `UserPreferencesStore` in
one CDI bean. Implement `load(String principal)` with an Optional result and
`save(String principal, UserPreferences value)` with an atomic write. The
portal derives the key from Quarkus SecurityIdentity. Include tenant context
in the implementation if names can repeat. An authenticated account with
a store starts from the store or application defaults. Guests retain browser
storage. Throw on write failure to keep the previous snapshot active.
No database or security provider is needed for the browser path.

The PF 17 M2 adapter in `resources/admin/js/preferences.js` stages the
configurator's native save operations and switches preset stylesheets in
place. Recheck the configurator events and preset resource URLs when upgrading
PrimeFaces. Run `node scripts/preferences.cjs` and `node scripts/date-time.cjs`
against a development server to check editing, storage and cancellation.

## Displaying timestamps

```xml
<a:timestamp value="#{order.createdAt}"/>
<a:timestamp value="#{audit.recordedAt}" timeZone="UTC" showSeconds="true" showTimeZone="true"/>
<a:timestamp value="#{event.startsAt}" type="date" dateStyle="long" showTimeZone="false"/>
```

Use an Instant for timestamps. The initial server render uses UTC until
the browser reports its zone. A custom IANA zone accounts for daylight
saving at the instant being displayed. Date style accepts default, short,
medium, long or full. The default uses the locale's medium date and short
time. Type accepts date, time or both. Explicit component attributes take
precedence over the session. Calendar-only values such as birthdays should
remain LocalDate values and use a date converter without time zone shifts.

Inject `DateTimePreferences` into a CDI bean to call `format(instant)` or
`getZoneId()`. For a Faces converter that takes java.util.TimeZone, use
`timeZone="#{dateTimePreferences.timeZone}"`. Plain converters only apply
their specified options when rendered. Use the timestamp component for
immediate updates. Java and browser locale data can differ in punctuation.

Run `node scripts/date-time.cjs` against the development server to exercise
the editor, persistence and reset with Playwright.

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
