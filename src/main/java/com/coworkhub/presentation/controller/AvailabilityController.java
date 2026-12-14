package com.coworkhub.presentation.controller;

import com.coworkhub.business.dto.catalog.RoomDtos.RoomResponse;
import com.coworkhub.business.service.AvailabilityService;
import com.coworkhub.presentation.error.ErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api/disponibilidad")
@Tag(name = "Disponibilidad", description = "Salas libres de una sede (RF-03). Cualquier usuario autenticado")
public class AvailabilityController {

    private final AvailabilityService availabilityService;

    public AvailabilityController(AvailabilityService availabilityService) {
        this.availabilityService = availabilityService;
    }

    @GetMapping
    @Operation(summary = "Salas libres",
            description = "Salas activas de la sede sin reservas PENDING/CONFIRMED que se crucen con el rango. "
                    + "Filtros opcionales: capacidad mínima y equipamiento (la sala debe tenerlo todo).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Salas libres (puede ser una lista vacía)"),
            @ApiResponse(responseCode = "400", description = "Faltan parámetros, formato inválido o horaInicio >= horaFin",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "La sede no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public List<RoomResponse> findAvailable(
            @Parameter(description = "Id de la sede", example = "1", required = true)
            @RequestParam("sedeId") Long locationId,
            @Parameter(description = "Fecha (yyyy-MM-dd)", example = "2030-06-03", required = true)
            @RequestParam("fecha") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Parameter(description = "Hora de inicio (HH:mm)", example = "09:00", required = true)
            @RequestParam("horaInicio") @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime from,
            @Parameter(description = "Hora de fin (HH:mm)", example = "11:00", required = true)
            @RequestParam("horaFin") @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime to,
            @Parameter(description = "Capacidad mínima", example = "4")
            @RequestParam(name = "capacidadMinima", required = false) Integer minCapacity,
            @Parameter(description = "Ids de equipamiento requerido, separados por coma", example = "1,2")
            @RequestParam(name = "equipamientoIds", required = false) List<Long> equipmentIds) {
        return availabilityService.findAvailableRooms(locationId, date, from, to, minCapacity, equipmentIds);
    }
}
