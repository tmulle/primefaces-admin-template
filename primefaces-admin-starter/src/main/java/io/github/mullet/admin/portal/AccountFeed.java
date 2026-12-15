package io.github.mullet.admin.portal;

import java.util.List;

import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Named;

/** Replace these empty lists with a per-user lookup when enabling account feeds. */
@Named
@RequestScoped
public class AccountFeed {
    public List<String> getMessages() {
        return List.of();
    }

    public List<String> getNotifications() {
        return List.of();
    }
}
