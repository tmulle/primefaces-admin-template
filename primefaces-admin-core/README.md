# PrimeFaces Admin Core

This checkout targets Quarkus 4 with Admin version `17.0.0-M3-Q4-SNAPSHOT`.
See [using both Quarkus versions](../README.md#using-both-quarkus-versions)
for side-by-side installation and generation.

A library shared by the starter and demo. Applications supply their own
templates, messages, menus, authentication configuration and pages.
Core contains no demo accounts or authentication provider installation.

From the repository root, build and test all five modules together.

```sh
./primefaces-admin-starter/mvnw -f pom.xml clean verify
```

For independent development, install the library locally first.

```sh
./primefaces-admin-starter/mvnw -f primefaces-admin-core/pom.xml clean install
cd primefaces-admin-starter
./mvnw quarkus:dev
```

Repeat the install and restart the consuming application after editing core.
Applications created outside this checkout also resolve the core snapshot
through Maven. A new development machine or CI runner needs that artifact
installed locally or supplied by a repository.

The library contributes Faces registrations under META-INF, shared resources
under the admin library, and CDI services under io.github.mullet.admin.
See the [starter architecture](../primefaces-admin-starter/ARCHITECTURE.md)
and [demo security examples](../primefaces-admin-demo/SECURITY.md).

See the [application property reference](../primefaces-admin-starter/ARCHITECTURE.md#settings)
for settings read by the core, including defaults supplied through CDI.

The shared About page reads committed date and time preferences from the
session. The view-scoped editor owns the draft. The
[timestamp converter](../primefaces-admin-starter/ARCHITECTURE.md#displaying-timestamps)
formats page values and the editor uses the same Java formatting rules.
Applications provide the `dtLocale`, `dtIso` and `dtPattern` message keys
for the [regional summary](../primefaces-admin-starter/ARCHITECTURE.md#reading-the-regional-summary).

To generate a standalone application from the starter, follow the
[Maven archetype guide](../primefaces-admin-archetype/README.md).

## License

[MIT License](../LICENSE) · [Third-party notices](../THIRD-PARTY-NOTICES.md)

## PrimeIcons

PrimeFaces 17 M3 no longer bundles the PrimeIcons font. Core supplies
`org.mvnpm:primeicons` at runtime. The shared `/template/appearance.xhtml`
loads its CSS for normal and error pages. Keep the version in the stylesheet
path aligned with the core POM. The direct static URL lets the browser resolve
the relative font paths. After upgrading core, restart dev mode or rebuild
the packaged application to pick up the dependency.
