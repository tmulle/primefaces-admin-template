package io.github.mullet.admin.examples;

import java.time.Instant;
import java.util.List;

import org.eclipse.microprofile.jwt.JsonWebToken;

import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.inject.Named;
import jakarta.servlet.http.HttpSession;
import lombok.Builder;
import lombok.Getter;
import lombok.Value;

/**
 * Presents the signed-in visitor's identity for a single request. The view receives
 * only the fields shown on the page, never the token, credentials or session ID.
 */
@Named
@RequestScoped
public class ProfileView {
    @Inject
    SecurityIdentity identity;

    @Inject
    HttpSession session;

    @Getter
    private List<String> roles;

    @Getter
    private Claims claims;

    @PostConstruct
    void initialize() {
        roles = identity.getRoles().stream().sorted().toList();
        if (identity.getPrincipal() instanceof JsonWebToken token) {
            claims = Claims.builder()
                    .issuer(token.getIssuer())
                    .subject(token.getSubject())
                    .username(token.getClaim("preferred_username"))
                    .email(token.getClaim("email"))
                    .emailVerified(token.getClaim("email_verified"))
                    .issuedAt(Instant.ofEpochSecond(token.getIssuedAtTime()))
                    .expiresAt(Instant.ofEpochSecond(token.getExpirationTime()))
                    .build();
        }
    }

    public String getPrincipalName() {
        return identity.getPrincipal().getName();
    }

    public Instant getCreatedAt() {
        return Instant.ofEpochMilli(session.getCreationTime());
    }

    public Instant getLastAccessedAt() {
        return Instant.ofEpochMilli(session.getLastAccessedTime());
    }

    /** The servlet timeout is independent of the identity provider's token lifetime. */
    public int getTimeoutSeconds() {
        return session.getMaxInactiveInterval();
    }

    @Value
    @Builder
    public static class Claims {
        String issuer;
        String subject;
        String username;
        String email;
        Boolean emailVerified;
        Instant issuedAt;
        Instant expiresAt;
    }
}
