package io.github.mullet.admin.util;

import java.util.Locale;

/**
 * Runtime information for diagnostics, inspired by the Quarkus Faces showcase.
 * Samples the heap without requesting garbage collection.
 * @see <a href="https://github.com/melloware/quarkus-faces/blob/main/src/main/java/org/primefaces/showcase/util/VirtualMachine.java">Showcase utility</a>
 */
public final class VirtualMachine {
    private VirtualMachine() {
    }

    /** Available heap includes space the VM can still commit up to its limit. */
    public record Heap(long used, long maximum) {
        public long available() {
            return maximum - used;
        }
    }

    public static Heap heap() {
        Runtime runtime = Runtime.getRuntime();
        long free = runtime.freeMemory();
        return new Heap(Math.max(0, runtime.totalMemory() - free), runtime.maxMemory());
    }

    public static long getAvailableMemory() {
        return heap().available();
    }

    public static long getUsedMemory() {
        return heap().used();
    }

    public static String getAvailableMemoryAsString() {
        return byteCountToDisplaySize(getAvailableMemory());
    }

    public static String getUsedMemoryAsString() {
        return byteCountToDisplaySize(getUsedMemory());
    }

    public static String getMemoryStatisticsAsString() {
        Heap sample = heap();
        return "Used: " + byteCountToDisplaySize(sample.used()) + " Max: " + byteCountToDisplaySize(sample.maximum());
    }

    public static String byteCountToDisplaySize(long bytes) {
        return byteCountToDisplaySize(bytes, true);
    }

    public static String byteCountToDisplaySize(long bytes, boolean si) {
        return byteCountToDisplaySize(bytes, si, Locale.getDefault(Locale.Category.FORMAT));
    }

    /** Formats decimal SI units or binary IEC units using the caller's locale. */
    public static String byteCountToDisplaySize(long bytes, boolean si, Locale locale) {
        int base = si ? 1000 : 1024;
        if (bytes < base) {
            return String.format(locale, "%d B", bytes);
        }
        double value = bytes;
        int power = 0;
        while (value >= base) {
            value /= base;
            power++;
        }
        String prefix = si ? "kMGTPE" : "KMGTPE";
        return String.format(locale, "%.1f %c%s", value, prefix.charAt(power - 1), si ? "B" : "iB");
    }

    public static String getJavaVersion() {
        return System.getProperty("java.runtime.name") + " " + System.getProperty("java.runtime.version")
                + " (" + System.getProperty("java.vendor") + ")";
    }

    public static String getOSVersion() {
        return System.getProperty("os.name") + " " + System.getProperty("os.version")
                + " (" + System.getProperty("os.arch") + ")";
    }
}
