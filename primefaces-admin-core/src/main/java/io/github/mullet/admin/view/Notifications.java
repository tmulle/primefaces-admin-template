package io.github.mullet.admin.view;

import java.io.Serial;
import java.util.Objects;

import jakarta.enterprise.inject.spi.CDI;
import jakarta.faces.application.FacesMessage;
import jakarta.faces.context.FacesContext;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;

/**
 * Creates localized Faces messages. Start a new builder for each notification.
 * Use summary and detail for bundle keys, or summaryText and detailText for literal text.
 * Calling build creates a detached message. Only send changes the Faces request.
 */
@NoArgsConstructor(access = AccessLevel.PRIVATE)
public final class Notifications {
    @RequiredArgsConstructor
    private enum Level {
        INFO(FacesMessage.SEVERITY_INFO),
        SUCCESS(FacesMessage.SEVERITY_INFO),
        WARN(FacesMessage.SEVERITY_WARN),
        ERROR(FacesMessage.SEVERITY_ERROR),
        FATAL(FacesMessage.SEVERITY_FATAL);

        private final FacesMessage.Severity severity;
    }

    @lombok.Builder(builderClassName = "Builder")
    private static FacesMessage createMessage(String summaryText, String detailText, Level level,
                                              boolean validationError, boolean keepOnRedirect) {
        if (summaryText == null || summaryText.isBlank()) {
            throw new IllegalStateException("A notification summary is required");
        }
        if (validationError && (keepOnRedirect || level != Level.ERROR)) {
            throw new IllegalStateException("Validation errors must stay on the current form with error severity");
        }
        return level == Level.SUCCESS
                ? new SuccessMessage(summaryText, detailText)
                : new FacesMessage(level.severity, summaryText, detailText);
    }

    /** Lombok supplies literal text setters and build. These methods handle Faces delivery options. */
    public static final class Builder {
        private Level level = Level.INFO;
        private String clientId;
        private boolean allowDuplicates;

        private Builder() {
        }

        private Builder level(Level value) {
            level = value;
            return this;
        }

        public Builder info() {
            return level(Level.INFO);
        }

        public Builder success() {
            return level(Level.SUCCESS);
        }

        public Builder warn() {
            return level(Level.WARN);
        }

        public Builder error() {
            return level(Level.ERROR);
        }

        public Builder fatal() {
            return level(Level.FATAL);
        }

        public Builder summary(String key, Object... arguments) {
            return summaryText(I18n.text(key, arguments));
        }

        public Builder detail(String key, Object... arguments) {
            return detailText(I18n.text(key, arguments));
        }

        /** Route to a p:message or h:message using the full JSF client ID. */
        public Builder forComponent(String id) {
            if (id == null || id.isBlank()) {
                throw new IllegalArgumentException("A component client ID is required");
            }
            clientId = id;
            return this;
        }

        /** Mark the request invalid and return to the current form when sent. */
        public Builder validationError(String id) {
            forComponent(id);
            validationError = true;
            return error();
        }

        /** Faces flash retention applies to the entire message queue for this request. */
        public Builder keepOnRedirect() {
            keepOnRedirect = true;
            return this;
        }

        /** Bypass server-side duplicate suppression for this notification. */
        public Builder allowDuplicates() {
            allowDuplicates = true;
            return this;
        }

        /** Apply lifecycle changes even when a matching message is already queued. */
        public void send() {
            FacesContext context = Objects.requireNonNull(FacesContext.getCurrentInstance(), "A Faces request is required");
            FacesMessage message = build();
            if (validationError) {
                context.validationFailed();
                context.renderResponse();
            }
            if (keepOnRedirect) {
                context.getExternalContext().getFlash().setKeepMessages(true);
            }
            if (!allowDuplicates && CDI.current().select(ToastSettings.class).get().isPreventDuplicates()
                    && context.getMessageList(clientId).stream().anyMatch(existing -> sameMessage(existing, message))) {
                return;
            }
            context.addMessage(clientId, message);
        }
    }

    static boolean sameMessage(FacesMessage left, FacesMessage right) {
        return (left instanceof SuccessMessage) == (right instanceof SuccessMessage)
                && left.getSeverity().equals(right.getSeverity())
                && Objects.equals(left.getSummary(), right.getSummary())
                && Objects.equals(left.getDetail(), right.getDetail());
    }

    // Faces has four standard severities. Keep INFO semantics for every non-growl consumer.
    static final class SuccessMessage extends FacesMessage {
        @Serial
        private static final long serialVersionUID = 1L;

        SuccessMessage(String summary, String detail) {
            super(SEVERITY_INFO, summary, detail);
        }
    }
}
