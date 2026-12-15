package io.github.mullet.admin.view;

import static org.junit.jupiter.api.Assertions.*;

import jakarta.faces.application.FacesMessage;
import org.junit.jupiter.api.Test;

class NotificationsTest {
    @Test
    void usesOneBuilderForLocalizedAndLiteralText() {
        FacesMessage result = Notifications.builder().summary("home").detailText("Customer 42").build();
        assertNotNull(result.getSummary());
        assertEquals("Customer 42", result.getDetail());
        assertEquals(FacesMessage.SEVERITY_INFO, result.getSeverity());
    }

    @Test
    void successAndInfoAreDistinctForDuplicateDetection() {
        var first = Notifications.builder().success().summaryText("Done").build();
        var second = Notifications.builder().success().summaryText("Done").build();
        assertEquals(FacesMessage.SEVERITY_INFO, first.getSeverity());
        assertTrue(Notifications.sameMessage(first, second));
        assertFalse(Notifications.sameMessage(first, Notifications.builder().info().summaryText("Done").build()));
        assertFalse(Notifications.sameMessage(first, Notifications.builder().success().summaryText("Done").detailText("Other").build()));
    }

    @Test
    void lastLevelWinsUnlessValidationRequiresAnError() {
        var message = Notifications.builder().success().info().summaryText("Saved").build();
        assertEquals(FacesMessage.SEVERITY_INFO, message.getSeverity());
        assertFalse(message instanceof Notifications.SuccessMessage);
        assertThrows(IllegalStateException.class, () -> Notifications.builder()
                .validationError("form:email").warn().summaryText("Taken").build());
    }

    @Test
    void rejectsInvalidMessages() {
        assertThrows(IllegalStateException.class, () -> Notifications.builder().build());
        assertThrows(IllegalStateException.class, () -> Notifications.builder().summaryText(" ").build());
        assertThrows(IllegalArgumentException.class, () -> Notifications.builder().forComponent(""));
        assertThrows(IllegalStateException.class, () -> Notifications.builder()
                .validationError("form:email").summaryText("Taken").keepOnRedirect().build());
    }
}
