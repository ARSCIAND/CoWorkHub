package com.coworkhub.business.dto.member;

import com.coworkhub.persistence.entity.Member;
import com.coworkhub.persistence.entity.MemberStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** DTOs de miembros. */
public final class MemberDtos {

    private MemberDtos() {
    }

    @Schema(name = "MemberCreateRequest", description = "Registra un miembro y su cuenta de usuario (rol MEMBER) a la vez")
    public record MemberCreateRequest(
            @Schema(description = "Número de documento, único", example = "1090123456")
            @NotBlank(message = "es obligatorio") @Size(max = 30, message = "máximo 30 caracteres")
            @Pattern(regexp = "[0-9A-Za-z-]+", message = "solo letras, números y guiones")
            String documentNumber,

            @Schema(description = "Nombre completo", example = "Valentina Rojas")
            @NotBlank(message = "es obligatorio") @Size(max = 120, message = "máximo 120 caracteres")
            String fullName,

            @Schema(description = "Correo, único", example = "valentina.rojas@correo.com")
            @NotBlank(message = "es obligatorio") @Email(message = "no tiene un formato válido") @Size(max = 120, message = "máximo 120 caracteres")
            String email,

            @Schema(description = "Id del plan de membresía", example = "2")
            @NotNull(message = "es obligatorio")
            Long planId,

            @Schema(description = "Usuario para iniciar sesión, único", example = "valentina")
            @NotBlank(message = "es obligatorio") @Size(min = 3, max = 50, message = "entre 3 y 50 caracteres")
            @Pattern(regexp = "[A-Za-z0-9._-]+", message = "solo letras, números, punto, guion y guion bajo")
            String username,

            @Schema(description = "Contraseña (se guarda con BCrypt)", example = "valentina123")
            @NotBlank(message = "es obligatoria") @Size(min = 6, max = 72, message = "entre 6 y 72 caracteres")
            String password) {
    }

    @Schema(name = "MemberUpdateRequest", description = "Actualiza nombre, email y plan de un miembro")
    public record MemberUpdateRequest(
            @Schema(example = "Ana María Gómez")
            @NotBlank(message = "es obligatorio") @Size(max = 120, message = "máximo 120 caracteres")
            String fullName,

            @Schema(example = "ana.gomez@correo.com")
            @NotBlank(message = "es obligatorio") @Email(message = "no tiene un formato válido") @Size(max = 120, message = "máximo 120 caracteres")
            String email,

            @Schema(example = "2")
            @NotNull(message = "es obligatorio")
            Long planId) {
    }

    @Schema(name = "MemberResponse", description = "Miembro del coworking")
    public record MemberResponse(
            @Schema(example = "1") Long id,
            @Schema(example = "1090000001") String documentNumber,
            @Schema(example = "Ana Gómez") String fullName,
            @Schema(example = "ana.gomez@correo.com") String email,
            @Schema(example = "ACTIVE") MemberStatus status,
            @Schema(example = "1") Long planId,
            @Schema(example = "Básico") String planName,
            @Schema(description = "Usuario de su cuenta; null si el miembro no tiene cuenta", example = "ana") String username) {

        public static MemberResponse fromEntity(Member m) {
            return new MemberResponse(m.getId(), m.getDocumentNumber(), m.getFullName(), m.getEmail(), m.getStatus(),
                    m.getPlan().getId(), m.getPlan().getName(),
                    m.getAccount() == null ? null : m.getAccount().getUsername());
        }
    }

    @Schema(name = "ConsumptionResponse", description = "Consumo de horas de un miembro en un mes (RF-10)")
    public record ConsumptionResponse(
            @Schema(example = "1") Long memberId,
            @Schema(example = "Ana Gómez") String memberName,
            @Schema(description = "Mes consultado (yyyy-MM)", example = "2026-12") String month,
            @Schema(example = "Básico") String planName,
            @Schema(description = "Horas que incluye el plan", example = "10") BigDecimal includedHours,
            @Schema(description = "Horas reservadas en el mes", example = "6.5") BigDecimal usedHours,
            @Schema(description = "Horas incluidas que aún le quedan", example = "3.5") BigDecimal remainingHours,
            @Schema(description = "Horas que pasaron del plan y se cobran", example = "0") BigDecimal overageHours,
            @Schema(description = "Reservas que consumen horas en el mes", example = "3") int bookings) {
    }
}
