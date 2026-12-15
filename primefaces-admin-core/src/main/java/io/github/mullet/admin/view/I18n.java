package io.github.mullet.admin.view;

import java.io.Serial;
import java.io.Serializable;
import java.text.MessageFormat;
import java.time.Instant;
import java.util.Date;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.ResourceBundle;

import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.SessionScoped;
import jakarta.faces.context.FacesContext;
import jakarta.inject.Named;

/** Session locale for Faces, with explicit-locale helpers for callers outside a request. */
@Named
@SessionScoped
public class I18n implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private static final String MESSAGES = "messages";
    private static final ResourceBundle.Control PROPERTIES =
            ResourceBundle.Control.getNoFallbackControl(ResourceBundle.Control.FORMAT_PROPERTIES);

    private Locale selection;
    private Locale browserLocale;

    @PostConstruct
    void init() {
        browserLocale = requestLocale(FacesContext.getCurrentInstance());
    }

    /** Use the Faces default when configured, otherwise use the JVM formatting locale. */
    public static Locale defaultLocale(FacesContext context) {
        Locale configured = context == null ? null : context.getApplication().getDefaultLocale();
        return configured != null ? configured : Locale.getDefault(Locale.Category.FORMAT);
    }

    /** Return the default first and retain the configured order of the remaining choices. */
    public static List<Locale> supportedLocales(FacesContext context) {
        var locales = new LinkedHashSet<Locale>();
        locales.add(defaultLocale(context));
        if (context != null) {
            context.getApplication().getSupportedLocales().forEachRemaining(locales::add);
        }
        return List.copyOf(locales);
    }

    /** Match browser preferences against the languages available to this application. */
    public static Locale requestLocale(FacesContext context) {
        if (context == null) {
            return defaultLocale(null);
        }
        return negotiate(context.getExternalContext().getRequestLocales(), supportedLocales(context));
    }

    // Respect request order, allowing regional formatting for a supported language.
    // Avoid substituting a different explicitly configured writing system.
    static Locale negotiate(Iterator<Locale> requested, List<Locale> supported) {
        while (requested.hasNext()) {
            Locale candidate = requested.next().stripExtensions();
            if (supported.contains(candidate)) {
                return candidate;
            }
            for (Locale match : supported) {
                if (!match.getLanguage().equals(candidate.getLanguage())) {
                    continue;
                }
                if (!candidate.getScript().isEmpty() && !match.getScript().isEmpty()
                        && !candidate.getScript().equals(match.getScript())) {
                    continue;
                }
                if (candidate.getCountry().isEmpty() && candidate.getScript().isEmpty()) {
                    return match;
                }
                if (candidate.getScript().isEmpty() && !match.getScript().isEmpty()) {
                    return match;
                }
                return candidate;
            }
        }
        return supported.getFirst();
    }

    /** Read the current view first, including a locale set by another Faces component. */
    public static Locale currentLocale() {
        return resolveLocale(FacesContext.getCurrentInstance());
    }

    /** Prefer the view locale and negotiate with the browser before a view exists. */
    public static Locale resolveLocale(FacesContext context) {
        if (context != null && context.getViewRoot() != null) {
            Locale view = context.getViewRoot().getLocale();
            if (view != null) {
                return view;
            }
        }
        return requestLocale(context);
    }

    /** Honor the session selection across requests until the user resets it. */
    public Locale getLocale() {
        if (selection != null) {
            return selection;
        }
        return browserLocale != null ? browserLocale : currentLocale();
    }

    public Locale getBrowserLocale() {
        return browserLocale != null ? browserLocale : currentLocale();
    }

    public String getLanguageTag() {
        return getLocale().toLanguageTag();
    }

    /** Direct selections may also be used for locales outside the configured menu. */
    public void setLocale(Locale value) {
        Objects.requireNonNull(value, "locale");
        if (value.getLanguage().isEmpty()) {
            throw new IllegalArgumentException("A locale must specify a language");
        }
        selection = value;
        updateView(value);
    }

    /** Select a locale by its BCP 47 language tag. */
    public void setLanguageTag(String tag) {
        setLocale(new Locale.Builder().setLanguageTag(tag.replace('_', '-')).build());
    }

    /** Discard the session override and negotiate again against the current browser preferences. */
    public void resetLocale() {
        selection = null;
        browserLocale = requestLocale(FacesContext.getCurrentInstance());
        updateView(browserLocale);
    }

    private static void updateView(Locale value) {
        FacesContext context = FacesContext.getCurrentInstance();
        if (context != null && context.getViewRoot() != null) {
            context.getViewRoot().setLocale(value);
        }
    }

    public List<Locale> getSupportedLocales() {
        return supportedLocales(FacesContext.getCurrentInstance());
    }

    /** Build the language selector from configured locales. */
    public Map<String, String> getLanguages() {
        var choices = new LinkedHashSet<>(getSupportedLocales());
        if (browserLocale != null) {
            choices.add(browserLocale);
        }
        choices.add(getLocale());
        ResourceBundle labels = bundle(MESSAGES, getLocale());
        Map<String, String> result = new LinkedHashMap<>();
        for (Locale choice : choices) {
            String tag = choice.toLanguageTag();
            String key = "language." + tag;
            String label = labels.containsKey(key) ? labels.getString(key) : choice.getDisplayName(choice);
            if (result.containsKey(label)) {
                label += " (" + tag + ")";
            }
            result.put(label, tag);
        }
        return result;
    }

    /** Bridge an instant to Faces date converters without applying a time zone twice. */
    public Date asDate(Instant instant) {
        return Date.from(instant);
    }

    // Keep the fixed-arity signature for Jakarta EL through a CDI client proxy.
    public String format(String key, Object argument) {
        return text(getLocale(), key, argument);
    }

    public String formatMessage(String key, Object... arguments) {
        return text(getLocale(), key, arguments);
    }

    /** Select a properties bundle by its classpath base name, without a locale suffix or extension. */
    public static Bundle bundle(String baseName) {
        return new Bundle(baseName);
    }

    /**
     * A reusable bundle reference. Only the name is retained, so a static field can safely
     * serve requests from users with different locales. ResourceBundle manages the lookup cache.
     */
    public record Bundle(String baseName) implements Serializable {
        public Bundle {
            if (baseName == null || baseName.isBlank()) {
                throw new IllegalArgumentException("A bundle base name is required");
            }
        }

        /** Resolve the locale at the time the message is requested. */
        public String text(String key, Object... arguments) {
            return text(currentLocale(), key, arguments);
        }

        /** Use a specific locale for background tasks or a consistent operational log. */
        public String text(Locale locale, String key, Object... arguments) {
            return message(baseName, locale, key, arguments);
        }
    }

    /** Fall back to the base properties file without consulting the language of the server. */
    public static ResourceBundle bundle(String baseName, Locale locale) {
        // Application bundles live in the deployment class loader, which can change on a dev reload.
        ClassLoader loader = Thread.currentThread().getContextClassLoader();
        return ResourceBundle.getBundle(baseName, locale, loader == null ? I18n.class.getClassLoader() : loader, PROPERTIES);
    }

    public static String text(String key, Object... arguments) {
        return text(currentLocale(), key, arguments);
    }

    public static String text(Locale locale, String key, Object... arguments) {
        return message(MESSAGES, locale, key, arguments);
    }

    /** Format parameterized entries with the requested locale. Preserve literal punctuation in plain entries. */
    public static String message(String baseName, Locale locale, String key, Object... arguments) {
        String pattern = bundle(baseName, locale).getString(key);
        return arguments.length == 0 ? pattern : new MessageFormat(pattern, locale).format(arguments);
    }
}
