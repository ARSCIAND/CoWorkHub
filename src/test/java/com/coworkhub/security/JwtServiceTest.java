package com.coworkhub.security;

import com.coworkhub.config.CoWorkHubProperties;
import com.coworkhub.persistence.entity.Role;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

/** RF-11 y escenario 10: el JWT dura 60 min y un token alterado o vencido no sirve. */
class JwtServiceTest {

    private static final Instant NOW = Instant.parse("2030-06-03T13:00:00Z");
    private static final CoWorkHubProperties PROPERTIES =
            new CoWorkHubProperties("clave-de-pruebas-con-mas-de-32-bytes-1234567890", 60, "");
    private static final AuthenticatedUser ANA = new AuthenticatedUser(4L, "ana", null, Role.MEMBER, 1L);

    private static JwtService serviceAt(Instant instant) {
        return new JwtService(PROPERTIES, Clock.fixed(instant, ZoneOffset.UTC));
    }

    @Test
    @DisplayName("El token lleva usuario, rol y miembroId")
    void tokenRoundTrip() {
        JwtService jwt = serviceAt(NOW);
        AuthenticatedUser parsed = jwt.parse(jwt.generateToken(ANA)).orElseThrow();

        assertThat(parsed.username()).isEqualTo("ana");
        assertThat(parsed.role()).isEqualTo(Role.MEMBER);
        assertThat(parsed.memberId()).isEqualTo(1L);
        assertThat(jwt.getExpirationSeconds()).isEqualTo(3600);
    }

    @Test
    @DisplayName("Escenario 10: un token alterado se rechaza")
    void tamperedTokenIsRejected() {
        JwtService jwt = serviceAt(NOW);
        String token = jwt.generateToken(ANA);
        String tampered = token.substring(0, token.length() - 3) + (token.endsWith("a") ? "bbb" : "aaa");

        assertThat(jwt.parse(tampered)).isEmpty();
        assertThat(jwt.parse("no-es-un-token")).isEmpty();
    }

    @Test
    @DisplayName("Después de 60 minutos el token vence")
    void tokenExpiresAfter60Minutes() {
        String token = serviceAt(NOW).generateToken(ANA);

        assertThat(serviceAt(NOW.plus(Duration.ofMinutes(59))).parse(token)).isPresent();
        assertThat(serviceAt(NOW.plus(Duration.ofMinutes(61))).parse(token)).isEmpty();
    }
}
