package io.github.mullet.admin.examples;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class RequestDeskTest {
    private final RequestDesk desk = new RequestDesk();

    @Test
    void editsPreserveStageAndStayInOneSession() {
        desk.create("First", "Pat", "High", "Details");
        var ticket = desk.getTickets().getFirst();
        desk.move(ticket, 1);
        assertTrue(desk.update(ticket.getId(), "Second", "Pat", "Low", "Updated"));
        var updated = desk.getTickets().getFirst();
        assertEquals("Second", updated.getSubject());
        assertEquals("In progress", updated.getStatus());
        assertFalse(new RequestDesk().getTickets().stream().anyMatch(t -> t.getId() == ticket.getId()));
    }

    @Test
    void movingFromAnotherViewPreservesEditsAndEarlierSnapshots() {
        int id = desk.create("First", "Pat", "High", "Details");
        var original = desk.getTickets().getFirst();
        desk.move(original, 1);
        assertEquals("New", original.getStatus());
        assertTrue(desk.update(id, "Edited", "Pat", "Normal", "Updated"));
        desk.move(original, 1);
        var current = desk.getTickets().getFirst();
        assertEquals("Edited", current.getSubject());
        assertEquals("Resolved", current.getStatus());
        assertTrue(desk.delete(id));
        desk.move(original, -1);
        assertFalse(desk.getTickets().contains(original));
    }

    @Test
    void deletedIdsAreNeverReused() {
        int id = desk.getTickets().getFirst().getId();
        assertTrue(desk.delete(id));
        desk.create("New", "Pat", "Normal", "Details");
        assertNotEquals(id, desk.getTickets().getFirst().getId());
        assertFalse(desk.delete(id));
        assertFalse(desk.update(id, "Stale", "Pat", "Low", "Lost"));
    }
}
