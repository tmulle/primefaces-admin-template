package io.github.mullet.admin.view;

import java.io.IOException;
import java.io.Serial;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.FilterChain;
import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.jbosslog.JBossLog;

/** Dispatch uncommitted servlet failures through the configured 500 page. */
@JBossLog
public class ServerErrorFilter extends HttpFilter {
    @Serial
    private static final long serialVersionUID = 1L;

    @Override
    protected void doFilter(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (request.getDispatcherType() == DispatcherType.ERROR) {
            // Quarkus can route a 500 to its own error servlet instead of the web.xml view.
            if (Integer.valueOf(HttpServletResponse.SC_INTERNAL_SERVER_ERROR).equals(request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE))
                    && !"/errors/500.xhtml".equals(request.getServletPath())
                    && !"/session-expired.xhtml".equals(request.getServletPath()) && !response.isCommitted()) {
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                request.getRequestDispatcher("/errors/500.xhtml").forward(request, response);
            } else {
                chain.doFilter(request, response);
            }
            return;
        }
        try {
            chain.doFilter(request, response);
        } catch (ServletException | RuntimeException failure) {
            if (response.isCommitted()) {
                throw failure;
            }
            log.error("Failed to process servlet request", failure);
            response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
        }
    }
}
