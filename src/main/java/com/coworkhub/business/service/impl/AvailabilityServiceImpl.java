package com.coworkhub.business.service.impl;

import com.coworkhub.business.dto.catalog.RoomDtos.RoomResponse;
import com.coworkhub.business.exception.InvalidRequestException;
import com.coworkhub.business.exception.ResourceNotFoundException;
import com.coworkhub.business.service.AvailabilityService;
import com.coworkhub.persistence.entity.BookingStatus;
import com.coworkhub.persistence.entity.Equipment;
import com.coworkhub.persistence.entity.Location;
import com.coworkhub.persistence.entity.Room;
import com.coworkhub.persistence.repository.BookingRepository;
import com.coworkhub.persistence.repository.LocationRepository;
import com.coworkhub.persistence.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class AvailabilityServiceImpl implements AvailabilityService {

    private final LocationRepository locationRepository;
    private final RoomRepository roomRepository;
    private final BookingRepository bookingRepository;

    public AvailabilityServiceImpl(LocationRepository locationRepository, RoomRepository roomRepository,
                                   BookingRepository bookingRepository) {
        this.locationRepository = locationRepository;
        this.roomRepository = roomRepository;
        this.bookingRepository = bookingRepository;
    }

    @Override
    public List<RoomResponse> findAvailableRooms(Long locationId, LocalDate date, LocalTime from, LocalTime to,
                                                 Integer minCapacity, List<Long> equipmentIds) {
        if (!from.isBefore(to)) {
            throw new InvalidRequestException("horaInicio debe ser anterior a horaFin");
        }
        if (minCapacity != null && minCapacity < 1) {
            throw new InvalidRequestException("capacidadMinima debe ser al menos 1");
        }
        Location location = locationRepository.findById(locationId)
                .orElseThrow(() -> new ResourceNotFoundException("La sede", locationId));

        // Fuera del horario de la sede no hay nada que reservar (RN-03).
        if (from.isBefore(location.getOpeningTime()) || to.isAfter(location.getClosingTime())) {
            return List.of();
        }

        LocalDateTime start = date.atTime(from);
        LocalDateTime end = date.atTime(to);
        Set<Long> busy = new HashSet<>(bookingRepository.findBusyRoomIds(locationId, start, end, BookingStatus.ACTIVE));
        Set<Long> required = equipmentIds == null ? Set.of() : new HashSet<>(equipmentIds);
        int capacity = minCapacity == null ? 1 : minCapacity;

        return roomRepository.findByLocationIdAndActiveTrueAndCapacityGreaterThanEqualOrderByIdAsc(locationId, capacity)
                .stream()
                .filter(room -> !busy.contains(room.getId()))
                .filter(room -> hasEquipment(room, required))
                .map(RoomResponse::fromEntity)
                .toList();
    }

    private static boolean hasEquipment(Room room, Set<Long> required) {
        if (required.isEmpty()) {
            return true;
        }
        Set<Long> owned = room.getEquipment().stream().map(Equipment::getId).collect(Collectors.toSet());
        return owned.containsAll(required);
    }
}
