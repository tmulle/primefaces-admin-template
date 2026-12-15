package io.github.mullet.admin.view;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Named;
import lombok.Getter;
import org.eclipse.microprofile.config.inject.ConfigProperty;

/** Shares toast configuration between the growl component and server-side duplicate detection. */
@Named
@Getter
@ApplicationScoped
public class ToastSettings {
    @ConfigProperty(name = "app.toasts.enabled")
    boolean enabled;

    @ConfigProperty(name = "app.toasts.position")
    String position;

    @ConfigProperty(name = "app.toasts.show-detail")
    boolean showDetail;

    @ConfigProperty(name = "app.toasts.prevent-duplicates")
    boolean preventDuplicates;

    @ConfigProperty(name = "app.toasts.success-life")
    int successLife;

    @ConfigProperty(name = "app.toasts.info-life")
    int infoLife;

    @ConfigProperty(name = "app.toasts.warn-life")
    int warnLife;

    @ConfigProperty(name = "app.toasts.error-life")
    int errorLife;

    @ConfigProperty(name = "app.toasts.fatal-life")
    int fatalLife;
}
