package com.coworkhub.presentation.controller;

import com.coworkhub.business.dto.catalog.RoomDtos.RoomRequest;
import com.coworkhub.business.dto.catalog.RoomDtos.RoomResponse;
import com.coworkhub.business.service.RoomService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/salas")
@Tag(name = "Salas", description = "Catálogo de salas con su equipamiento (RF-01). Lectura: autenticado. Escritura: solo ADMIN")
public class RoomController {

    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    @GetMapping
    @Operation(summary = "Listar salas", description = "Acepta el filtro opcional ?sedeId=")
    public List<RoomResponse> findAll(
            @Parameter(description = "Id de la sede para filtrar", example = "1")
            @RequestParam(name = "sedeId", required = false) Long locationId) {
        return roomService.findAll(locationId);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar una sala")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sala encontrada"),
            @ApiResponse(responseCode = "404", description = "La sala no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public RoomResponse findById(@Parameter(description = "Id de la sala", example = "1") @PathVariable Long id) {
        return roomService.findById(id);
    }

    @PostMapping
    @Operation(summary = "Crear una sala", description = "Solo ADMIN. El nombre es único dentro de la sede (RN-11).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Sala creada"),
            @ApiResponse(responseCode = "404", description = "La sede o algún equipamiento no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-11: ya existe una sala con ese nombre en la sede",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<RoomResponse> create(@Valid @RequestBody RoomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(roomService.create(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar una sala", description = "Solo ADMIN. Reemplaza también su equipamiento.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sala actualizada"),
            @ApiResponse(responseCode = "404", description = "La sala, la sede o algún equipamiento no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-11: nombre repetido en la sede",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public RoomResponse update(@Parameter(description = "Id de la sala", example = "1") @PathVariable Long id,
                               @Valid @RequestBody RoomRequest request) {
        return roomService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar una sala", description = "Solo ADMIN. No se puede eliminar una sala con reservas (RN-12).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sala eliminada (sin cuerpo)"),
            @ApiResponse(responseCode = "404", description = "La sala no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-12: la sala tiene reservas",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Id de la sala", example = "1") @PathVariable Long id) {
        roomService.delete(id);
        return ResponseEntity.ok().build();
    }
}
