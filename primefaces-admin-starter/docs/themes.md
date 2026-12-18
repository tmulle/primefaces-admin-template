# Theme installation

The default generation command selects Aura. The active startup theme is the
value of `primefaces.THEME` in `src/main/resources/META-INF/web.xml`.
Choose a built-in theme with a generation argument such as `-Dtheme=glass`.
The starter ignores the global `primefaces.theme` cookie. When the theme
editor is enabled, a saved application preference takes priority.

## Install your own theme

Start from a complete [PrimeFaces 17 theme](https://primefaces.github.io/primefaces/17_0_0/#/core/theming?id=custom-theme)
from the matching PrimeFaces release. For example, copy
`META-INF/resources/primefaces-aura/theme.css` from the PrimeFaces JAR.
Preserve its license, cascade layers, scoped tokens and density rules.
Edit the palette, light and dark values, and component tokens in your copy.
The configurator exports individual settings. Merge those into the full file.

For a new project, add `-Dtheme=harbor -DthemeFile=/absolute/path/to/theme.css`
to the Maven archetype generation command. Use a self-contained file and a
unique lowercase name. The generator performs the following steps for you.

1. Place the complete file at
   `src/main/resources/META-INF/resources/primefaces-harbor/theme.css`.
2. Set the value of `primefaces.THEME` in `src/main/resources/META-INF/web.xml`
   to `harbor`.
3. Append `,harbor` to `app.theme.presets` in `src/main/resources/application.properties`.

For an existing application, perform those steps manually and rebuild.
The shell's separate `resources/admin/application.css` is reserved for app-specific
styling. Leave it untouched when installing a theme.

## Verify the result

The default color scheme follows the system. In Preferences, choose Light or
Dark and save to keep that choice. The header toggle saves the scheme immediately for the current
visitor, even when other edits are pending. See the
[preference switches](../ARCHITECTURE.md#preference-controls-and-themes). Set `app.features.appearance-preferences=false` to hide the simple picker.

To offer the full theme configurator instead, set `app.features.theme-preferences=true`. The header and
menu follow the active theme. Save keeps the selection and Cancel
restores the previous appearance. Test the dashboard and a missing URL in
both color schemes. Check that the browser loads `theme.css` with the
resource library `ln=primefaces-harbor`.

The shell reads `--p-document-background` for a full background and
`--app-body-bg` for its solid fallback. The core's `resources/admin/tokens.css`
defines the header, menu and footer defaults. A theme can supply these
`--app-*` tokens in its token layer alongside the PrimeFaces tokens.

## Brand the portal

The web root is `src/main/resources/META-INF/resources`. In
`src/main/resources/application.properties`, set `app.name` for the display
name and `app.logo` for a PrimeIcons class such as `pi-building`.
Replace `favicon.svg` in the web root or set `app.favicon` to another path
relative to that root, such as `images/favicon.png`.

For your own assets, create a Faces resource library named `brand` alongside
`admin`. Create only the folders you use. For example, a portal with a logo
and a script could have the following files under the web root.

```text
resources/
  admin/application.css
  brand/images/logo.svg
  brand/js/portal.js
```

In `template/topbar.xhtml`, replace the icon inside the home link with
the following image. Keep the application name beside it as the link text.
The empty alt text avoids repeating that name to screen readers.

```xhtml
<h:graphicImage library="brand" name="images/logo.svg" styleClass="portal-logo" alt=""/>
```

The starter's welcome card in `index.xhtml` also uses the icon. Replace it
there if you want the same image. Size the logo in `resources/admin/application.css`.

```css
.portal-logo {
    height: 2rem;
    width: auto;
}
```

For a site-wide script, add this inside `h:body` in `template/template.xhtml`.
For page-specific behavior, add it only to the page that uses it.

```xhtml
<h:outputScript library="brand" name="js/portal.js" target="body"/>
```

Error pages use `template/error.xhtml`. They share `application.css` and the
favicon. Add the image there separately if desired. Keep scripts that require
the main menu out of the error template.

When upgrading an existing portal, rename only `resources/admin/theme.css`
to `resources/admin/application.css` and update the `admin` stylesheet
reference in both templates. Leave `primefaces-<name>/theme.css` unchanged.
Run `./mvnw clean verify` to clear stale resources.
