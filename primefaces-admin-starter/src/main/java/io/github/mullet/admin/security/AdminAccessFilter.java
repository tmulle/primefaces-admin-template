package io.github.mullet.admin.security;

import java.io.IOException;
import java.io.Serial;

import io.github.mullet.admin.portal.ApplicationSettings;
import io.quarkus.security.identity.SecurityIdentity;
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
@WebFilter({"/admin/*", "/errors/*", "/error.xhtml", "/error.jsf", "/profile.xhtml", "/profile.jsf"})
public class AdminAccessFilter extends HttpFilter {
    @Serial
    private static final long serialVersionUID = 1L;

    @Inject
    SecurityIdentity identity;

    @Inject
    ApplicationSettings settings;

    @Override
    protected void doFilter(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        // REQUEST only. Container error dispatches must still reach the themed pages.
        String path = request.getServletPath();
        boolean admin = path.startsWith("/admin/");
        if (path.startsWith("/error") && !settings.isErrorPreviews()) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        if (path.startsWith("/profile.") && !settings.isProfile()) {
            response.sendRedirect(request.getContextPath() + "/index.xhtml");
            return;
        }
        if (admin && !identity.hasRole("admin")) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN);
            return;
        }
        chain.doFilter(request, response);
    }
}
