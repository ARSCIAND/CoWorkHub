package com.coworkhub.presentation.controller;

import com.coworkhub.business.dto.catalog.EquipmentDtos.EquipmentRequest;
import com.coworkhub.business.dto.catalog.EquipmentDtos.EquipmentResponse;
import com.coworkhub.business.service.EquipmentService;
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
@RequestMapping("/api/equipamientos")
@Tag(name = "Equipamiento", description = "Catálogo de equipamiento (RF-01). Lectura: autenticado. Escritura: solo ADMIN")
public class EquipmentController {

    private final EquipmentService equipmentService;

    public EquipmentController(EquipmentService equipmentService) {
        this.equipmentService = equipmentService;
    }

    @GetMapping
    @Operation(summary = "Listar equipamiento")
    public List<EquipmentResponse> findAll() {
        return equipmentService.findAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar un equipamiento")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Equipamiento encontrado"),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public EquipmentResponse findById(@Parameter(description = "Id del equipamiento", example = "1") @PathVariable Long id) {
        return equipmentService.findById(id);
    }

    @PostMapping
    @Operation(summary = "Crear un equipamiento", description = "Solo ADMIN. El nombre es único (RN-11).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Equipamiento creado"),
            @ApiResponse(responseCode = "409", description = "RN-11: nombre repetido",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<EquipmentResponse> create(@Valid @RequestBody EquipmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(equipmentService.create(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar un equipamiento", description = "Solo ADMIN.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Equipamiento actualizado"),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-11: nombre repetido",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public EquipmentResponse update(@Parameter(description = "Id del equipamiento", example = "1") @PathVariable Long id,
                                    @Valid @RequestBody EquipmentRequest request) {
        return equipmentService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar un equipamiento", description = "Solo ADMIN. No se puede eliminar si alguna sala lo tiene (RN-12).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Eliminado (sin cuerpo)"),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-12: está asignado a salas",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Id del equipamiento", example = "1") @PathVariable Long id) {
        equipmentService.delete(id);
        return ResponseEntity.ok().build();
    }
}
