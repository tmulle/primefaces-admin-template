package io.github.mullet.admin.examples;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

import io.github.mullet.admin.view.Notifications;
import jakarta.faces.view.ViewScoped;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.inject.Inject;
import jakarta.inject.Named;
import lombok.Getter;
import lombok.Setter;

/** Keeps unsaved form values and table ordering local to a single Faces view. */
@Named
@ViewScoped
public class RequestView implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Inject
    private RequestDesk desk;

    // DataTable sorts its list in place. Keep the order local to this view.
    private List<RequestDesk.Ticket> tickets;

    public List<RequestDesk.Ticket> getTickets() {
        if (tickets == null) {
            tickets = new ArrayList<>(desk.getTickets());
        }
        return tickets;
    }

    @Getter
    @Setter
    private List<RequestDesk.Ticket> filtered;
    @Getter
    @Setter
    @NotBlank
    @Size(max = 100, message = "{request.maxLength}")
    private String subject;
    @Getter
    @Setter
    @NotBlank
    @Size(max = 60, message = "{request.maxLength}")
    private String requester;
    @Getter
    @Setter
    private String priority = "Normal";
    @Getter
    @Setter
    @NotBlank
    @Size(max = 1000, message = "{request.maxLength}")
    private String details;

    private int editing;

    /** Copy the row into the form so cancelling an edit leaves the session snapshot intact. */
    public void edit(RequestDesk.Ticket ticket) {
        editing = ticket.getId();
        subject = ticket.getSubject();
        requester = ticket.getRequester();
        priority = ticket.getPriority();
        details = ticket.getDetails();
    }

    public String save() {
        return finish(desk.update(editing, subject, requester, priority, details), "saved", editing);
    }

    public String delete(RequestDesk.Ticket ticket) {
        return finish(desk.delete(ticket.getId()), "deleted", ticket.getId());
    }

    public String submit() {
        int id = desk.create(subject, requester, priority, details);
        return finish(true, "created", id);
    }

    // Redirect to reload the table even when another tab already removed the selected row.
    private String finish(boolean success, String key, int id) {
        var notice = Notifications.builder().keepOnRedirect();
        if (success) {
            notice.success().summary(key).detail("requestId", Integer.toString(id)).send();
        } else {
            notice.warn().summary("gone").send();
        }
        return "/examples/datatable?faces-redirect=true";
    }
}
