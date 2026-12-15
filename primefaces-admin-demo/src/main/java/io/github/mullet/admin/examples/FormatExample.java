package io.github.mullet.admin.examples;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Named;
import lombok.Getter;

/** Keeps the instant and sample amount stable across all formatting examples in one response. */
@Named
@RequestScoped
@Getter
public class FormatExample {
    private final Instant timestamp = Instant.now();
    private final BigDecimal amount = new BigDecimal("12345.67");
}
