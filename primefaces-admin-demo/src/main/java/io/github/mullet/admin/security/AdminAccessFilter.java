package io.github.mullet.admin.security;

import java.io.IOException;
import java.io.Serial;

import io.github.mullet.admin.portal.ApplicationSettings;
import io.github.mullet.admin.portal.PortalUser;
import jakarta.inject.Inject;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Quarkus authenticates /admin/* before dispatch. Check the role inside the
 * servlet layer so that web.xml can render the Faces error page on denial.
 */
@WebFilter({"/admin/*", "/examples/*", "/errors/*", "/error.xhtml", "/error.jsf", "/profile.xhtml", "/profile.jsf"})
public class AdminAccessFilter extends HttpFilter {
    @Serial
    private static final long serialVersionUID = 1L;

    @Inject
    PortalUser user;

    @Inject
    ApplicationSettings settings;

    @Override
    protected void doFilter(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        // REQUEST only. Container error dispatches must still reach the themed pages.
        String path = request.getServletPath();
        boolean admin = path.startsWith("/admin/");
        boolean example = path.startsWith("/examples/") || path.equals("/admin/index.xhtml")
                || path.equals("/admin/index.jsf");
        if ((example && !settings.isExamples())
                || (path.startsWith("/error") && !settings.isErrorPreviews())) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        if (path.startsWith("/profile.") && !settings.isProfile()) {
            response.sendRedirect(request.getContextPath() + "/index.xhtml");
            return;
        }
        // The two demo roles are independent. An administrator does not implicitly inherit user access.
        boolean allowed = switch (path) {
            case "/examples/restricted.xhtml", "/examples/restricted.jsf" -> user.hasRole("user");
            case "/examples/either-role.xhtml", "/examples/either-role.jsf" -> user.isEitherRole();
            case "/examples/both-roles.xhtml", "/examples/both-roles.jsf" -> user.isBothRoles();
            default -> !admin || user.isAdmin();
        };
        if (!allowed) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN);
            return;
        }
        chain.doFilter(request, response);
    }
}
