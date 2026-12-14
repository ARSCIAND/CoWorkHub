package com.coworkhub.business.dto.catalog;

import com.coworkhub.persistence.entity.MembershipPlan;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** DTOs de planes de membresía. */
public final class PlanDtos {

    private PlanDtos() {
    }

    @Schema(name = "PlanRequest", description = "Datos para crear o actualizar un plan de membresía")
    public record PlanRequest(
            @Schema(description = "Nombre único", example = "Profesional")
            @NotBlank(message = "es obligatorio") @Size(max = 100, message = "máximo 100 caracteres")
            String name,

            @Schema(description = "Horas incluidas cada mes", example = "30")
            @NotNull(message = "es obligatorio") @Min(value = 0, message = "no puede ser negativo") @Max(value = 744, message = "máximo 744")
            Integer includedHoursPerMonth,

            @Schema(description = "Descuento (%) sobre las horas excedentes", example = "15")
            @NotNull(message = "es obligatorio")
            @DecimalMin(value = "0.0", message = "mínimo 0") @DecimalMax(value = "100.0", message = "máximo 100")
            @Digits(integer = 3, fraction = 2, message = "formato inválido")
            BigDecimal overageDiscount,

            @Schema(description = "Máximo de reservas activas futuras", example = "5")
            @NotNull(message = "es obligatorio") @Min(value = 1, message = "debe ser al menos 1") @Max(value = 100, message = "máximo 100")
            Integer maxActiveBookings) {
    }

    @Schema(name = "PlanResponse", description = "Plan de membresía")
    public record PlanResponse(
            @Schema(example = "2") Long id,
            @Schema(example = "Profesional") String name,
            @Schema(example = "30") Integer includedHoursPerMonth,
            @Schema(example = "15.00") BigDecimal overageDiscount,
            @Schema(example = "5") Integer maxActiveBookings) {

        public static PlanResponse fromEntity(MembershipPlan p) {
            return new PlanResponse(p.getId(), p.getName(), p.getIncludedHoursPerMonth(),
                    p.getOverageDiscount(), p.getMaxActiveBookings());
        }
    }
}
