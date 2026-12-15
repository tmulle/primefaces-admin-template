package io.github.mullet.admin.view;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.ResourceBundle;

import jakarta.enterprise.context.RequestScoped;
import jakarta.faces.context.FacesContext;
import jakarta.inject.Inject;
import jakarta.inject.Named;

/** Isolate PrimeFaces-specific resources from the application's locale service. */
@Named
@RequestScoped
public class PrimeFacesLocale {
    @Inject
    I18n i18n;

    /** Find the most specific available script, falling back to the widget defaults if none exists. */
    public String getScript() {
        var handler = FacesContext.getCurrentInstance().getApplication().getResourceHandler();
        for (Locale candidate : ResourceBundle.Control.getControl(ResourceBundle.Control.FORMAT_DEFAULT)
                .getCandidateLocales("locale", i18n.getLocale())) {
            if (!candidate.getLanguage().isEmpty()) {
                String name = "locales/locale-" + candidate.toLanguageTag() + ".js";
                if (handler.createResource(name, "primefaces") != null) {
                    return name;
                }
            }
        }
        return null;
    }

    // PF 17 M2 renders literal configurator text. Only send actual translations.
    public Map<String, String> getConfiguratorLabels() {
        ResourceBundle original = I18n.bundle("messages", Locale.ROOT);
        ResourceBundle localized = I18n.bundle("messages", i18n.getLocale());
        Map<String, String> labels = new LinkedHashMap<>();
        for (String key : original.keySet()) {
            if (key.startsWith("tc.") && !original.getString(key).equals(localized.getString(key))) {
                labels.put(original.getString(key), localized.getString(key));
            }
        }
        return labels;
    }
}
