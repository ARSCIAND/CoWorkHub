package com.coworkhub.persistence.repository;

import com.coworkhub.persistence.entity.Room;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Long> {

    /** Listado con sede y equipamiento en una sola consulta (sin N+1). */
    @EntityGraph(attributePaths = {"location", "equipment"})
    List<Room> findAllByOrderByIdAsc();

    @EntityGraph(attributePaths = {"location", "equipment"})
    List<Room> findByLocationIdOrderByIdAsc(Long locationId);

    @EntityGraph(attributePaths = {"location", "equipment"})
    Optional<Room> findWithDetailsById(Long id);

    /** Salas activas de una sede con capacidad suficiente (RF-03). */
    @EntityGraph(attributePaths = {"location", "equipment"})
    List<Room> findByLocationIdAndActiveTrueAndCapacityGreaterThanEqualOrderByIdAsc(Long locationId, Integer capacity);

    boolean existsByLocationId(Long locationId);

    boolean existsByEquipmentId(Long equipmentId);

    boolean existsByLocationIdAndNameIgnoreCase(Long locationId, String name);

    boolean existsByLocationIdAndNameIgnoreCaseAndIdNot(Long locationId, String name, Long id);

    /**
     * Bloquea la fila de la sala ({@code SELECT ... FOR UPDATE}) durante la transacción. Dos reservas
     * simultáneas para la misma sala quedan en fila: la segunda revisa el cruce de horarios cuando la
     * primera ya se guardó (RN-01).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Room r join fetch r.location where r.id = :id")
    Optional<Room> findByIdForUpdate(@Param("id") Long id);
}
