package com.coworkhub.persistence.repository;

import com.coworkhub.persistence.entity.Booking;
import com.coworkhub.persistence.entity.BookingStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    // Los @EntityGraph cargan sala, sede, miembro y servicios en la misma consulta (sin N+1).

    @EntityGraph(attributePaths = {"room", "room.location", "member", "items", "items.service"})
    Optional<Booking> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"room", "room.location", "member", "items", "items.service"})
    List<Booking> findAllByOrderByStartTimeDesc();

    @EntityGraph(attributePaths = {"room", "room.location", "member", "items", "items.service"})
    List<Booking> findByMemberIdOrderByStartTimeDesc(Long memberId);

    @EntityGraph(attributePaths = {"room", "room.location", "member", "items", "items.service"})
    List<Booking> findByRoomIdOrderByStartTimeDesc(Long roomId);

    @EntityGraph(attributePaths = {"room", "room.location", "member", "items", "items.service"})
    List<Booking> findByRoomIdAndStartTimeGreaterThanEqualAndStartTimeLessThanOrderByStartTimeAsc(
            Long roomId, LocalDateTime from, LocalDateTime to);

    @EntityGraph(attributePaths = {"room", "room.location", "member", "items", "items.service"})
    List<Booking> findByStatusOrderByStartTimeDesc(BookingStatus status);

    /** RN-01: ¿hay otra reserva activa de la sala que se cruce con [start, end)? Si una termina justo cuando empieza la otra, no se cruzan. */
    @Query("""
            select count(b) > 0 from Booking b
            where b.room.id = :roomId
              and b.status in :statuses
              and b.startTime < :end
              and b.endTime > :start
            """)
    boolean existsOverlap(@Param("roomId") Long roomId,
                          @Param("start") LocalDateTime start,
                          @Param("end") LocalDateTime end,
                          @Param("statuses") Collection<BookingStatus> statuses);

    /** Salas de una sede ocupadas en el rango (RF-03). */
    @Query("""
            select distinct b.room.id from Booking b
            where b.room.location.id = :locationId
              and b.status in :statuses
              and b.startTime < :end
              and b.endTime > :start
            """)
    List<Long> findBusyRoomIds(@Param("locationId") Long locationId,
                               @Param("start") LocalDateTime start,
                               @Param("end") LocalDateTime end,
                               @Param("statuses") Collection<BookingStatus> statuses);

    /** RN-06: reservas activas futuras de un miembro. */
    long countByMemberIdAndStatusInAndStartTimeAfter(Long memberId, Collection<BookingStatus> statuses, LocalDateTime now);

    /**
     * Reservas que consumen horas del plan en un mes: las activas o completadas y las canceladas
     * con cargo (con 24 h o más de anticipación se devuelven las horas, RN-08).
     */
    @Query("""
            select b from Booking b
            where b.member.id = :memberId
              and b.startTime >= :from
              and b.startTime < :to
              and (b.status <> com.coworkhub.persistence.entity.BookingStatus.CANCELLED or b.cancellationFee > 0)
            """)
    List<Booking> findConsumingHours(@Param("memberId") Long memberId,
                                     @Param("from") LocalDateTime from,
                                     @Param("to") LocalDateTime to);

    /** Id del miembro dueño de la reserva (para validar permisos sin cargar la reserva completa). */
    @Query("select b.member.id from Booking b where b.id = :id")
    Optional<Long> findMemberIdById(@Param("id") Long id);

    boolean existsByRoomId(Long roomId);

    boolean existsByMemberId(Long memberId);
}
