# PrimeFaces upgrade checklist

Use this checklist when changing PrimeFaces, the Quarkiverse extension or
the packaged CSS dependencies. Run commands from the checkout root.

## Before changing versions

- [ ] Record the branch, JDK, Quarkus platform, extension and resolved PrimeFaces
  versions. Compare them with the [release baseline](../primefaces-admin-archetype/RELEASE.md#compatibility).
- [ ] Read the upstream migration guide and release notes. Check component
  markup, widget APIs, theme tokens, resource packaging and dev mode behavior.
- [ ] Review all five module POMs and the reactor. Keep the branch-specific
  snapshot suffix. Check the generated application POM independently.

## Build and assets

- [ ] Run `./mvnw clean install`. The starter and demo run `StylesheetTest`
  against their runtime classpaths. Generated applications inherit the test.
  For a missing resource, inspect the resolved JAR under `META-INF/resources/_static/`.
  Match PrimeIcons in core's `template/appearance.xhtml` and PrimeFlex in both
  applications' `template/template.xhtml` and `template/error.xhtml` to those paths.
- [ ] Verify icons on cold loads, error pages, the avatar button and dashboard.
  Check the font request and glyph alignment separately.
- [ ] Compare Ocean with Aura and Quarkus with Lara for new or removed tokens.
  Check light, dark and system schemes, overlays, focus indicators and contrast.

## Optional configurator

- [ ] Review [theme-configurator.js](../primefaces-admin-core/src/main/resources/META-INF/resources/resources/admin/js/theme-configurator.js)
  against the shipped widget. Check preset and swatch selectors, scheme selection,
  load/save hooks and disposal before Faces replaces controls. Remove obsolete
  compatibility code when upstream behavior changes.
- [ ] In the demo, switch presets, change colors and density, cancel, reopen,
  then save and reload. Verify the highlighted preset and saved values.
- [ ] Verify a fixed-theme generated application without the adapter. Check
  the header toggle, language, date/time preview and navigation. Confirm
  the app also works with the [sidebar disabled](../primefaces-admin-starter/ARCHITECTURE.md#editing-preferences).

## Release verification

- [ ] Follow the [browser suite instructions](../primefaces-admin-archetype/RELEASE.md#run-the-release-checks)
  in a disposable checkout. Run `python3 primefaces-admin-archetype/scripts/verify.py`
  with Chrome and Docker available. Check guest, Form, Basic and Keycloak OIDC,
  packaged applications, translations, account isolation and session warnings.
- [ ] Manually check Safari and Firefox for first-paint flashes, responsive
  menus and keyboard focus. Repeat a hard refresh in both color schemes.
- [ ] If publishing both Quarkus lines, run the [coexistence check](../primefaces-admin-archetype/RELEASE.md#verify-both-installed-generations).
- [ ] Update the compatibility table, changelog, migration notes, generated
  README and screenshots affected by the changes. Record any outstanding checks.
