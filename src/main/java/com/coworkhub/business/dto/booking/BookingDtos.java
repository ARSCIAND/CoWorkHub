package com.coworkhub.business.dto.booking;

import com.coworkhub.persistence.entity.Booking;
import com.coworkhub.persistence.entity.BookingItem;
import com.coworkhub.persistence.entity.BookingStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

/** DTOs de reservas. */
public final class BookingDtos {

    private BookingDtos() {
    }

    @Schema(name = "BookingCreateRequest", description = "Datos para crear una reserva")
    public record BookingCreateRequest(
            @Schema(description = "Id del miembro. Obligatorio para ADMIN y RECEPTIONIST; un MEMBER puede omitirlo (se usa el suyo)",
                    example = "3")
            Long memberId,

            @Schema(description = "Id de la sala", example = "1")
            @NotNull(message = "es obligatoria")
            Long roomId,

            @Schema(description = "Inicio (yyyy-MM-ddTHH:mm)", type = "string", example = "2030-06-03T09:00:00")
            @NotNull(message = "es obligatorio")
            LocalDateTime startTime,

            @Schema(description = "Fin (yyyy-MM-ddTHH:mm)", type = "string", example = "2030-06-03T10:00:00")
            @NotNull(message = "es obligatorio")
            LocalDateTime endTime,

            @Schema(description = "Número de asistentes", example = "4")
            @NotNull(message = "es obligatorio") @Min(value = 1, message = "debe ser al menos 1")
            Integer attendees,

            @Schema(description = "Servicios adicionales (opcional)")
            @Valid @Size(max = 20, message = "máximo 20 servicios")
            List<BookingServiceRequest> services) {
    }

    @Schema(name = "BookingServiceRequest", description = "Servicio adicional y cantidad")
    public record BookingServiceRequest(
            @Schema(description = "Id del servicio adicional", example = "1")
            @NotNull(message = "es obligatorio")
            Long serviceId,

            @Schema(description = "Cantidad", example = "2")
            @NotNull(message = "es obligatoria") @Min(value = 1, message = "debe ser al menos 1") @Max(value = 100, message = "máximo 100")
            Integer quantity) {
    }

    @Schema(name = "BookingItemResponse", description = "Servicio incluido en una reserva")
    public record BookingItemResponse(
            @Schema(example = "1") Long serviceId,
            @Schema(example = "Café ilimitado") String serviceName,
            @Schema(example = "2") Integer quantity,
            @Schema(description = "Precio vigente al agregarlo", example = "8000.00") BigDecimal appliedUnitPrice,
            @Schema(example = "16000.00") BigDecimal subtotal) {

        public static BookingItemResponse fromEntity(BookingItem i) {
            return new BookingItemResponse(i.getService().getId(), i.getService().getName(), i.getQuantity(),
                    i.getAppliedUnitPrice(), i.subtotal());
        }
    }

    @Schema(name = "BookingResponse", description = "Reserva con su detalle de costos")
    public record BookingResponse(
            @Schema(example = "16") Long id,
            @Schema(example = "3") Long memberId,
            @Schema(example = "Laura Méndez") String memberName,
            @Schema(example = "1") Long roomId,
            @Schema(example = "Sala Andes") String roomName,
            @Schema(example = "1") Long locationId,
            @Schema(example = "Sede Centro") String locationName,
            @Schema(type = "string", example = "2030-06-03T09:00:00") LocalDateTime startTime,
            @Schema(type = "string", example = "2030-06-03T10:00:00") LocalDateTime endTime,
            @Schema(example = "4") Integer attendees,
            @Schema(example = "PENDING") BookingStatus status,
            List<BookingItemResponse> items,
            @Schema(description = "Costo de la sala (solo horas excedentes del plan)", example = "0.00") BigDecimal roomCost,
            @Schema(description = "Costo de los servicios", example = "31000.00") BigDecimal servicesCost,
            @Schema(description = "Total a pagar; en una reserva cancelada es el cargo por cancelación", example = "31000.00") BigDecimal totalCost,
            @Schema(description = "Cargo por cancelación (RN-08)", example = "0.00") BigDecimal cancellationFee) {

        public static BookingResponse fromEntity(Booking b) {
            List<BookingItemResponse> items = b.getItems().stream()
                    .sorted(Comparator.comparing(i -> i.getService().getId()))
                    .map(BookingItemResponse::fromEntity)
                    .toList();
            return new BookingResponse(b.getId(), b.getMember().getId(), b.getMember().getFullName(),
                    b.getRoom().getId(), b.getRoom().getName(),
                    b.getRoom().getLocation().getId(), b.getRoom().getLocation().getName(),
                    b.getStartTime(), b.getEndTime(), b.getAttendees(), b.getStatus(), items,
                    b.getRoomCost(), b.getServicesCost(), b.getTotalCost(), b.getCancellationFee());
        }
    }
}
