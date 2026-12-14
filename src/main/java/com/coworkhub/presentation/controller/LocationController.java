package com.coworkhub.presentation.controller;

import com.coworkhub.business.dto.catalog.LocationDtos.LocationRequest;
import com.coworkhub.business.dto.catalog.LocationDtos.LocationResponse;
import com.coworkhub.business.service.LocationService;
import com.coworkhub.presentation.error.ErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/sedes")
@Tag(name = "Sedes", description = "Catálogo de sedes (RF-01). Lectura: cualquier usuario autenticado. Escritura: solo ADMIN")
public class LocationController {

    private final LocationService locationService;

    public LocationController(LocationService locationService) {
        this.locationService = locationService;
    }

    @GetMapping
    @Operation(summary = "Listar sedes")
    public List<LocationResponse> findAll() {
        return locationService.findAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar una sede")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sede encontrada"),
            @ApiResponse(responseCode = "404", description = "La sede no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public LocationResponse findById(@Parameter(description = "Id de la sede", example = "1") @PathVariable Long id) {
        return locationService.findById(id);
    }

    @PostMapping
    @Operation(summary = "Crear una sede", description = "Solo ADMIN. La hora de apertura debe ser anterior a la de cierre.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Sede creada"),
            @ApiResponse(responseCode = "400", description = "Datos faltantes o inválidos (por ejemplo, sin nombre)",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<LocationResponse> create(@Valid @RequestBody LocationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(locationService.create(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar una sede", description = "Solo ADMIN.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sede actualizada"),
            @ApiResponse(responseCode = "404", description = "La sede no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public LocationResponse update(@Parameter(description = "Id de la sede", example = "1") @PathVariable Long id,
                                   @Valid @RequestBody LocationRequest request) {
        return locationService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar una sede", description = "Solo ADMIN. No se puede eliminar una sede con salas (RN-12).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sede eliminada (sin cuerpo)"),
            @ApiResponse(responseCode = "404", description = "La sede no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-12: la sede tiene salas",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Id de la sede", example = "1") @PathVariable Long id) {
        locationService.delete(id);
        return ResponseEntity.ok().build();
    }
}
