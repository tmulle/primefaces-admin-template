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
import java.util.regex.Pattern;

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
    private static final Set<String> STYLES = Set.of("default", "short", "medium", "long", "full", "iso", "custom");
    private static final Set<String> CLOCKS = Set.of("default", "12", "24", "iso", "custom");

    // Validate each preference independently so that month and minute tokens cannot be confused.
    private static final Pattern DATE_RULE = Pattern.compile(
            "(?=.*[yMdE])(?:yyyy(?!y)|yy(?!y)|M{1,4}(?!M)|d{1,2}(?!d)|E{3,4}(?!E)|[ .,/-])+");
    private static final Pattern TIME_RULE = Pattern.compile(
            "(?=.*[Hhms])(?!(?=.*H)(?=.*[ha]))(?:H{1,2}(?!H)|h{1,2}(?!h)|m{1,2}(?!m)|s{1,2}(?!s)|a(?!a)|[ .:-])+");
    private static final int PATTERN_LIMIT = 48;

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
    private String datePattern = "yyyy-MM-dd";
    @Setter
    private String timePattern = "HH:mm";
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
        datePattern = "yyyy-MM-dd";
        timePattern = "HH:mm";
        showSeconds = false;
        showTimeZone = true;
    }

    public int getPatternLimit() {
        return PATTERN_LIMIT;
    }

    private static boolean valid(Pattern rule, String value) {
        return value != null && value.length() <= PATTERN_LIMIT && rule.matcher(value).matches();
    }

    public boolean hasValidPatterns() {
        return (!"custom".equals(dateStyle) || valid(DATE_RULE, datePattern))
                && (!"custom".equals(clock) || valid(TIME_RULE, timePattern));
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
        if (saved == null || saved.length() > 256) {
            return;
        }
        String[] fields = saved.split("[|]", -1);
        if ((fields.length != 6 && fields.length != 8)
                || !MODES.contains(fields[0]) || !ZONES.contains(fields[1])
                || !STYLES.contains(fields[2]) || !CLOCKS.contains(fields[3])
                || !fields[4].matches("true|false") || !fields[5].matches("true|false")) {
            return;
        }
        boolean customDate = "custom".equals(fields[2]);
        boolean customTime = "custom".equals(fields[3]);
        if ((customDate || customTime) && (fields.length != 8
                || (customDate && !valid(DATE_RULE, fields[6]))
                || (customTime && !valid(TIME_RULE, fields[7])))) {
            return;
        }
        if (customDate) {
            datePattern = fields[6];
        }
        if (customTime) {
            timePattern = fields[7];
        }
        mode = fields[0];
        customZone = fields[1];
        dateStyle = fields[2];
        clock = fields[3];
        showSeconds = Boolean.parseBoolean(fields[4]);
        showTimeZone = Boolean.parseBoolean(fields[5]);
    }

    public String getSettings() {
        String base = String.join("|", mode, customZone, dateStyle, clock,
                Boolean.toString(showSeconds), Boolean.toString(showTimeZone));
        // Preserve the original representation for standard formats.
        if (!"custom".equals(dateStyle) && !"custom".equals(clock)) {
            return base;
        }
        return base + "|" + ("custom".equals(dateStyle) && valid(DATE_RULE, datePattern) ? datePattern : "")
                + "|" + ("custom".equals(clock) && valid(TIME_RULE, timePattern) ? timePattern : "");
    }

    /** Compare active choices only. Inactive patterns and the detected browser zone can vary. */
    public String getFormatLabelKey() {
        if ("iso".equals(dateStyle) && "iso".equals(clock)) {
            return "dtIso";
        }
        return isLocaleDefault() ? "dtLocale" : "dtPattern";
    }

    public boolean isLocaleDefault() {
        return "browser".equals(mode) && "default".equals(dateStyle) && "default".equals(clock)
                && !showSeconds && showTimeZone;
    }

    public String format(Instant instant) {
        return formatForView(instant, "both", null, null, null, null);
    }

    /** Explicit component attributes take precedence without modifying the session. */
    public String formatForView(Instant instant, String type, String zone, String style,
                                Boolean seconds, Boolean showZone) {
        return formatTimestamp(instant, type, zone, style, seconds, showZone, null, null);
    }

    /** A component can override either half of a timestamp without changing the other half. */
    public String formatTimestamp(Instant instant, String type, String zone, String style,
                                  Boolean seconds, Boolean showZone, String dateOverride, String timeOverride) {
        return formatTimestamp(instant, type, zone, style, seconds, showZone, dateOverride, timeOverride,
                I18n.currentLocale());
    }

    String formatTimestamp(Instant instant, String type, String zone, String style, Boolean seconds,
                           Boolean showZone, String dateOverride, String timeOverride, Locale locale) {
        if (instant == null) {
            return "";
        }
        ZoneId target = zone == null || zone.isBlank() ? getZoneId() : ZoneId.of(zone);
        String selected = style == null || style.isBlank() ? dateStyle : style;
        String dateMask = resolve(DATE_RULE, dateOverride, "custom".equals(selected) ? datePattern : null);
        String timeMask = resolve(TIME_RULE, timeOverride, "custom".equals(clock) ? timePattern : null);
        boolean isoDate = dateMask == null && "iso".equals(selected);
        boolean isoTime = timeMask == null && "iso".equals(clock);
        boolean precise = seconds == null ? showSeconds : seconds;
        boolean includeZone = showZone == null ? showTimeZone : showZone;
        var value = instant.atZone(target);

        // ISO time includes the offset. Preserve fractional precision in the underlying instant.
        if (isoTime) {
            value = value.withNano(0);
            if (isoDate && "both".equals(type)) {
                return DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(value);
            }
        }

        String text;
        if ("both".equals(type) && !isoDate && dateMask == null && timeMask == null && "default".equals(clock)) {
            // The locale determines punctuation and ordering when neither part has a pattern.
            var timeStyle = precise ? FormatStyle.MEDIUM : FormatStyle.SHORT;
            text = DateTimeFormatter.ofLocalizedDateTime(localizedStyle(selected), timeStyle).withLocale(locale).format(value);
        } else {
            var date = isoDate ? DateTimeFormatter.ISO_LOCAL_DATE : dateFormatter(selected, dateMask, locale);
            var time = isoTime ? DateTimeFormatter.ISO_OFFSET_TIME : timeFormatter(timeMask, precise, locale);
            text = switch (type) {
                case "date" -> date.format(value);
                case "time" -> time.format(value);
                default -> date.format(value) + " " + time.format(value);
            };
        }
        boolean isoOutput = "date".equals(type) ? isoDate : isoTime;
        return includeZone && !isoOutput ? text + " · " + target.getId() : text;
    }

    private static FormatStyle localizedStyle(String style) {
        return "default".equals(style) ? FormatStyle.MEDIUM : FormatStyle.valueOf(style.toUpperCase(Locale.ROOT));
    }

    private static DateTimeFormatter dateFormatter(String style, String pattern, Locale locale) {
        return pattern == null ? DateTimeFormatter.ofLocalizedDate(localizedStyle(style)).withLocale(locale)
                : DateTimeFormatter.ofPattern(pattern, locale);
    }

    private DateTimeFormatter timeFormatter(String pattern, boolean seconds, Locale locale) {
        if (pattern != null) {
            return DateTimeFormatter.ofPattern(pattern, locale);
        }
        return switch (clock) {
            case "12" -> DateTimeFormatter.ofPattern(seconds ? "h:mm:ss a" : "h:mm a", locale);
            case "24" -> DateTimeFormatter.ofPattern(seconds ? "HH:mm:ss" : "HH:mm", locale);
            default -> DateTimeFormatter.ofLocalizedTime(seconds ? FormatStyle.MEDIUM : FormatStyle.SHORT).withLocale(locale);
        };
    }

    private static String resolve(Pattern rule, String override, String preference) {
        if (override == null || override.isBlank()) {
            return preference;
        }
        if (!valid(rule, override)) {
            throw new IllegalArgumentException("Unsupported timestamp pattern: " + override);
        }
        return override;
    }
}
