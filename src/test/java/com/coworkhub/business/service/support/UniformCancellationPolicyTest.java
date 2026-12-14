package com.coworkhub.business.service.support;

import com.coworkhub.business.exception.BusinessRuleException;
import com.coworkhub.persistence.entity.Booking;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** RN-08: regla uniforme de cancelación (escenarios 5, 6 y 7). */
class UniformCancellationPolicyTest {

    private static final LocalDateTime NOW = LocalDateTime.of(2030, 6, 3, 8, 0);

    private final UniformCancellationPolicy policy = new UniformCancellationPolicy();

    private static Booking bookingStartingIn(long hours, String roomCost) {
        Booking booking = new Booking();
        booking.setStartTime(NOW.plusHours(hours));
        booking.setEndTime(NOW.plusHours(hours + 1));
        booking.setRoomCost(new BigDecimal(roomCost));
        return booking;
    }

    @Test
    @DisplayName("Escenario 5: con 30 h de anticipación no hay cargo")
    void freeWithMoreThan24Hours() {
        assertThat(policy.calculateFee(bookingStartingIn(30, "50000.00"), NOW)).isEqualByComparingTo("0");
    }

    @Test
    @DisplayName("Con exactamente 24 h tampoco hay cargo")
    void freeWithExactly24Hours() {
        assertThat(policy.calculateFee(bookingStartingIn(24, "50000.00"), NOW)).isEqualByComparingTo("0");
    }

    @Test
    @DisplayName("Escenario 6: con 5 h de anticipación se cobra el 50 % de la sala")
    void halfFeeBetween24And2Hours() {
        assertThat(policy.calculateFee(bookingStartingIn(5, "50000.00"), NOW)).isEqualByComparingTo("25000.00");
    }

    @Test
    @DisplayName("Escenario 7: con 1 h de anticipación no se puede cancelar (RN-08)")
    void cannotCancelWithLessThan2Hours() {
        assertThatThrownBy(() -> policy.calculateFee(bookingStartingIn(1, "50000.00"), NOW))
                .isInstanceOf(BusinessRuleException.class)
                .extracting("code").isEqualTo("RN-08");
    }

    @Test
    @DisplayName("Una reserva que ya empezó no se puede cancelar")
    void cannotCancelStartedBooking() {
        assertThatThrownBy(() -> policy.calculateFee(bookingStartingIn(-1, "50000.00"), NOW))
                .isInstanceOf(BusinessRuleException.class);
    }
}
