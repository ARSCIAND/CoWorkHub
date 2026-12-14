package com.coworkhub.business.dto.catalog;

import com.coworkhub.persistence.entity.Location;
import com.fasterxml.jackson.annotation.JsonIgnore;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalTime;

/** DTOs de sedes. */
public final class LocationDtos {

    private LocationDtos() {
    }

    @Schema(name = "LocationRequest", description = "Datos para crear o actualizar una sede")
    public record LocationRequest(
            @Schema(description = "Nombre de la sede", example = "Sede Centro")
            @NotBlank(message = "es obligatorio") @Size(max = 100, message = "máximo 100 caracteres")
            String name,

            @Schema(description = "Ciudad", example = "Cúcuta")
            @NotBlank(message = "es obligatoria") @Size(max = 80, message = "máximo 80 caracteres")
            String city,

            @Schema(description = "Dirección", example = "Av. 0 # 10-25, Centro")
            @NotBlank(message = "es obligatoria") @Size(max = 150, message = "máximo 150 caracteres")
            String address,

            @Schema(description = "Hora de apertura (HH:mm)", type = "string", example = "07:00")
            @NotNull(message = "es obligatoria")
            LocalTime openingTime,

            @Schema(description = "Hora de cierre (HH:mm)", type = "string", example = "21:00")
            @NotNull(message = "es obligatoria")
            LocalTime closingTime) {

        @JsonIgnore
        @Schema(hidden = true)
        @AssertTrue(message = "la hora de apertura debe ser anterior a la de cierre")
        public boolean isSchedule() {
            return openingTime == null || closingTime == null || openingTime.isBefore(closingTime);
        }
    }

    @Schema(name = "LocationResponse", description = "Sede")
    public record LocationResponse(
            @Schema(example = "1") Long id,
            @Schema(example = "Sede Centro") String name,
            @Schema(example = "Cúcuta") String city,
            @Schema(example = "Av. 0 # 10-25, Centro") String address,
            @Schema(type = "string", example = "07:00:00") LocalTime openingTime,
            @Schema(type = "string", example = "21:00:00") LocalTime closingTime) {

        public static LocationResponse fromEntity(Location l) {
            return new LocationResponse(l.getId(), l.getName(), l.getCity(), l.getAddress(),
                    l.getOpeningTime(), l.getClosingTime());
        }
    }
}
