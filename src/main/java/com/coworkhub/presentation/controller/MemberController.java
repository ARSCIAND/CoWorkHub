package com.coworkhub.presentation.controller;

import com.coworkhub.business.dto.member.MemberDtos.ConsumptionResponse;
import com.coworkhub.business.dto.member.MemberDtos.MemberCreateRequest;
import com.coworkhub.business.dto.member.MemberDtos.MemberResponse;
import com.coworkhub.business.dto.member.MemberDtos.MemberUpdateRequest;
import com.coworkhub.business.exception.InvalidRequestException;
import com.coworkhub.business.service.MemberService;
import com.coworkhub.persistence.entity.MemberStatus;
import com.coworkhub.presentation.error.ErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.List;

@RestController
@RequestMapping("/api/miembros")
@Tag(name = "Miembros", description = "Gestión de miembros y su consumo de horas (RF-02, RF-10). ADMIN y RECEPTIONIST; un MEMBER solo consulta sus propios datos")
public class MemberController {

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    @GetMapping
    @Operation(summary = "Listar miembros", description = "ADMIN, RECEPTIONIST. Filtros opcionales por nombre (contiene) y estado.")
    public List<MemberResponse> search(
            @Parameter(description = "Parte del nombre", example = "ana")
            @RequestParam(name = "nombre", required = false) String name,
            @Parameter(description = "Estado del miembro", example = "SUSPENDED")
            @RequestParam(name = "estado", required = false) MemberStatus status) {
        return memberService.search(name, status);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar un miembro", description = "ADMIN, RECEPTIONIST, o el MEMBER dueño de esos datos.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Miembro encontrado"),
            @ApiResponse(responseCode = "403", description = "Un MEMBER pidió los datos de otro miembro",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @PreAuthorize("@ownership.canAccessMember(authentication, #id)")
    public MemberResponse findById(@Parameter(description = "Id del miembro", example = "1") @PathVariable Long id) {
        return memberService.findById(id);
    }

    @PostMapping
    @Operation(summary = "Registrar un miembro y su usuario",
            description = "ADMIN, RECEPTIONIST. Crea a la vez el Member y su UserAccount con rol MEMBER. Documento, email y usuario son únicos (RN-11).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Miembro registrado"),
            @ApiResponse(responseCode = "404", description = "El plan no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-11: documento, email o usuario repetido",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MemberResponse> create(@Valid @RequestBody MemberCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(memberService.create(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar nombre, email y plan", description = "ADMIN, RECEPTIONIST.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Miembro actualizado"),
            @ApiResponse(responseCode = "404", description = "El miembro o el plan no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-11: email repetido",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public MemberResponse update(@Parameter(description = "Id del miembro", example = "1") @PathVariable Long id,
                                 @Valid @RequestBody MemberUpdateRequest request) {
        return memberService.update(id, request);
    }

    @PatchMapping("/{id}/suspender")
    @Operation(summary = "Suspender un miembro", description = "ADMIN, RECEPTIONIST. Un miembro suspendido no puede reservar (RN-05).")
    @ApiResponse(responseCode = "200", description = "Miembro suspendido")
    public MemberResponse suspend(@Parameter(description = "Id del miembro", example = "1") @PathVariable Long id) {
        return memberService.changeStatus(id, MemberStatus.SUSPENDED);
    }

    @PatchMapping("/{id}/activar")
    @Operation(summary = "Reactivar un miembro", description = "ADMIN, RECEPTIONIST.")
    @ApiResponse(responseCode = "200", description = "Miembro activo")
    public MemberResponse activate(@Parameter(description = "Id del miembro", example = "4") @PathVariable Long id) {
        return memberService.changeStatus(id, MemberStatus.ACTIVE);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar un miembro", description = "ADMIN, RECEPTIONIST. Elimina también su cuenta. No se puede si tiene reservas (RN-12).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Eliminado (sin cuerpo)"),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-12: el miembro tiene reservas",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> delete(@Parameter(description = "Id del miembro", example = "1") @PathVariable Long id) {
        memberService.delete(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}/consumo")
    @Operation(summary = "Consumo de horas del mes",
            description = "ADMIN, RECEPTIONIST, o el MEMBER dueño. Horas incluidas, usadas, restantes y excedentes. Sin ?mes= usa el mes actual.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Consumo del mes"),
            @ApiResponse(responseCode = "400", description = "El mes no tiene formato yyyy-MM",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "403", description = "Un MEMBER pidió el consumo de otro miembro",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @PreAuthorize("@ownership.canAccessMember(authentication, #id)")
    public ConsumptionResponse consumption(
            @Parameter(description = "Id del miembro", example = "1") @PathVariable Long id,
            @Parameter(description = "Mes en formato yyyy-MM", example = "2026-12")
            @RequestParam(name = "mes", required = false) String month) {
        return memberService.consumption(id, parseMonth(month));
    }

    private static YearMonth parseMonth(String month) {
        if (month == null || month.isBlank()) {
            return null;
        }
        try {
            return YearMonth.parse(month.trim());
        } catch (DateTimeParseException e) {
            throw new InvalidRequestException("El parámetro mes debe tener el formato yyyy-MM (por ejemplo 2026-12)");
        }
    }
}
