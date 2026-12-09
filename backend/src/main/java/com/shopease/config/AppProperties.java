package com.shopease.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Typed binding for the {@code app.*} section of application.yml. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Cors cors, Seed seed) {

    public record Jwt(String secret, long expirationMinutes) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Seed(boolean enabled,
                       String adminEmail,
                       String adminPassword,
                       String demoUserEmail,
                       String demoUserPassword) {}
}
