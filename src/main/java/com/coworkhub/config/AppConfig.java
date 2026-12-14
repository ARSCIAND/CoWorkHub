package com.coworkhub.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.ZoneId;

/**
 * Beans de infraestructura compartidos por toda la aplicación.
 */
@Configuration
public class AppConfig {

    /**
     * Reloj del sistema. Las reglas RN-03 y RN-08 dependen de "ahora": se inyecta un {@link Clock}
     * en lugar de llamar a {@code LocalDateTime.now()}, así las pruebas pueden fijar la hora.
     */
    @Bean
    public Clock clock(@Value("${coworkhub.zona-horaria:}") String zone) {
        ZoneId zoneId = (zone == null || zone.isBlank()) ? ZoneId.systemDefault() : ZoneId.of(zone);
        return Clock.system(zoneId);
    }

    /** Las contraseñas se guardan siempre codificadas con BCrypt. */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
