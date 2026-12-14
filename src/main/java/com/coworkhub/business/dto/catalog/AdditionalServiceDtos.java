package com.coworkhub.business.dto.catalog;

import com.coworkhub.persistence.entity.AdditionalService;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** DTOs de servicios adicionales. */
public final class AdditionalServiceDtos {

    private AdditionalServiceDtos() {
    }

    @Schema(name = "AdditionalServiceRequest", description = "Datos para crear o actualizar un servicio adicional")
    public record AdditionalServiceRequest(
            @Schema(description = "Nombre único", example = "Café ilimitado")
            @NotBlank(message = "es obligatorio") @Size(max = 100, message = "máximo 100 caracteres")
            String name,

            @Schema(description = "Precio unitario", example = "8000")
            @NotNull(message = "es obligatorio") @DecimalMin(value = "0.0", message = "no puede ser negativo")
            @Digits(integer = 10, fraction = 2, message = "formato inválido")
            BigDecimal unitPrice) {
    }

    @Schema(name = "AdditionalServiceResponse", description = "Servicio adicional")
    public record AdditionalServiceResponse(
            @Schema(example = "1") Long id,
            @Schema(example = "Café ilimitado") String name,
            @Schema(example = "8000.00") BigDecimal unitPrice) {

        public static AdditionalServiceResponse fromEntity(AdditionalService s) {
            return new AdditionalServiceResponse(s.getId(), s.getName(), s.getUnitPrice());
        }
    }
}
