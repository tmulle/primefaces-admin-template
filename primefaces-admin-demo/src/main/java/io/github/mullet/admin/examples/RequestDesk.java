package io.github.mullet.admin.examples;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

import io.github.mullet.admin.view.I18n;
import jakarta.enterprise.context.SessionScoped;
import jakarta.inject.Named;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.ToString;
import lombok.Value;

/** In-memory example data, private to one browser session. */
@Named
@SessionScoped
public class RequestDesk implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    /** A stable snapshot for one view. Localized getters must never participate in row identity. */
    @Value
    @Builder(toBuilder = true, access = AccessLevel.PACKAGE)
    @EqualsAndHashCode(onlyExplicitlyIncluded = true)
    @ToString(onlyExplicitlyIncluded = true)
    public static class Ticket implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;

        @EqualsAndHashCode.Include
        @ToString.Include
        int id;
        String subject;
        String requester;
        String priority;
        String details;
        int stage;
        Integer sampleIndex;

        // Only untouched fixture text is translated. Saved input belongs to the user.
        public String getSubject() {
            return sampleIndex == null ? subject : I18n.text("sampleSubject" + sampleIndex);
        }

        public String getDetails() {
            return sampleIndex == null ? details : I18n.text("sampleDetails");
        }

        public String getStatus() {
            return STAGES.get(stage);
        }

        public String getStatusLabel() {
            return I18n.text("stage" + stage);
        }

        public String getPriorityLabel() {
            return I18n.text("priority" + priority);
        }

        public String getSeverity() {
            return switch (stage) {
                case 0 -> "info";
                case 1 -> "warn";
                default -> "success";
            };
        }
    }

    private static final List<String> STAGES = List.of("New", "In progress", "Resolved");
    private static final List<String> PRIORITIES = List.of("Low", "Normal", "High");

    private int nextId = 1001;
    private final List<Ticket> tickets = new ArrayList<>();

    public RequestDesk() {
        String[] people = {"Amira Reed", "Sam Chen", "Maya Torres", "James Bell", "Theo Martin", "Ada Rivera"};
        for (int i = 0; i < 18; i++) {
            tickets.add(0, Ticket.builder()
                    .id(nextId++)
                    .requester(people[i % people.length])
                    .priority(PRIORITIES.get((i / 2) % PRIORITIES.size()))
                    .stage(i % STAGES.size())
                    .sampleIndex(i)
                    .build());
        }
    }

    public List<String> getPriorities() {
        return PRIORITIES;
    }

    public List<String> getStages() {
        return STAGES;
    }

    public synchronized List<Ticket> getTickets() {
        return List.copyOf(tickets);
    }

    public synchronized List<Ticket> inStage(String stage) {
        return tickets.stream().filter(t -> t.getStatus().equals(stage)).toList();
    }

    /** Bound the dashboard preview without limiting the full request board. */
    public synchronized List<Ticket> getActivePreview() {
        return tickets.stream().filter(ticket -> "In progress".equals(ticket.getStatus())).limit(6).toList();
    }

    /** Apply a move to the latest stored version, even when another tab has edited the ticket. */
    public synchronized void move(Ticket ticket, int direction) {
        int index = indexOf(ticket.id);
        if (index < 0) {
            return;
        }
        Ticket current = tickets.get(index);
        int next = current.stage + direction;
        if (next >= 0 && next < STAGES.size()) {
            tickets.set(index, current.toBuilder().stage(next).build());
        }
    }

    public synchronized boolean delete(int id) {
        return tickets.removeIf(ticket -> ticket.id == id);
    }

    /** Preserve the workflow stage and replace fixture translations with the user's submitted text. */
    public synchronized boolean update(int id, String subject, String requester, String priority, String details) {
        int index = indexOf(id);
        if (index < 0) {
            return false;
        }
        tickets.set(index, submitted(id, subject, requester, priority, details)
                .stage(tickets.get(index).stage).build());
        return true;
    }

    public synchronized int create(String subject, String requester, String priority, String details) {
        Ticket ticket = submitted(nextId++, subject, requester, priority, details).build();
        tickets.add(0, ticket);
        return ticket.id;
    }

    private static Ticket.TicketBuilder submitted(int id, String subject, String requester, String priority, String details) {
        return Ticket.builder().id(id).subject(subject.strip()).requester(requester.strip())
                .priority(priority).details(details);
    }

    // Callers hold the session desk lock through lookup and replacement.
    private int indexOf(int id) {
        for (int i = 0; i < tickets.size(); i++) {
            if (tickets.get(i).id == id) {
                return i;
            }
        }
        return -1;
    }
}
