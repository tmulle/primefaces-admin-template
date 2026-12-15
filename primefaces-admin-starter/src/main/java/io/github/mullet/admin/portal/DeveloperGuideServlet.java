package io.github.mullet.admin.portal;

import java.io.IOException;
import java.io.Serial;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Set;

import org.commonmark.Extension;
import org.commonmark.ext.gfm.tables.TablesExtension;
import org.commonmark.ext.heading.anchor.HeadingAnchorExtension;
import org.commonmark.parser.Parser;
import org.commonmark.renderer.html.HtmlRenderer;

import io.quarkus.runtime.LaunchMode;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/** Keep relative links intact by mirroring the project's guide paths under /guides/. */
@WebServlet("/guides/*")
public class DeveloperGuideServlet extends HttpServlet {
    @Serial
    private static final long serialVersionUID = 1L;

    private static final Set<String> GUIDES = Set.of(
            "/docs/cookbook.md", "/docs/themes.md", "/SECURITY.md", "/ARCHITECTURE.md");
    private static final List<Extension> EXTENSIONS = List.of(TablesExtension.create(), HeadingAnchorExtension.create());
    private static final Parser PARSER = Parser.builder().extensions(EXTENSIONS).build();
    private static final HtmlRenderer HTML = HtmlRenderer.builder().extensions(EXTENSIONS)
            .escapeHtml(true).sanitizeUrls(true).build();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();
        if (LaunchMode.current() != LaunchMode.DEVELOPMENT || path == null || !GUIDES.contains(path)) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }

        // Read only the four project guides. Refreshing the page picks up local edits.
        Path file = Path.of(path.substring(1));
        if (!Files.isRegularFile(file)) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        String content = HTML.render(PARSER.parse(Files.readString(file)));
        response.setContentType("text/html;charset=UTF-8");
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().printf("""
                <!doctype html>
                <html lang="en"><head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>%s</title>
                <style>
                  :root { color-scheme: light dark; font: 1rem/1.65 system-ui, sans-serif; }
                  body { max-width: 52rem; margin: auto; padding: 1rem 1.25rem 4rem; overflow-wrap: anywhere; }
                  h1, h2, h3 { line-height: 1.25; margin-top: 1.75em; scroll-margin-top: 1rem; }
                  a { text-underline-offset: .2em; }
                  pre, code { background: color-mix(in srgb, CanvasText 7%%, Canvas); border-radius: .3rem; }
                  code { padding: .1em .3em; }
                  pre { padding: 1rem; overflow: auto; }
                  pre code { background: none; padding: 0; }
                  table { display: block; overflow: auto; border-collapse: collapse; }
                  th, td { padding: .5em; text-align: left; border: 1px solid GrayText; }
                </style></head>
                <body><main>%s</main></body></html>
                """, file.getFileName(), content);
    }
}
