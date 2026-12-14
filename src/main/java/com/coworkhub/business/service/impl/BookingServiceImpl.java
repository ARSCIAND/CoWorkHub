package com.coworkhub.business.service.impl;

import com.coworkhub.business.dto.booking.BookingDtos.BookingCreateRequest;
import com.coworkhub.business.dto.booking.BookingDtos.BookingResponse;
import com.coworkhub.business.dto.booking.BookingDtos.BookingServiceRequest;
import com.coworkhub.business.exception.BusinessRuleException;
import com.coworkhub.business.exception.BusinessRules;
import com.coworkhub.business.exception.ResourceNotFoundException;
import com.coworkhub.business.service.BookingService;
import com.coworkhub.business.service.support.CancellationPolicy;
import com.coworkhub.business.service.support.PlanUsageCalculator;
import com.coworkhub.business.service.support.UniformCancellationPolicy;
import com.coworkhub.persistence.entity.AdditionalService;
import com.coworkhub.persistence.entity.Booking;
import com.coworkhub.persistence.entity.BookingItem;
import com.coworkhub.persistence.entity.BookingStatus;
import com.coworkhub.persistence.entity.Location;
import com.coworkhub.persistence.entity.Member;
import com.coworkhub.persistence.entity.MemberStatus;
import com.coworkhub.persistence.entity.Room;
import com.coworkhub.persistence.repository.AdditionalServiceRepository;
import com.coworkhub.persistence.repository.BookingRepository;
import com.coworkhub.persistence.repository.MemberRepository;
import com.coworkhub.persistence.repository.RoomRepository;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

@Service
@Transactional(readOnly = true)
public class BookingServiceImpl implements BookingService {

    private static final long MIN_MINUTES = 30;
    private static final long MAX_MINUTES = 8 * 60;
    private static final long SLOT_MINUTES = 30;
    private static final Duration MIN_ADVANCE = Duration.ofHours(1);

    private final BookingRepository bookingRepository;
    private final MemberRepository memberRepository;
    private final RoomRepository roomRepository;
    private final AdditionalServiceRepository serviceRepository;
    private final PlanUsageCalculator usageCalculator;
    private final CancellationPolicy cancellationPolicy;
    private final Clock clock;

    public BookingServiceImpl(BookingRepository bookingRepository, MemberRepository memberRepository,
                              RoomRepository roomRepository, AdditionalServiceRepository serviceRepository,
                              PlanUsageCalculator usageCalculator,
                              @Qualifier(UniformCancellationPolicy.BEAN_NAME) CancellationPolicy cancellationPolicy,
                              Clock clock) {
        this.bookingRepository = bookingRepository;
        this.memberRepository = memberRepository;
        this.roomRepository = roomRepository;
        this.serviceRepository = serviceRepository;
        this.usageCalculator = usageCalculator;
        this.cancellationPolicy = cancellationPolicy;
        this.clock = clock;
    }

    /**
     * Para evitar reservas duplicadas cuando llegan dos solicitudes al mismo tiempo (RN-01), revisar el cruce
     * y después guardar no alcanza: se bloquean las filas del miembro y de la sala ({@code SELECT ... FOR UPDATE})
     * y se trabaja en READ_COMMITTED, así la segunda solicitud espera y luego ve la reserva ya guardada.
     */
    @Override
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BookingResponse create(Long memberId, BookingCreateRequest request) {
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDateTime start = request.startTime();
        LocalDateTime end = request.endTime();

        Member member = memberRepository.findByIdForUpdate(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("El miembro", memberId));
        Room room = roomRepository.findByIdForUpdate(request.roomId())
                .orElseThrow(() -> new ResourceNotFoundException("La sala", request.roomId()));

        validateDuration(start, end);
        validateSchedule(room.getLocation(), start, end, now);
        validateRoom(room, request.attendees());
        validateMember(member, now);
        if (bookingRepository.existsOverlap(room.getId(), start, end, BookingStatus.ACTIVE)) {
            throw new BusinessRuleException(BusinessRules.RN_01_OVERLAP, "La sala ya está reservada en ese horario");
        }

        Booking booking = new Booking();
        booking.setMember(member);
        booking.setRoom(room);
        booking.setStartTime(start);
        booking.setEndTime(end);
        booking.setAttendees(request.attendees());
        booking.setStatus(BookingStatus.PENDING);
        if (request.services() != null) {
            request.services().forEach(s -> addOrIncrease(booking, s.serviceId(), s.quantity()));
        }

        long usedBefore = usageCalculator.usedMinutes(member.getId(), YearMonth.from(start));
        booking.setRoomCost(usageCalculator.roomCost(room, member.getPlan(), usedBefore, booking.durationMinutes()));
        recalculate(booking);

        return BookingResponse.fromEntity(bookingRepository.saveAndFlush(booking));
    }

    @Override
    public BookingResponse findById(Long id) {
        return BookingResponse.fromEntity(getBooking(id));
    }

    @Override
    public List<BookingResponse> search(Long memberId, Long roomId, LocalDate date, BookingStatus status) {
        Stream<Booking> bookings;
        if (memberId != null) {
            bookings = bookingRepository.findByMemberIdOrderByStartTimeDesc(memberId).stream()
                    .filter(b -> roomId == null || b.getRoom().getId().equals(roomId));
        } else if (roomId != null && date != null) {
            bookings = bookingRepository.findByRoomIdAndStartTimeGreaterThanEqualAndStartTimeLessThanOrderByStartTimeAsc(
                    roomId, date.atStartOfDay(), date.plusDays(1).atStartOfDay()).stream();
        } else if (roomId != null) {
            bookings = bookingRepository.findByRoomIdOrderByStartTimeDesc(roomId).stream();
        } else if (status != null) {
            bookings = bookingRepository.findByStatusOrderByStartTimeDesc(status).stream();
        } else {
            bookings = bookingRepository.findAllByOrderByStartTimeDesc().stream();
        }
        return bookings
                .filter(b -> date == null || b.getStartTime().toLocalDate().equals(date))
                .filter(b -> status == null || b.getStatus() == status)
                .map(BookingResponse::fromEntity)
                .toList();
    }

    @Override
    @Transactional
    public BookingResponse addService(Long bookingId, BookingServiceRequest request) {
        Booking booking = getBooking(bookingId);
        requirePendingForServices(booking);
        addOrIncrease(booking, request.serviceId(), request.quantity());
        recalculate(booking);
        return BookingResponse.fromEntity(bookingRepository.saveAndFlush(booking));
    }

    @Override
    @Transactional
    public BookingResponse removeService(Long bookingId, Long serviceId) {
        Booking booking = getBooking(bookingId);
        requirePendingForServices(booking);
        BookingItem item = booking.findItemByServiceId(serviceId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "La reserva " + bookingId + " no tiene el servicio con id " + serviceId));
        booking.removeItem(item);
        recalculate(booking);
        return BookingResponse.fromEntity(bookingRepository.saveAndFlush(booking));
    }

    @Override
    @Transactional
    public BookingResponse confirm(Long id) {
        Booking booking = getBooking(id);
        transition(booking, BookingStatus.CONFIRMED);
        return BookingResponse.fromEntity(bookingRepository.saveAndFlush(booking));
    }

    @Override
    @Transactional
    public BookingResponse cancel(Long id) {
        Booking booking = getBooking(id);
        requireTransition(booking, BookingStatus.CANCELLED);
        BigDecimal fee = cancellationPolicy.calculateFee(booking, LocalDateTime.now(clock));
        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancellationFee(fee);
        // Lo que se cobra de una reserva cancelada es solo el cargo por cancelación.
        booking.setTotalCost(fee);
        return BookingResponse.fromEntity(bookingRepository.saveAndFlush(booking));
    }

    @Override
    @Transactional
    public BookingResponse complete(Long id) {
        Booking booking = getBooking(id);
        transition(booking, BookingStatus.COMPLETED);
        return BookingResponse.fromEntity(bookingRepository.saveAndFlush(booking));
    }

    @Override
    public Optional<Long> findOwnerId(Long bookingId) {
        return bookingRepository.findMemberIdById(bookingId);
    }

    // ---------------------------------------------------------------- reglas

    /** RN-02: entre 30 min y 8 h, en múltiplos de 30 min, y empieza y termina el mismo día. */
    private static void validateDuration(LocalDateTime start, LocalDateTime end) {
        if (!start.isBefore(end)) {
            throw new BusinessRuleException(BusinessRules.RN_02_DURATION, "La hora de fin debe ser posterior a la de inicio");
        }
        if (!start.toLocalDate().equals(end.toLocalDate())) {
            throw new BusinessRuleException(BusinessRules.RN_02_DURATION, "La reserva debe empezar y terminar el mismo día");
        }
        long minutes = Duration.between(start, end).toMinutes();
        if (minutes < MIN_MINUTES || minutes > MAX_MINUTES || minutes % SLOT_MINUTES != 0) {
            throw new BusinessRuleException(BusinessRules.RN_02_DURATION,
                    "La reserva debe durar entre 30 minutos y 8 horas, en múltiplos de 30 minutos (pediste " + minutes + " min)");
        }
    }

    /** RN-03: dentro del horario de la sede, en el futuro y con al menos 1 h de anticipación. */
    private static void validateSchedule(Location location, LocalDateTime start, LocalDateTime end, LocalDateTime now) {
        if (start.toLocalTime().isBefore(location.getOpeningTime()) || end.toLocalTime().isAfter(location.getClosingTime())) {
            throw new BusinessRuleException(BusinessRules.RN_03_SCHEDULE,
                    "La reserva debe estar dentro del horario de la sede (" + location.getOpeningTime()
                            + " a " + location.getClosingTime() + ")");
        }
        if (start.isBefore(now.plus(MIN_ADVANCE))) {
            throw new BusinessRuleException(BusinessRules.RN_03_SCHEDULE,
                    "La reserva debe ser futura y hacerse con al menos 1 hora de anticipación");
        }
    }

    /** RN-04: sala activa y asistentes dentro de su capacidad. */
    private static void validateRoom(Room room, int attendees) {
        if (!room.isActive()) {
            throw new BusinessRuleException(BusinessRules.RN_04_ROOM, "La sala '" + room.getName() + "' no está activa");
        }
        if (attendees > room.getCapacity()) {
            throw new BusinessRuleException(BusinessRules.RN_04_ROOM,
                    "La sala '" + room.getName() + "' admite máximo " + room.getCapacity() + " personas");
        }
    }

    /** RN-05 (miembro activo) y RN-06 (tope de reservas activas futuras del plan). */
    private void validateMember(Member member, LocalDateTime now) {
        if (member.getStatus() != MemberStatus.ACTIVE) {
            throw new BusinessRuleException(BusinessRules.RN_05_MEMBER_ACTIVE,
                    "El miembro " + member.getFullName() + " está suspendido y no puede reservar");
        }
        long active = bookingRepository.countByMemberIdAndStatusInAndStartTimeAfter(member.getId(), BookingStatus.ACTIVE, now);
        int max = member.getPlan().getMaxActiveBookings();
        if (active >= max) {
            throw new BusinessRuleException(BusinessRules.RN_06_MAX_ACTIVE,
                    "El plan " + member.getPlan().getName() + " permite máximo " + max + " reservas activas futuras");
        }
    }

    /** RN-10: los servicios solo cambian mientras la reserva está PENDING. */
    private static void requirePendingForServices(Booking booking) {
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new BusinessRuleException(BusinessRules.RN_10_SERVICES,
                    "Los servicios solo se pueden cambiar mientras la reserva está PENDING (estado actual: "
                            + booking.getStatus() + ")");
        }
    }

    /** RN-09: transiciones de estado permitidas. */
    private static void requireTransition(Booking booking, BookingStatus target) {
        if (!booking.getStatus().canTransitionTo(target)) {
            throw new BusinessRuleException(BusinessRules.RN_09_STATUS,
                    "No se puede pasar una reserva de " + booking.getStatus() + " a " + target);
        }
    }

    private static void transition(Booking booking, BookingStatus target) {
        requireTransition(booking, target);
        booking.setStatus(target);
    }

    // ---------------------------------------------------------------- costos

    /** Agrega el servicio con el precio vigente; si ya estaba, suma la cantidad y conserva su precio aplicado. */
    private void addOrIncrease(Booking booking, Long serviceId, int quantity) {
        Optional<BookingItem> existing = booking.findItemByServiceId(serviceId);
        if (existing.isPresent()) {
            existing.get().setQuantity(existing.get().getQuantity() + quantity);
            return;
        }
        AdditionalService service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResourceNotFoundException("El servicio adicional", serviceId));
        BookingItem item = new BookingItem();
        item.setService(service);
        item.setQuantity(quantity);
        item.setAppliedUnitPrice(service.getUnitPrice());
        booking.addItem(item);
    }

    /** RN-07: los servicios suman {@code quantity × appliedUnitPrice}; el total es sala + servicios. */
    private static void recalculate(Booking booking) {
        BigDecimal services = booking.getItems().stream()
                .map(BookingItem::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        booking.setServicesCost(services);
        booking.setTotalCost(booking.getRoomCost().add(services));
    }

    private Booking getBooking(Long id) {
        return bookingRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("La reserva", id));
    }
}
