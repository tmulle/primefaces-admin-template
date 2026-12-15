package io.github.mullet.admin.view;

import java.io.Serial;

import jakarta.enterprise.context.SessionScoped;
import jakarta.inject.Named;

/** Session formatting service. Each editor owns a separate DateTimeSettings draft. */
@Named
@SessionScoped
public class DateTimePreferences extends DateTimeSettings {
    @Serial
    private static final long serialVersionUID = 1L;
}
