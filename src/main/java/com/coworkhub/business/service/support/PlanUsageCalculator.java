package com.coworkhub.business.service.support;

import com.coworkhub.persistence.entity.Booking;
import com.coworkhub.persistence.entity.MembershipPlan;
import com.coworkhub.persistence.entity.Room;
import com.coworkhub.persistence.repository.BookingRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.List;

/**
 * Calcula las horas que consume un miembro de su plan y el costo de la sala (RN-07).
 * Las horas se asignan al mes en que empieza la reserva.
 */
@Component
public class PlanUsageCalculator {

    private static final BigDecimal SIXTY = BigDecimal.valueOf(60);
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final BookingRepository bookingRepository;

    public PlanUsageCalculator(BookingRepository bookingRepository) {
        this.bookingRepository = bookingRepository;
    }

    /** Reservas del miembro que consumen horas del plan en el mes. */
    public List<Booking> consumingBookings(Long memberId, YearMonth month) {
        return bookingRepository.findConsumingHours(memberId,
                month.atDay(1).atStartOfDay(), month.plusMonths(1).atDay(1).atStartOfDay());
    }

    /** Minutos que el miembro ya consumió en el mes. */
    public long usedMinutes(Long memberId, YearMonth month) {
        return consumingBookings(memberId, month).stream()
                .mapToLong(Booking::durationMinutes)
                .sum();
    }

    /**
     * RN-07: las horas que el plan incluye en el mes no se cobran; las excedentes valen
     * {@code hourlyRate × (1 − overageDiscount/100)}.
     *
     * @param usedMinutesBefore minutos que el miembro ya había consumido en el mes
     * @param durationMinutes   duración de la nueva reserva
     */
    public BigDecimal roomCost(Room room, MembershipPlan plan, long usedMinutesBefore, long durationMinutes) {
        long overage = overageMinutes(plan, usedMinutesBefore, durationMinutes);
        if (overage == 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal discountFactor = BigDecimal.ONE.subtract(plan.getOverageDiscount().divide(HUNDRED, 6, RoundingMode.HALF_UP));
        return room.getHourlyRate()
                .multiply(BigDecimal.valueOf(overage))
                .multiply(discountFactor)
                .divide(SIXTY, 2, RoundingMode.HALF_UP);
    }

    /** Minutos de la nueva reserva que ya no caben en las horas incluidas del plan. */
    public long overageMinutes(MembershipPlan plan, long usedMinutesBefore, long durationMinutes) {
        long included = plan.getIncludedHoursPerMonth() * 60L;
        long remaining = Math.max(0, included - usedMinutesBefore);
        return Math.max(0, durationMinutes - remaining);
    }

    public static BigDecimal toHours(long minutes) {
        BigDecimal hours = BigDecimal.valueOf(minutes).divide(SIXTY, 2, RoundingMode.HALF_UP).stripTrailingZeros();
        // stripTrailingZeros convierte 10 en 1E+1; se fuerza escala >= 0 para que el JSON muestre 10.
        return hours.scale() < 0 ? hours.setScale(0, RoundingMode.UNNECESSARY) : hours;
    }
}
