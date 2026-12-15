package io.github.mullet.admin.view;

import java.io.Serial;
import java.io.Serializable;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.FormatStyle;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TimeZone;
import java.util.TreeSet;

import lombok.Getter;
import lombok.Setter;

/**
 * Display preferences for instants. Calendar dates such as birthdays have no time zone
 * and should be formatted directly as LocalDate values.
 */
@Getter
public class DateTimeSettings implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    private static final Set<String> ZONES = new TreeSet<>(ZoneId.getAvailableZoneIds());
    private static final Set<String> MODES = Set.of("browser", "utc", "custom");
    private static final Set<String> STYLES = Set.of("default", "short", "medium", "long", "full");
    private static final Set<String> CLOCKS = Set.of("default", "12", "24");

    private String browserZone = "UTC";
    private boolean initialized;
    @Setter
    private String mode = "browser";
    @Setter
    private String customZone = "UTC";
    @Setter
    private String dateStyle = "default";
    @Setter
    private String clock = "default";
    @Setter
    private boolean showSeconds;
    @Setter
    private boolean showTimeZone = true;

    public ZoneId getZoneId() {
        return ZoneId.of(switch (mode) {
            case "custom" -> customZone;
            case "utc" -> "UTC";
            default -> browserZone;
        });
    }

    /** Adapter for f:convertDateTime and other APIs that expect a legacy TimeZone. */
    public TimeZone getTimeZone() {
        return TimeZone.getTimeZone(getZoneId());
    }

    /** The menu shows today's offset. Formatting uses the offset at the actual instant. */
    public Map<String, String> getZoneChoices() {
        Instant now = Instant.now();
        Map<String, String> choices = new LinkedHashMap<>();
        for (String id : ZONES) {
            String offset = ZoneId.of(id).getRules().getOffset(now).getId();
            choices.put(id + " (UTC" + ("Z".equals(offset) ? "+00:00" : offset) + ")", id);
        }
        return choices;
    }

    public void reset() {
        mode = "browser";
        customZone = browserZone;
        dateStyle = "default";
        clock = "default";
        showSeconds = false;
        showTimeZone = true;
    }

    void restore(String detected, String saved) {
        browserZone = detected != null && ZONES.contains(detected) ? detected : "UTC";
        if (initialized) {
            return;
        }
        initialized = true;
        readSettings(saved);
    }

    void readSettings(String saved) {
        reset();
        if (saved == null || saved.length() > 160) {
            return;
        }
        String[] fields = saved.split("[|]", -1);
        if (fields.length != 6 || !MODES.contains(fields[0]) || !ZONES.contains(fields[1])
                || !STYLES.contains(fields[2]) || !CLOCKS.contains(fields[3])
                || !fields[4].matches("true|false") || !fields[5].matches("true|false")) {
            return;
        }
        mode = fields[0];
        customZone = fields[1];
        dateStyle = fields[2];
        clock = fields[3];
        showSeconds = Boolean.parseBoolean(fields[4]);
        showTimeZone = Boolean.parseBoolean(fields[5]);
    }

    public String getSettings() {
        return String.join("|", mode, customZone, dateStyle, clock,
                Boolean.toString(showSeconds), Boolean.toString(showTimeZone));
    }

    public String format(Instant instant) {
        return formatForView(instant, "both", null, null, null, null);
    }

    /** Explicit component attributes take precedence without modifying the session. */
    public String formatForView(Instant instant, String type, String zone, String style,
                                Boolean seconds, Boolean showZone) {
        if (instant == null) {
            return "";
        }
        Locale locale = I18n.currentLocale();
        ZoneId target = zone == null || zone.isBlank() ? getZoneId() : ZoneId.of(zone);
        String selected = style == null || style.isBlank() ? dateStyle : style;
        FormatStyle date = "default".equals(selected) ? FormatStyle.MEDIUM
                : FormatStyle.valueOf(selected.toUpperCase(Locale.ROOT));
        boolean precise = seconds == null ? showSeconds : seconds;
        FormatStyle time = precise ? FormatStyle.MEDIUM : FormatStyle.SHORT;
        var value = instant.atZone(target);
        String result;
        if ("date".equals(type)) {
            result = DateTimeFormatter.ofLocalizedDate(date).withLocale(locale).format(value);
        } else if ("default".equals(clock)) {
            var format = "time".equals(type) ? DateTimeFormatter.ofLocalizedTime(time)
                    : DateTimeFormatter.ofLocalizedDateTime(date, time);
            result = format.withLocale(locale).format(value);
        } else {
            String pattern = "12".equals(clock) ? "h:mm" : "HH:mm";
            String text = DateTimeFormatter.ofPattern(pattern + (precise ? ":ss" : "")
                    + ("12".equals(clock) ? " a" : ""), locale).format(value);
            result = "time".equals(type) ? text
                    : DateTimeFormatter.ofLocalizedDate(date).withLocale(locale).format(value) + " " + text;
        }
        return (showZone == null ? showTimeZone : showZone) ? result + " · " + target.getId() : result;
    }
}
