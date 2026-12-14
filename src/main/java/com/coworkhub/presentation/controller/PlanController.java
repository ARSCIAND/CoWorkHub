package com.coworkhub.presentation.controller;

import com.coworkhub.business.dto.catalog.PlanDtos.PlanRequest;
import com.coworkhub.business.dto.catalog.PlanDtos.PlanResponse;
import com.coworkhub.business.service.MembershipPlanService;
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
@RequestMapping("/api/planes")
@Tag(name = "Planes", description = "Catálogo de planes de membresía (RF-01). Lectura: autenticado. Escritura: solo ADMIN")
public class PlanController {

    private final MembershipPlanService planService;

    public PlanController(MembershipPlanService planService) {
        this.planService = planService;
    }

    @GetMapping
    @Operation(summary = "Listar planes")
    public List<PlanResponse> findAll() {
        return planService.findAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar un plan")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Plan encontrado"),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public PlanResponse findById(@Parameter(description = "Id del plan", example = "1") @PathVariable Long id) {
        return planService.findById(id);
    }

    @PostMapping
    @Operation(summary = "Crear un plan", description = "Solo ADMIN. El nombre es único (RN-11).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Plan creado"),
            @ApiResponse(responseCode = "409", description = "RN-11: nombre repetido",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<PlanResponse> create(@Valid @RequestBody PlanRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(planService.create(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar un plan", description = "Solo ADMIN.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Plan actualizado"),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-11: nombre repetido",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public PlanResponse update(@Parameter(description = "Id del plan", example = "1") @PathVariable Long id,
                               @Valid @RequestBody PlanRequest request) {
        return planService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar un plan", description = "Solo ADMIN. No se puede eliminar un plan con miembros (RN-12).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Eliminado (sin cuerpo)"),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-12: el plan tiene miembros",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Id del plan", example = "1") @PathVariable Long id) {
        planService.delete(id);
        return ResponseEntity.ok().build();
    }
}
