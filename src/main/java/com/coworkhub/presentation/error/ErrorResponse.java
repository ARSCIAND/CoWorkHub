package com.coworkhub.presentation.error;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.Instant;

/** Cuerpo único de todas las respuestas de error. {@code codigo} es la regla violada o el tipo de error. */
@Schema(name = "ErrorResponse", description = "Cuerpo de todas las respuestas de error")
public record ErrorResponse(
        @Schema(description = "Mensaje para el usuario", example = "La sala ya está reservada en ese horario")
        String error,

        @Schema(description = "Regla de negocio violada (RN-xx) o tipo de error: VALIDACION, NO_AUTENTICADO, ACCESO_DENEGADO, NO_ENCONTRADO, CONFLICTO, ERROR_INTERNO",
                example = "RN-01")
        String codigo,

        @Schema(description = "Momento del error (UTC)", type = "string", example = "2030-06-03T13:00:00Z")
        Instant timestamp) {
}
