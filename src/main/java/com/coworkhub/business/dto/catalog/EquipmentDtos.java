package com.coworkhub.business.dto.catalog;

import com.coworkhub.persistence.entity.Equipment;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** DTOs de equipamiento. */
public final class EquipmentDtos {

    private EquipmentDtos() {
    }

    @Schema(name = "EquipmentRequest", description = "Datos para crear o actualizar un equipamiento")
    public record EquipmentRequest(
            @Schema(description = "Nombre único", example = "Proyector")
            @NotBlank(message = "es obligatorio") @Size(max = 100, message = "máximo 100 caracteres")
            String name) {
    }

    @Schema(name = "EquipmentResponse", description = "Equipamiento")
    public record EquipmentResponse(
            @Schema(example = "1") Long id,
            @Schema(example = "Proyector") String name) {

        public static EquipmentResponse fromEntity(Equipment e) {
            return new EquipmentResponse(e.getId(), e.getName());
        }
    }
}
