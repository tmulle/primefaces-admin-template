package io.github.mullet.admin.util;

import java.util.Locale;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VirtualMachineTest {
    @Test
    void formatsDecimalAndBinaryUnitsForTheSelectedLocale() {
        assertEquals("1023 B", VirtualMachine.byteCountToDisplaySize(1023, false, Locale.US));
        assertEquals("1.0 kB", VirtualMachine.byteCountToDisplaySize(1000, true, Locale.US));
        assertEquals("1,5 KiB", VirtualMachine.byteCountToDisplaySize(1536, false, Locale.forLanguageTag("es-ES")));
        assertEquals("1.0 GiB", VirtualMachine.byteCountToDisplaySize(1L << 30, false, Locale.US));
    }

    @Test
    void accountsForAllHeapSpaceInOneSample() {
        var heap = VirtualMachine.heap();
        assertTrue(heap.used() >= 0 && heap.available() >= 0);
        assertEquals(Runtime.getRuntime().maxMemory(), heap.used() + heap.available());
    }
}
