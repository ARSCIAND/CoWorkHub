package com.coworkhub.security;

import com.coworkhub.config.CoWorkHubProperties;
import com.coworkhub.persistence.entity.Role;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

/**
 * Emite y valida los JWT (HMAC-SHA256). El token lleva el usuario ({@code sub}), el rol y el
 * {@code memberId}, así cada petición se autentica sin sesión y sin consultar la base de datos.
 */
@Service
public class JwtService {

    private static final String CLAIM_ROLE = "role";
    private static final String CLAIM_MEMBER_ID = "memberId";
    private static final String CLAIM_USER_ID = "uid";

    private final SecretKey key;
    private final Duration expiration;
    private final Clock clock;

    public JwtService(CoWorkHubProperties properties, Clock clock) {
        this.key = Keys.hmacShaKeyFor(properties.getJwtSecret().getBytes(StandardCharsets.UTF_8));
        this.expiration = Duration.ofMinutes(properties.getJwtExpirationMinutes());
        this.clock = clock;
    }

    public String generateToken(AuthenticatedUser user) {
        Instant now = clock.instant();
        var builder = Jwts.builder()
                .subject(user.username())
                .claim(CLAIM_USER_ID, user.id())
                .claim(CLAIM_ROLE, user.role().name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(expiration)))
                .signWith(key);
        if (user.memberId() != null) {
            builder.claim(CLAIM_MEMBER_ID, user.memberId());
        }
        return builder.compact();
    }

    /** Devuelve el usuario del token, o vacío si el token está alterado, vencido o mal formado. */
    public Optional<AuthenticatedUser> parse(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .clock(() -> Date.from(clock.instant()))
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            Number memberId = claims.get(CLAIM_MEMBER_ID, Number.class);
            Number userId = claims.get(CLAIM_USER_ID, Number.class);
            return Optional.of(new AuthenticatedUser(
                    userId == null ? null : userId.longValue(),
                    claims.getSubject(),
                    null,
                    Role.valueOf(claims.get(CLAIM_ROLE, String.class)),
                    memberId == null ? null : memberId.longValue()));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    public long getExpirationSeconds() {
        return expiration.toSeconds();
    }
}
