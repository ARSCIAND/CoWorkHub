package com.coworkhub.presentation.controller;

import com.coworkhub.business.dto.booking.BookingDtos.BookingCreateRequest;
import com.coworkhub.business.dto.booking.BookingDtos.BookingResponse;
import com.coworkhub.business.dto.booking.BookingDtos.BookingServiceRequest;
import com.coworkhub.business.exception.InvalidRequestException;
import com.coworkhub.business.service.BookingService;
import com.coworkhub.persistence.entity.BookingStatus;
import com.coworkhub.presentation.error.ErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.coworkhub.security.AuthenticatedUser;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reservas")
@Tag(name = "Reservas", description = "Reservas de salas (RF-04 a RF-09). ADMIN y RECEPTIONIST gestionan todas; un MEMBER solo las suyas")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    @Operation(summary = "Crear una reserva",
            description = "Aplica RN-01 a RN-07 y devuelve el costo calculado. Un MEMBER solo reserva a su nombre.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Reserva creada con su costo"),
            @ApiResponse(responseCode = "400", description = "Datos faltantes o inválidos",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "403", description = "Un MEMBER intentó reservar a nombre de otro",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "El miembro, la sala o un servicio no existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "Se viola una regla de negocio (RN-01 a RN-06)",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class),
                            examples = {
                                    @ExampleObject(name = "RN-01", value = "{\"error\": \"La sala ya está reservada en ese horario\", \"codigo\": \"RN-01\", \"timestamp\": \"2030-06-03T13:00:00Z\"}"),
                                    @ExampleObject(name = "RN-02", value = "{\"error\": \"La reserva debe durar entre 30 minutos y 8 horas, en múltiplos de 30 minutos (pediste 45 min)\", \"codigo\": \"RN-02\", \"timestamp\": \"2030-06-03T13:00:00Z\"}")
                            }))
    })
    @PreAuthorize("@ownership.canBookFor(authentication, #request.memberId())")
    public ResponseEntity<BookingResponse> create(@Valid @RequestBody BookingCreateRequest request,
                                                  @Parameter(hidden = true) @AuthenticationPrincipal AuthenticatedUser user) {
        // Un MEMBER reserva siempre a su nombre; los empleados deben indicar el miembro.
        Long memberId = user.isMember() ? user.memberId() : request.memberId();
        if (memberId == null) {
            throw new InvalidRequestException("memberId es obligatorio cuando reserva un ADMIN o RECEPTIONIST");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.create(memberId, request));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar una reserva", description = "ADMIN, RECEPTIONIST, o el MEMBER dueño.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Reserva encontrada"),
            @ApiResponse(responseCode = "403", description = "La reserva es de otro miembro",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "No existe",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @PreAuthorize("@ownership.canAccessBooking(authentication, #id)")
    public BookingResponse findById(@Parameter(description = "Id de la reserva", example = "1") @PathVariable Long id) {
        return bookingService.findById(id);
    }

    @GetMapping
    @Operation(summary = "Listar reservas",
            description = "Filtros: ?miembroId= | ?salaId=&fecha= | ?estado=. Un MEMBER debe enviar su propio miembroId.")
    @ApiResponse(responseCode = "200", description = "Reservas que cumplen el filtro")
    @PreAuthorize("@ownership.canListBookings(authentication, #memberId)")
    public List<BookingResponse> search(
            @Parameter(description = "Id del miembro", example = "1")
            @RequestParam(name = "miembroId", required = false) Long memberId,
            @Parameter(description = "Id de la sala", example = "1")
            @RequestParam(name = "salaId", required = false) Long roomId,
            @Parameter(description = "Fecha de inicio (yyyy-MM-dd)", example = "2030-06-03")
            @RequestParam(name = "fecha", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Parameter(description = "Estado", example = "PENDING")
            @RequestParam(name = "estado", required = false) BookingStatus status) {
        return bookingService.search(memberId, roomId, date, status);
    }

    @PostMapping("/{id}/servicios")
    @Operation(summary = "Agregar un servicio", description = "Solo con la reserva PENDING (RN-10). Recalcula el costo.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Servicio agregado y costo recalculado"),
            @ApiResponse(responseCode = "409", description = "RN-10: la reserva no está PENDING",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @PreAuthorize("@ownership.canAccessBooking(authentication, #id)")
    public BookingResponse addService(@Parameter(description = "Id de la reserva", example = "3") @PathVariable Long id,
                                      @Valid @RequestBody BookingServiceRequest request) {
        return bookingService.addService(id, request);
    }

    @DeleteMapping("/{id}/servicios/{servicioId}")
    @Operation(summary = "Quitar un servicio", description = "Solo con la reserva PENDING (RN-10). Recalcula el costo.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Servicio quitado; devuelve la reserva con el costo recalculado"),
            @ApiResponse(responseCode = "404", description = "La reserva no tiene ese servicio",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "RN-10: la reserva no está PENDING",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @PreAuthorize("@ownership.canAccessBooking(authentication, #id)")
    public BookingResponse removeService(@Parameter(description = "Id de la reserva", example = "3") @PathVariable Long id,
                                         @Parameter(description = "Id del servicio", example = "2") @PathVariable("servicioId") Long serviceId) {
        return bookingService.removeService(id, serviceId);
    }

    @PostMapping("/{id}/confirmar")
    @Operation(summary = "Confirmar una reserva", description = "ADMIN, RECEPTIONIST. Solo PENDING → CONFIRMED (RN-09).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Reserva confirmada"),
            @ApiResponse(responseCode = "409", description = "RN-09: transición no permitida",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPTIONIST')")
    public BookingResponse confirm(@Parameter(description = "Id de la reserva", example = "3") @PathVariable Long id) {
        return bookingService.confirm(id);
    }

    @PostMapping("/{id}/cancelar")
    @Operation(summary = "Cancelar una reserva",
            description = "RN-08: con 24 h o más, sin cargo; entre 24 h y 2 h, 50 % del costo de la sala; con menos de 2 h o ya empezada, 409.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Reserva cancelada; cancellationFee es el cargo"),
            @ApiResponse(responseCode = "409", description = "RN-08 o RN-09: ya no se puede cancelar",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @PreAuthorize("@ownership.canAccessBooking(authentication, #id)")
    public BookingResponse cancel(@Parameter(description = "Id de la reserva", example = "11") @PathVariable Long id) {
        return bookingService.cancel(id);
    }

    @PostMapping("/{id}/completar")
    @Operation(summary = "Completar una reserva", description = "ADMIN, RECEPTIONIST. Solo CONFIRMED → COMPLETED (RN-09).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Reserva completada"),
            @ApiResponse(responseCode = "409", description = "RN-09: transición no permitida",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPTIONIST')")
    public BookingResponse complete(@Parameter(description = "Id de la reserva", example = "1") @PathVariable Long id) {
        return bookingService.complete(id);
    }
}
