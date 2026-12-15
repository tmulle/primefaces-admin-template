package io.github.mullet.admin.view;

import jakarta.faces.application.FacesMessage;
import org.primefaces.component.growl.GrowlRenderer;

/** Use the native PrimeFaces success icon and theme tokens for builder successes. */
public class ToastRenderer extends GrowlRenderer {
    @Override
    protected String getSeverityName(FacesMessage message) {
        return message instanceof Notifications.SuccessMessage ? "success" : super.getSeverityName(message);
    }
}
