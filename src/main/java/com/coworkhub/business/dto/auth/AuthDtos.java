package com.coworkhub.business.dto.auth;

import com.coworkhub.persistence.entity.Role;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;

/** DTOs de autenticación. */
public final class AuthDtos {

    private AuthDtos() {
    }

    @Schema(name = "LoginRequest", description = "Credenciales")
    public record LoginRequest(
            @Schema(example = "admin") @NotBlank(message = "es obligatorio") String username,
            @Schema(example = "admin123") @NotBlank(message = "es obligatoria") String password) {
    }

    @Schema(name = "LoginResponse", description = "Token JWT y datos del usuario")
    public record LoginResponse(
            @Schema(description = "JWT para el encabezado Authorization: Bearer <token>",
                    example = "eyJhbGciOiJIUzI1NiJ9...") String token,
            @Schema(example = "Bearer") String tokenType,
            @Schema(description = "Segundos hasta que vence (60 min)", example = "3600") long expiresIn,
            @Schema(example = "admin") String username,
            @Schema(example = "ADMIN") Role role,
            @Schema(description = "Id del miembro; null para ADMIN y RECEPTIONIST", example = "1", nullable = true) Long memberId) {
    }

    @Schema(name = "ProfileResponse", description = "Usuario que inició sesión (RF-14)")
    public record ProfileResponse(
            @Schema(example = "ana") String username,
            @Schema(example = "MEMBER") Role role,
            @Schema(description = "Id del miembro; null para ADMIN y RECEPTIONIST", example = "1", nullable = true) Long memberId) {
    }
}
