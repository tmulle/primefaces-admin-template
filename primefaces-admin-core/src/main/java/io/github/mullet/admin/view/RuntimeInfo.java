package io.github.mullet.admin.view;

import java.time.Instant;

import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.inject.Named;

import io.github.mullet.admin.util.VirtualMachine;
import lombok.Getter;

/** Keeps the About page's heap figures consistent throughout a single render. */
@Named
@RequestScoped
public class RuntimeInfo {
    @Getter
    private final Instant sampleTime = Instant.now();

    private final VirtualMachine.Heap heap = VirtualMachine.heap();

    @Inject
    I18n i18n;

    public String getJavaRuntime() {
        return VirtualMachine.getJavaVersion();
    }

    public String getOperatingSystem() {
        return VirtualMachine.getOSVersion();
    }

    public String getHeapUsed() {
        return format(heap.used());
    }

    public String getHeapAvailable() {
        return format(heap.available());
    }

    public String getHeapMaximum() {
        return format(heap.maximum());
    }

    private String format(long bytes) {
        return VirtualMachine.byteCountToDisplaySize(bytes, false, i18n.getLocale());
    }
}
