package com.coworkhub.persistence.entity;

import java.util.EnumSet;
import java.util.Set;

/**
 * Estado de una reserva. Transiciones válidas (RN-09):
 * {@code PENDING -> CONFIRMED -> COMPLETED} y {@code PENDING/CONFIRMED -> CANCELLED}.
 */
public enum BookingStatus {
    PENDING,
    CONFIRMED,
    COMPLETED,
    CANCELLED;

    /** Estados que ocupan la sala (RN-01) y cuentan como reservas activas (RN-06). */
    public static final Set<BookingStatus> ACTIVE = EnumSet.of(PENDING, CONFIRMED);

    public boolean canTransitionTo(BookingStatus target) {
        return switch (this) {
            case PENDING -> target == CONFIRMED || target == CANCELLED;
            case CONFIRMED -> target == COMPLETED || target == CANCELLED;
            case COMPLETED, CANCELLED -> false;
        };
    }
}
