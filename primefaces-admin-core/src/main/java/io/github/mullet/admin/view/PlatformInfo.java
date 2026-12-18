package io.github.mullet.admin.view;

import java.io.IOException;
import java.util.Properties;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Named;

import io.quarkus.runtime.Quarkus;
import lombok.Getter;
import org.primefaces.PrimeFaces;

/** Exposes only the platform versions intended for the public About page. */
@Named
@Getter
@ApplicationScoped
public class PlatformInfo {
    private final String quarkusVersion = version(Quarkus.class, "/META-INF/maven/io.quarkus/quarkus-core/pom.properties");
    private final String primeFacesVersion = version(PrimeFaces.class, "/META-INF/maven/org.primefaces/primefaces/pom.properties");
    private final String coreVersion = version(PlatformInfo.class, "/META-INF/primefaces-admin-core.properties");
    private final int javaVersion = Runtime.version().feature();

    /** Some class loaders omit manifest attributes but retain the build metadata. */
    private static String version(Class<?> type, String path) {
        String version = type.getPackage().getImplementationVersion();
        if (version != null && !version.isBlank()) {
            return version;
        }
        try (var stream = type.getResourceAsStream(path)) {
            if (stream != null) {
                Properties metadata = new Properties();
                metadata.load(stream);
                return metadata.getProperty("version");
            }
        } catch (IOException ignored) {
            // Optional build metadata may be unavailable in an unpacked application.
        }
        return null;
    }
}
