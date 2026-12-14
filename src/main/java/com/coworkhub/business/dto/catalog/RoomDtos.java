package com.coworkhub.business.dto.catalog;

import com.coworkhub.persistence.entity.Room;
import com.coworkhub.persistence.entity.RoomType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

/** DTOs de salas. */
public final class RoomDtos {

    private RoomDtos() {
    }

    @Schema(name = "RoomRequest", description = "Datos para crear o actualizar una sala con su equipamiento")
    public record RoomRequest(
            @Schema(description = "Nombre, único dentro de la sede", example = "Sala Andes")
            @NotBlank(message = "es obligatorio") @Size(max = 100, message = "máximo 100 caracteres")
            String name,

            @Schema(description = "Tipo de sala", example = "MEETING_ROOM")
            @NotNull(message = "es obligatorio")
            RoomType type,

            @Schema(description = "Capacidad máxima de personas", example = "10")
            @NotNull(message = "es obligatoria") @Min(value = 1, message = "debe ser al menos 1") @Max(value = 500, message = "máximo 500")
            Integer capacity,

            @Schema(description = "Tarifa por hora", example = "50000")
            @NotNull(message = "es obligatoria") @DecimalMin(value = "0.0", message = "no puede ser negativa")
            @Digits(integer = 10, fraction = 2, message = "formato inválido")
            BigDecimal hourlyRate,

            @Schema(description = "Si la sala se puede reservar. Por defecto true", example = "true")
            Boolean active,

            @Schema(description = "Id de la sede", example = "1")
            @NotNull(message = "es obligatoria")
            Long locationId,

            @Schema(description = "Ids del equipamiento de la sala", example = "[1, 2]")
            Set<Long> equipmentIds) {
    }

    @Schema(name = "RoomResponse", description = "Sala con su sede y equipamiento")
    public record RoomResponse(
            @Schema(example = "1") Long id,
            @Schema(example = "Sala Andes") String name,
            @Schema(example = "MEETING_ROOM") RoomType type,
            @Schema(example = "10") Integer capacity,
            @Schema(example = "50000.00") BigDecimal hourlyRate,
            @Schema(example = "true") boolean active,
            @Schema(example = "1") Long locationId,
            @Schema(example = "Sede Centro") String locationName,
            List<EquipmentDtos.EquipmentResponse> equipment) {

        public static RoomResponse fromEntity(Room r) {
            List<EquipmentDtos.EquipmentResponse> equipment = r.getEquipment().stream()
                    .sorted(Comparator.comparing(e -> e.getId()))
                    .map(EquipmentDtos.EquipmentResponse::fromEntity)
                    .toList();
            return new RoomResponse(r.getId(), r.getName(), r.getType(), r.getCapacity(), r.getHourlyRate(),
                    r.isActive(), r.getLocation().getId(), r.getLocation().getName(), equipment);
        }
    }
}
