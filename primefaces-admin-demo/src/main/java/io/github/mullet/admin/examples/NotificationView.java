package io.github.mullet.admin.examples;

import io.github.mullet.admin.view.Notifications;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Named;
import lombok.Getter;
import lombok.Setter;

/** Demonstrates global messages, field validation and flash retention in separate Faces actions. */
@Named
@RequestScoped
public class NotificationView {
    @Getter
    @Setter
    private String alias;

    public void success() {
        Notifications.builder().success().summary("noticeSaved").send();
    }

    public void info() {
        Notifications.builder().info().summary("noticeInfo").detail("noticeFiles", 3).send();
    }

    public void warn() {
        Notifications.builder().warn().summary("noticeWarn", 5).send();
    }

    public void error() {
        Notifications.builder().error().summary("noticeError").detail("noticeRetry").send();
    }

    public void fatal() {
        Notifications.builder().fatal().summary("noticeFatal").detail("noticeRetry").send();
    }

    /** Queue the same message twice to exercise the configured duplicate policy. */
    public void duplicate() {
        info();
        info();
    }

    public String redirect() {
        Notifications.builder().success().summary("noticeRedirected").keepOnRedirect().send();
        return "/examples/notifications?faces-redirect=true";
    }

    public void check() {
        if ("admin".equalsIgnoreCase(alias.strip())) {
            Notifications.builder().validationError("aliasForm:alias").summary("noticeReserved", alias).send();
            return;
        }
        Notifications.builder().success().summary("noticeAvailable", alias.strip()).send();
    }
}
