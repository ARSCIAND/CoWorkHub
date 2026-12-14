package com.coworkhub.security;

import com.coworkhub.business.service.BookingService;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.util.Objects;

/**
 * Reglas de "dueño del recurso" que usan las anotaciones {@code @PreAuthorize("@ownership...")}.
 * ADMIN y RECEPTIONIST pasan siempre; un MEMBER solo sobre sus propios datos (si no, 403).
 */
@Component("ownership")
public class OwnershipChecker {

    private final BookingService bookingService;

    public OwnershipChecker(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    /** Datos o consumo de un miembro. */
    public boolean canAccessMember(Authentication authentication, Long memberId) {
        AuthenticatedUser user = user(authentication);
        return user != null && (!user.isMember() || Objects.equals(user.memberId(), memberId));
    }

    /** Una reserva concreta. Si la reserva no existe se deja pasar para que el servicio responda 404. */
    public boolean canAccessBooking(Authentication authentication, Long bookingId) {
        AuthenticatedUser user = user(authentication);
        if (user == null) {
            return false;
        }
        if (!user.isMember()) {
            return true;
        }
        return bookingService.findOwnerId(bookingId)
                .map(ownerId -> ownerId.equals(user.memberId()))
                .orElse(true);
    }

    /** Listado de reservas: un MEMBER debe filtrar por su propio miembroId. */
    public boolean canListBookings(Authentication authentication, Long memberId) {
        AuthenticatedUser user = user(authentication);
        return user != null && (!user.isMember() || (memberId != null && memberId.equals(user.memberId())));
    }

    /** Crear una reserva: un MEMBER solo a su nombre (puede omitir memberId). */
    public boolean canBookFor(Authentication authentication, Long memberId) {
        AuthenticatedUser user = user(authentication);
        return user != null && (!user.isMember() || memberId == null || memberId.equals(user.memberId()));
    }

    private static AuthenticatedUser user(Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser user) {
            return user;
        }
        return null;
    }
}
