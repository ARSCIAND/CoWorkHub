package com.coworkhub.business.service.impl;

import com.coworkhub.business.dto.booking.BookingDtos.BookingCreateRequest;
import com.coworkhub.business.dto.booking.BookingDtos.BookingResponse;
import com.coworkhub.business.dto.booking.BookingDtos.BookingServiceRequest;
import com.coworkhub.business.exception.BusinessRuleException;
import com.coworkhub.business.service.support.PlanUsageCalculator;
import com.coworkhub.business.service.support.UniformCancellationPolicy;
import com.coworkhub.persistence.entity.AdditionalService;
import com.coworkhub.persistence.entity.Booking;
import com.coworkhub.persistence.entity.BookingStatus;
import com.coworkhub.persistence.entity.Location;
import com.coworkhub.persistence.entity.Member;
import com.coworkhub.persistence.entity.MemberStatus;
import com.coworkhub.persistence.entity.MembershipPlan;
import com.coworkhub.persistence.entity.Room;
import com.coworkhub.persistence.repository.AdditionalServiceRepository;
import com.coworkhub.persistence.repository.BookingRepository;
import com.coworkhub.persistence.repository.MemberRepository;
import com.coworkhub.persistence.repository.RoomRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

/**
 * Reglas de negocio de las reservas con la hora fija gracias al {@link Clock} inyectado
 * (la pista del enunciado: no llamar a LocalDateTime.now() para poder probar RN-03 y RN-08).
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BookingServiceImplTest {

    /** "Ahora" en todas las pruebas: lunes 3 de junio de 2030, 08:00. */
    private static final LocalDateTime NOW = LocalDateTime.of(2030, 6, 3, 8, 0);
    private static final Clock CLOCK = Clock.fixed(NOW.toInstant(ZoneOffset.UTC), ZoneId.of("UTC"));
    private static final LocalDateTime TOMORROW_10 = NOW.plusDays(1).withHour(10);

    @Mock private BookingRepository bookingRepository;
    @Mock private MemberRepository memberRepository;
    @Mock private RoomRepository roomRepository;
    @Mock private AdditionalServiceRepository serviceRepository;

    private BookingServiceImpl service;
    private Member member;
    private Room room;

    @BeforeEach
    void setUp() {
        PlanUsageCalculator calculator = new PlanUsageCalculator(bookingRepository);
        service = new BookingServiceImpl(bookingRepository, memberRepository, roomRepository, serviceRepository,
                calculator, new UniformCancellationPolicy(), CLOCK);

        MembershipPlan plan = new MembershipPlan();
        plan.setId(1L);
        plan.setName("Básico");
        plan.setIncludedHoursPerMonth(0);
        plan.setOverageDiscount(new BigDecimal("10"));
        plan.setMaxActiveBookings(2);

        member = new Member();
        member.setId(1L);
        member.setFullName("Ana Gómez");
        member.setStatus(MemberStatus.ACTIVE);
        member.setPlan(plan);

        Location location = new Location();
        location.setId(1L);
        location.setName("Sede Centro");
        location.setOpeningTime(LocalTime.of(7, 0));
        location.setClosingTime(LocalTime.of(21, 0));

        room = new Room();
        room.setId(1L);
        room.setName("Sala Andes");
        room.setCapacity(10);
        room.setHourlyRate(new BigDecimal("50000"));
        room.setActive(true);
        room.setLocation(location);

        when(memberRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(member));
        when(roomRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(room));
        when(bookingRepository.existsOverlap(anyLong(), any(), any(), any())).thenReturn(false);
        when(bookingRepository.countByMemberIdAndStatusInAndStartTimeAfter(anyLong(), any(), any())).thenReturn(0L);
        when(bookingRepository.findConsumingHours(anyLong(), any(), any())).thenReturn(List.of());
        when(bookingRepository.saveAndFlush(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private static BookingCreateRequest request(LocalDateTime start, LocalDateTime end, int attendees,
                                                List<BookingServiceRequest> services) {
        return new BookingCreateRequest(1L, 1L, start, end, attendees, services);
    }

    private void assertRule(BookingCreateRequest request, String code) {
        assertThatThrownBy(() -> service.create(1L, request))
                .isInstanceOf(BusinessRuleException.class)
                .extracting("code").isEqualTo(code);
    }

    private static AdditionalService additional(long id, String price) {
        AdditionalService s = new AdditionalService();
        s.setId(id);
        s.setName("Servicio " + id);
        s.setUnitPrice(new BigDecimal(price));
        return s;
    }

    @Test
    @DisplayName("Escenario 1: reservar con 2 servicios devuelve el costo calculado")
    void createsBookingWithServicesAndCost() {
        when(serviceRepository.findById(1L)).thenReturn(Optional.of(additional(1, "5000")));
        when(serviceRepository.findById(2L)).thenReturn(Optional.of(additional(2, "8000")));

        BookingResponse response = service.create(1L, request(TOMORROW_10, TOMORROW_10.plusHours(2), 4,
                List.of(new BookingServiceRequest(1L, 2), new BookingServiceRequest(2L, 1))));

        // Sala: 2 h × 50.000 × 0,90 = 90.000 · Servicios: 2 × 5.000 + 8.000 = 18.000
        assertThat(response.status()).isEqualTo(BookingStatus.PENDING);
        assertThat(response.roomCost()).isEqualByComparingTo("90000");
        assertThat(response.servicesCost()).isEqualByComparingTo("18000");
        assertThat(response.totalCost()).isEqualByComparingTo("108000");
    }

    @Test
    @DisplayName("Escenario 2: un horario que se cruza responde RN-01")
    void overlapIsRejected() {
        when(bookingRepository.existsOverlap(eq(1L), any(), any(), any())).thenReturn(true);
        assertRule(request(TOMORROW_10, TOMORROW_10.plusHours(1), 2, null), "RN-01");
    }

    @Test
    @DisplayName("Escenario 4: 45 minutos no es múltiplo de 30 (RN-02)")
    void durationMustBeMultipleOf30() {
        assertRule(request(TOMORROW_10, TOMORROW_10.plusMinutes(45), 2, null), "RN-02");
    }

    @Test
    @DisplayName("Escenario 4: fuera del horario de la sede (RN-03)")
    void outsideLocationHours() {
        LocalDateTime start = TOMORROW_10.withHour(20);
        assertRule(request(start, start.plusHours(2), 2, null), "RN-03");
    }

    @Test
    @DisplayName("Menos de 1 h de anticipación (RN-03)")
    void needsOneHourInAdvance() {
        LocalDateTime start = NOW.plusMinutes(30);
        assertRule(request(start, start.plusHours(1), 2, null), "RN-03");
    }

    @Test
    @DisplayName("Más asistentes que la capacidad o sala inactiva (RN-04)")
    void roomCapacityAndActive() {
        assertRule(request(TOMORROW_10, TOMORROW_10.plusHours(1), 11, null), "RN-04");
        room.setActive(false);
        assertRule(request(TOMORROW_10, TOMORROW_10.plusHours(1), 2, null), "RN-04");
    }

    @Test
    @DisplayName("Un miembro suspendido no reserva (RN-05)")
    void suspendedMemberCannotBook() {
        member.setStatus(MemberStatus.SUSPENDED);
        assertRule(request(TOMORROW_10, TOMORROW_10.plusHours(1), 2, null), "RN-05");
    }

    @Test
    @DisplayName("No se supera el tope de reservas activas del plan (RN-06)")
    void maxActiveBookings() {
        when(bookingRepository.countByMemberIdAndStatusInAndStartTimeAfter(anyLong(), any(), any())).thenReturn(2L);
        assertRule(request(TOMORROW_10, TOMORROW_10.plusHours(1), 2, null), "RN-06");
    }

    @Test
    @DisplayName("Escenario 8: confirmar una reserva cancelada responde RN-09")
    void cannotConfirmCancelledBooking() {
        Booking cancelled = new Booking();
        cancelled.setId(9L);
        cancelled.setStatus(BookingStatus.CANCELLED);
        when(bookingRepository.findWithDetailsById(9L)).thenReturn(Optional.of(cancelled));

        assertThatThrownBy(() -> service.confirm(9L))
                .isInstanceOf(BusinessRuleException.class)
                .extracting("code").isEqualTo("RN-09");
    }

    @Test
    @DisplayName("Escenario 6: cancelar con 5 h cobra el 50 % de la sala y el total queda en el cargo")
    void cancelWithLateFee() {
        Booking booking = new Booking();
        booking.setId(5L);
        booking.setMember(member);
        booking.setRoom(room);
        booking.setStartTime(NOW.plusHours(5));
        booking.setEndTime(NOW.plusHours(6));
        booking.setAttendees(2);
        booking.setStatus(BookingStatus.CONFIRMED);
        booking.setRoomCost(new BigDecimal("45000.00"));
        booking.setTotalCost(new BigDecimal("45000.00"));
        when(bookingRepository.findWithDetailsById(5L)).thenReturn(Optional.of(booking));

        BookingResponse response = service.cancel(5L);

        assertThat(response.status()).isEqualTo(BookingStatus.CANCELLED);
        assertThat(response.cancellationFee()).isEqualByComparingTo("22500");
        assertThat(response.totalCost()).isEqualByComparingTo("22500");
    }
}
