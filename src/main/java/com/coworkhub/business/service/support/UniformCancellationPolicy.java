package com.coworkhub.business.service.support;

import com.coworkhub.business.exception.BusinessRuleException;
import com.coworkhub.business.exception.BusinessRules;
import com.coworkhub.persistence.entity.Booking;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;

/**
 * RN-08, la misma regla para todos los miembros:
 * <ul>
 *   <li>24 h o más de anticipación: sin cargo y se devuelven las horas.</li>
 *   <li>Entre 24 h y 2 h: se cobra el 50 % del costo de la sala.</li>
 *   <li>Menos de 2 h, o si ya empezó: no se puede cancelar.</li>
 * </ul>
 */
@Component(UniformCancellationPolicy.BEAN_NAME)
public class UniformCancellationPolicy implements CancellationPolicy {

    public static final String BEAN_NAME = "uniformCancellationPolicy";

    private static final Duration FREE_NOTICE = Duration.ofHours(24);
    private static final Duration MIN_NOTICE = Duration.ofHours(2);
    private static final BigDecimal LATE_FEE_RATE = new BigDecimal("0.50");

    @Override
    public BigDecimal calculateFee(Booking booking, LocalDateTime now) {
        Duration notice = Duration.between(now, booking.getStartTime());
        if (notice.compareTo(MIN_NOTICE) < 0) {
            throw new BusinessRuleException(BusinessRules.RN_08_CANCELLATION,
                    "La reserva ya no se puede cancelar: faltan menos de 2 horas para que empiece o ya empezó");
        }
        if (notice.compareTo(FREE_NOTICE) >= 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return booking.getRoomCost().multiply(LATE_FEE_RATE).setScale(2, RoundingMode.HALF_UP);
    }
}
