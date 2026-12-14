package com.coworkhub.security;

import com.coworkhub.presentation.error.ErrorResponse;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;

/**
 * Escribe los 401 y 403 de la capa de seguridad con el mismo cuerpo que el resto de errores.
 * Estos errores ocurren en los filtros, antes de llegar al {@code @RestControllerAdvice}.
 */
@Component
public class SecurityErrorWriter {

    public static final String UNAUTHENTICATED = "NO_AUTENTICADO";
    public static final String FORBIDDEN = "ACCESO_DENEGADO";

    private final ObjectMapper objectMapper;
    private final Clock clock;

    public SecurityErrorWriter(ObjectMapper objectMapper, Clock clock) {
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    public void write(HttpServletResponse response, int status, String message, String code) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        objectMapper.writeValue(response.getOutputStream(), new ErrorResponse(message, code, Instant.now(clock)));
    }
}
