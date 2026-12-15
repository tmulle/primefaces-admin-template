package io.github.mullet.admin.portal;

import io.github.mullet.admin.view.CurrentUser;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Named;

/** Customize the account menu here without changing the shared authentication lifecycle. */
@Named("currentUser")
@RequestScoped
public class PortalUser extends CurrentUser {
}
