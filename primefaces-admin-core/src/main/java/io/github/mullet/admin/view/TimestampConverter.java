package io.github.mullet.admin.view;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Calendar;
import java.util.Date;

import jakarta.faces.component.UIComponent;
import jakarta.faces.context.FacesContext;
import jakarta.faces.convert.Converter;
import jakarta.faces.convert.ConverterException;
import jakarta.faces.convert.FacesConverter;

/**
 * Output converter for values that identify a moment. A source zone resolves
 * local input only. The visitor's display zone is applied after conversion.
 */
@FacesConverter("admin.timestamp")
public class TimestampConverter implements Converter<Object> {
    /** Never guess the JVM zone or silently shift a local time across a DST transition. */
    public static Instant toInstant(Object value, String sourceZone) {
        return switch (value) {
            case null -> null;
            case Instant instant -> instant;
            case ZonedDateTime zoned -> zoned.toInstant();
            case OffsetDateTime offset -> offset.toInstant();
            case Calendar calendar -> calendar.toInstant();
            case java.sql.Date date -> throw new IllegalArgumentException("Use a date converter for java.sql.Date");
            case java.sql.Time time -> throw new IllegalArgumentException("Use a time converter for java.sql.Time");
            case Date date -> date.toInstant();
            case LocalDateTime local -> {
                if (sourceZone == null || sourceZone.isBlank()) {
                    throw new IllegalArgumentException("LocalDateTime requires sourceZone");
                }
                var offsets = ZoneId.of(sourceZone).getRules().getValidOffsets(local);
                if (offsets.size() != 1) {
                    throw new IllegalArgumentException("Ambiguous or nonexistent local time. Supply an OffsetDateTime or Instant.");
                }
                yield local.toInstant(offsets.getFirst());
            }
            default -> throw new IllegalArgumentException("Expected a timestamp, received " + value.getClass().getName());
        };
    }

    @Override
    public String getAsString(FacesContext context, UIComponent component, Object value) {
        if (value == null) {
            return "";
        }
        var preferences = context.getApplication().evaluateExpressionGet(context, "#{preferencesView}", PreferencesView.class);
        var attributes = component.getAttributes();
        Instant instant = toInstant(value, (String) attributes.get("sourceZone"));
        return preferences.getDisplayTime().formatTimestamp(instant, attributes.get("type") instanceof String type ? type : "both",
                (String) attributes.get("timeZone"), (String) attributes.get("dateStyle"),
                flag(attributes.get("showSeconds")), flag(attributes.get("showTimeZone")),
                (String) attributes.get("datePattern"), (String) attributes.get("timePattern"),
                preferences.getDisplayLocale());
    }

    private static Boolean flag(Object value) {
        return value == null || value.toString().isBlank() ? null : Boolean.valueOf(value.toString());
    }

    @Override
    public Object getAsObject(FacesContext context, UIComponent component, String value) {
        throw new ConverterException("admin.timestamp is an output converter. Use a typed Faces converter for input.");
    }
}
