package io.github.mullet.admin.portal;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.ResourceBundle;

import org.junit.jupiter.api.Test;

class BundleTest {
    @Test
    void spanishCoversEveryKeyWithoutFallback() throws Exception {
        compareBundles("messages");
        compareBundles("ValidationMessages");
    }

    private void compareBundles(String name) throws Exception {
        try (var english = getClass().getResourceAsStream("/" + name + ".properties");
             var spanish = getClass().getResourceAsStream("/" + name + "_es.properties")) {
            ResourceBundle base = new java.util.PropertyResourceBundle(english);
            ResourceBundle translations = new java.util.PropertyResourceBundle(spanish);
            assertEquals(base.keySet(), translations.keySet());
        }
    }
}
