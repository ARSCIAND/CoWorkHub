package com.coworkhub.business.service.support;

import com.coworkhub.persistence.entity.Booking;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Regla para el cobro de cancelaciones. */
public interface CancellationPolicy {

    /**
     * Calcula el cargo por cancelar la reserva en el instante {@code now}.
     *
     * @throws com.coworkhub.business.exception.BusinessRuleException si ya no se puede cancelar
     */
    BigDecimal calculateFee(Booking booking, LocalDateTime now);
}
