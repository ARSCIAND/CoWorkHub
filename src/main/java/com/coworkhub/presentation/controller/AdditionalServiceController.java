package com.coworkhub.presentation.controller;

import com.coworkhub.business.dto.catalog.AdditionalServiceDtos.AdditionalServiceRequest;
import com.coworkhub.business.dto.catalog.AdditionalServiceDtos.AdditionalServiceResponse;
import com.coworkhub.business.service.AdditionalServiceService;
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
@RequestMapping("/api/servicios-adicionales")
@Tag(name = "Servicios adicionales", description = "Catálogo de servicios adicionales (RF-01). Lectura: autenticado. Escritura: solo ADMIN")
public class AdditionalServiceController {

    private final AdditionalServiceService additionalServiceService;

    public AdditionalServiceController(AdditionalServiceService additionalServiceService) {
        this.additionalServiceService = additionalServiceService;
    }

    @GetMapping
    @Operation(summary = "Listar servicios adicionales")
    public List<AdditionalServiceResponse> findAll() {
        return additionalServiceService.findAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar un servicio adicional")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Servicio encontrado"),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public AdditionalServiceResponse findById(@Parameter(description = "Id del servicio", example = "1") @PathVariable Long id) {
        return additionalServiceService.findById(id);
    }

    @PostMapping
    @Operation(summary = "Crear un servicio adicional", description = "Solo ADMIN. El nombre es único (RN-11).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Servicio creado"),
            @ApiResponse(responseCode = "409", description = "RN-11: nombre repetido",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<AdditionalServiceResponse> create(@Valid @RequestBody AdditionalServiceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(additionalServiceService.create(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar un servicio adicional",
            description = "Solo ADMIN. Cambiar el precio no altera las reservas existentes (guardan appliedUnitPrice).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Servicio actualizado"),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-11: nombre repetido",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public AdditionalServiceResponse update(@Parameter(description = "Id del servicio", example = "1") @PathVariable Long id,
                                            @Valid @RequestBody AdditionalServiceRequest request) {
        return additionalServiceService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar un servicio adicional", description = "Solo ADMIN. No se puede eliminar si se usó en reservas (RN-12).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Eliminado (sin cuerpo)"),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-12: se usó en reservas",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Id del servicio", example = "1") @PathVariable Long id) {
        additionalServiceService.delete(id);
        return ResponseEntity.ok().build();
    }
}
