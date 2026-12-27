package io.github.mullet.admin.portal;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import javax.xml.xpath.XPathFactory;

import org.junit.jupiter.api.Test;
import org.xml.sax.InputSource;

/** Check the actual runtime JARs so a version change cannot silently break the layout. */
class StylesheetTest {
    private static final String RESOURCES = "/META-INF/resources/";
    private static final String PRIMEFLEX =
            "//*[@library='_static' and starts-with(@name, 'primeflex/')]/@name";
    private static final String PRIMEICONS =
            "substring-after(//*[@rel='stylesheet' and contains(@href, '/_static/primeicons/')]/@href, '/_static/')";

    @Test
    void templatesReferencePackagedStylesheets() throws Exception {
        checkStylesheet("appearance.xhtml", PRIMEICONS);
        checkStylesheet("template.xhtml", PRIMEFLEX);
        checkStylesheet("error.xhtml", PRIMEFLEX);
    }

    private void checkStylesheet(String template, String selector) throws Exception {
        try (var stream = getClass().getResourceAsStream(RESOURCES + "template/" + template)) {
            assertNotNull(stream, template);
            var xpath = XPathFactory.newDefaultInstance().newXPath();
            String path = xpath.evaluate(selector, new InputSource(stream));
            assertTrue(path.endsWith(".css"), () -> "Missing stylesheet in " + template + " for " + selector);
            String resource = RESOURCES + "_static/" + path;
            assertNotNull(getClass().getResource(resource),
                    () -> template + " references " + resource + ". Check the Maven dependency version.");
        }
    }
}
