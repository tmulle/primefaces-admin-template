package io.github.mullet.admin.view;

import java.io.Serial;
import java.io.Serializable;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.ResourceBundle;

import jakarta.annotation.PostConstruct;
import jakarta.faces.context.FacesContext;
import jakarta.faces.view.ViewScoped;
import jakarta.inject.Inject;
import jakarta.inject.Named;
import lombok.Getter;
import lombok.Setter;
import lombok.extern.jbosslog.JBossLog;

/** A single draft shared by the editors on this Faces view. Only Save publishes it. */
@Named
@ViewScoped
@JBossLog
public class PreferencesView implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Inject
    AdminPreferences preferences;
    @Inject
    DateTimePreferences clock;
    @Inject
    I18n i18n;

    @Getter
    @Setter
    private String languageTag;
    @Getter
    @Setter
    private String menuMode;
    @Getter
    private DateTimeSettings time;

    @PostConstruct
    void initialize() {
        cancel();
    }

    public void cancel() {
        UserPreferences saved = preferences.getSaved();
        languageTag = i18n.getLanguageTag();
        menuMode = saved.getMenuMode();
        time = new DateTimeSettings();
        time.restore(clock.getBrowserZone(), clock.getSettings());
    }

    public Locale getDisplayLocale() {
        return Locale.forLanguageTag(languageTag);
    }

    /** Keep the page readable while a custom pattern is only partially typed. */
    public DateTimeSettings getDisplayTime() {
        return time.hasValidPatterns() ? time : clock;
    }

    public String getTimePreview() {
        if (!time.hasValidPatterns()) {
            return getLabels().getString("dtInvalidPattern");
        }
        return time.formatTimestamp(Instant.now(), "both", null, null, null, null, null, null, getDisplayLocale());
    }

    public Instant instant(Object value, String sourceZone) {
        return TimestampConverter.toInstant(value, sourceZone);
    }

    public ResourceBundle getLabels() {
        return I18n.bundle("messages", getDisplayLocale());
    }

    public void synchronize() {
        Map<String, String> request = parameters();
        var local = UserPreferences.builder()
                .languageTag(request.get("languageTag")).dateTime(request.get("dateTime"))
                .menuMode(request.get("menuMode"))
                .preset(request.get("preset"))
                .theme(request.get("theme")).build();
        preferences.restore(request.get("browserZone"), local);
        cancel();
    }

    public void save() {
        var request = parameters();
        time.setDatePattern(request.getOrDefault("datePattern", time.getDatePattern()));
        time.setTimePattern(request.getOrDefault("timePattern", time.getTimePattern()));
        if (!time.hasValidPatterns()) {
            FacesContext.getCurrentInstance().validationFailed();
            Notifications.builder().error().summary("dtInvalidPattern").send();
            return;
        }
        var next = preferences.getSaved().toBuilder()
                .languageTag(languageTag).dateTime(time.getSettings())
                .menuMode(menuMode)
                .preset(request.getOrDefault("preset", preferences.getSaved().getPreset()))
                .theme(request.getOrDefault("theme", preferences.getSaved().getTheme())).build();
        persist(() -> {
            preferences.commit(next);
            cancel();
        });
    }

    public void switchScheme() {
        persist(() -> preferences.switchScheme(parameters().get("scheme")));
    }

    private void persist(Runnable action) {
        try {
            action.run();
        } catch (RuntimeException failure) {
            log.error("Could not save user preferences", failure);
            FacesContext.getCurrentInstance().validationFailed();
            Notifications.builder().error().summary("preferencesFailed").send();
        }
    }

    private Map<String, String> parameters() {
        return FacesContext.getCurrentInstance().getExternalContext().getRequestParameterMap();
    }
}
