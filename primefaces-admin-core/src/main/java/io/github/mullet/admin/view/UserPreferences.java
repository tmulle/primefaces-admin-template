package io.github.mullet.admin.view;

import java.io.Serial;
import java.io.Serializable;

import lombok.Builder;
import lombok.Value;

/**
 * A committed snapshot. Store implementations own the account key and schema.
 * The clock encoding is shared with DateTimeSettings. Theme data is PrimeFaces token JSON.
 */
@Value
@Builder(toBuilder = true)
public class UserPreferences implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    String languageTag;
    String dateTime;
    String menuMode;
    String preset;
    String theme;
}
