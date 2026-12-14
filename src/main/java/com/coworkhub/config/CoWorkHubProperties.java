package com.coworkhub.config;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

/**
 * Configuración propia de la aplicación, leída con {@code @Value} y validada al arrancar.
 */
@Getter
@Component
public class CoWorkHubProperties {

    private final String jwtSecret;
    private final long jwtExpirationMinutes;
    private final String corsAllowedOrigins;

    public CoWorkHubProperties(@Value("${coworkhub.jwt.secret}") String jwtSecret,
                               @Value("${coworkhub.jwt.expiration-minutes:60}") long jwtExpirationMinutes,
                               @Value("${coworkhub.cors.allowed-origins:}") String corsAllowedOrigins) {
        this.jwtSecret = jwtSecret;
        this.jwtExpirationMinutes = jwtExpirationMinutes;
        this.corsAllowedOrigins = corsAllowedOrigins;
    }

    /** Falla al arrancar si la configuración no es válida, en lugar de fallar en la primera petición. */
    @PostConstruct
    void validate() {
        if (jwtSecret == null || jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "coworkhub.jwt.secret debe tener al menos 32 bytes (256 bits) para firmar con HMAC-SHA256");
        }
        if (jwtExpirationMinutes <= 0) {
            throw new IllegalStateException("coworkhub.jwt.expiration-minutes debe ser mayor que 0");
        }
    }
}
