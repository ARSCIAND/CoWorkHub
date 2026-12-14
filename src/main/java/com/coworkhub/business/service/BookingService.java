package com.coworkhub.business.service;

import com.coworkhub.business.dto.booking.BookingDtos.BookingCreateRequest;
import com.coworkhub.business.dto.booking.BookingDtos.BookingResponse;
import com.coworkhub.business.dto.booking.BookingDtos.BookingServiceRequest;
import com.coworkhub.persistence.entity.BookingStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BookingService {

    /** Crea la reserva a nombre de {@code memberId}, aplicando RN-01 a RN-07, y devuelve el costo calculado (RF-04). */
    BookingResponse create(Long memberId, BookingCreateRequest request);

    BookingResponse findById(Long id);

    /** Lista reservas filtrando por miembro, sala, fecha y/o estado (todos opcionales) (RF-05). */
    List<BookingResponse> search(Long memberId, Long roomId, LocalDate date, BookingStatus status);

    /** Agrega un servicio a una reserva PENDING y recalcula el costo (RF-06, RN-10). */
    BookingResponse addService(Long bookingId, BookingServiceRequest request);

    /** Quita un servicio de una reserva PENDING y recalcula el costo (RF-06, RN-10). */
    BookingResponse removeService(Long bookingId, Long serviceId);

    BookingResponse confirm(Long id);

    /** Cancela aplicando RN-08 y devuelve la reserva con el cargo (RF-08). */
    BookingResponse cancel(Long id);

    BookingResponse complete(Long id);

    /** Id del miembro dueño de la reserva, si existe. */
    Optional<Long> findOwnerId(Long bookingId);
}
