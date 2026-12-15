package io.github.mullet.admin.view;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.IllformedLocaleException;
import java.util.List;
import java.util.Locale;
import java.util.MissingResourceException;
import org.junit.jupiter.api.Test;

class I18nTest {
    @Test
    void respectsBrowserPriorityAndRegions() {
        var supported = List.of(Locale.CANADA_FRENCH, Locale.JAPAN, Locale.GERMANY);
        assertEquals(Locale.JAPAN, I18n.negotiate(List.of(Locale.KOREA, Locale.JAPAN, Locale.GERMANY).iterator(), supported));
        assertEquals(Locale.CANADA_FRENCH, I18n.negotiate(List.of(Locale.KOREA).iterator(), supported));
        assertEquals(Locale.GERMANY, I18n.negotiate(List.of(Locale.GERMAN).iterator(), supported));
        Locale austria = Locale.forLanguageTag("de-AT");
        assertEquals(austria, I18n.negotiate(List.of(austria).iterator(), supported));
    }

    @Test
    void directSelectionsWorkWithoutFaces() {
        I18n service = new I18n();
        service.setLanguageTag("sr_Latn_RS");
        assertEquals("sr-Latn-RS", service.getLanguageTag());
        assertTrue(service.getLanguages().containsValue("sr-Latn-RS"));
        service.setLocale(Locale.JAPAN);
        assertEquals(Locale.JAPAN, service.getLocale());
        assertThrows(IllformedLocaleException.class, () -> service.setLanguageTag("bad tag"));
        assertThrows(IllegalArgumentException.class, () -> service.setLocale(Locale.ROOT));
        assertEquals(Locale.JAPAN, service.getLocale());
        service.resetLocale();
        assertEquals(Locale.getDefault(Locale.Category.FORMAT), service.getLocale());
    }

    @Test
    void messagesUseCallerLocaleAndBundleWithoutFaces() {
        assertEquals("Preis 1.234,50 EUR", I18n.message("phrases", Locale.GERMANY, "price", 1234.5, "EUR"));
        assertEquals("Home", I18n.text(Locale.JAPAN, "home"));
        assertEquals("Inicio", I18n.text(Locale.forLanguageTag("es-MX"), "home"));
        assertEquals("Introduce tu contraseña.", I18n.message("ValidationMessages", Locale.forLanguageTag("es"), "login.password"));
    }

    @Test
    void namedBundlesResolveEachCallIndependentlyWithoutFaces() {
        var phrases = I18n.bundle("phrases");
        assertEquals("Job's complete.", phrases.text("complete"));
        assertEquals("Preis 1.234,50 EUR", phrases.text(Locale.GERMANY, "price", 1234.5, "EUR"));
        assertEquals("Price 1,234.50 USD", phrases.text(Locale.US, "price", 1234.5, "USD"));
        assertEquals("Job's complete.", phrases.text(Locale.GERMANY, "complete"));
        assertEquals(I18n.message("phrases", I18n.currentLocale(), "price", 42, "USD"),
                phrases.text("price", 42, "USD"));
    }

    @Test
    void namedBundlesRejectBlankNamesAndReportMissingEntries() {
        assertThrows(IllegalArgumentException.class, () -> I18n.bundle(" "));
        assertThrows(MissingResourceException.class, () -> I18n.bundle("phrases").text("missing"));
        assertThrows(MissingResourceException.class, () -> I18n.bundle("absent").text("complete"));
    }
}
