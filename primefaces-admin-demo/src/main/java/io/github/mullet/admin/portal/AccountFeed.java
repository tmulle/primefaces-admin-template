package io.github.mullet.admin.portal;

import io.github.mullet.admin.view.I18n;

import java.util.List;

import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.inject.Named;

/** Supply per-user data here. The sample data is only enabled with examples. */
@Named
@RequestScoped
public class AccountFeed {
    @Inject
    ApplicationSettings settings;

    public List<String> getMessages() {
        return settings.isExamples()
                ? List.of(I18n.text("reviewAccess"), I18n.text("equipmentList"), I18n.text("addressCheck"), I18n.text("supportShift"))
                : List.of();
    }

    public List<String> getNotifications() {
        return settings.isExamples() ? List.of(I18n.text("needsApproval"), I18n.text("scheduleChange")) : List.of();
    }
}
