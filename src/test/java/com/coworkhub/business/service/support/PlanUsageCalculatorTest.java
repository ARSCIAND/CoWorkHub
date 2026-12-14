package com.coworkhub.business.service.support;

import com.coworkhub.persistence.entity.MembershipPlan;
import com.coworkhub.persistence.entity.Room;
import com.coworkhub.persistence.repository.BookingRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

/** RN-07: las horas incluidas no se cobran; las excedentes valen hourlyRate × (1 − overageDiscount). */
class PlanUsageCalculatorTest {

    private final PlanUsageCalculator calculator = new PlanUsageCalculator(mock(BookingRepository.class));

    private static MembershipPlan plan(int includedHours, String discountPercent) {
        MembershipPlan plan = new MembershipPlan();
        plan.setName("Plan de prueba");
        plan.setIncludedHoursPerMonth(includedHours);
        plan.setOverageDiscount(new BigDecimal(discountPercent));
        plan.setMaxActiveBookings(3);
        return plan;
    }

    private static Room room(String hourlyRate) {
        Room room = new Room();
        room.setName("Sala de prueba");
        room.setHourlyRate(new BigDecimal(hourlyRate));
        return room;
    }

    @Test
    @DisplayName("Dentro de las horas incluidas la sala no se cobra")
    void includedHoursAreFree() {
        assertThat(calculator.roomCost(room("50000"), plan(10, "10"), 0, 120)).isEqualByComparingTo("0");
    }

    @Test
    @DisplayName("Sin horas disponibles se cobra todo con el descuento del plan")
    void overageWithDiscount() {
        // 2 h × 50.000 × (1 − 0,10) = 90.000
        assertThat(calculator.roomCost(room("50000"), plan(10, "10"), 600, 120)).isEqualByComparingTo("90000.00");
    }

    @Test
    @DisplayName("Si la reserva cruza el límite solo se cobra la parte excedente")
    void onlyTheOverageIsCharged() {
        // Quedan 30 min incluidos de una reserva de 90 min: se cobran 60 min con 20 % de descuento
        assertThat(calculator.overageMinutes(plan(10, "20"), 570, 90)).isEqualTo(60);
        assertThat(calculator.roomCost(room("30000"), plan(10, "20"), 570, 90)).isEqualByComparingTo("24000.00");
    }

    @Test
    @DisplayName("Las horas se muestran sin ceros de más")
    void hoursFormatting() {
        assertThat(PlanUsageCalculator.toHours(600)).hasToString("10");
        assertThat(PlanUsageCalculator.toHours(90)).hasToString("1.5");
    }
}
