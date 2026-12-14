package com.coworkhub.business.service.impl;

import com.coworkhub.business.dto.catalog.RoomDtos.RoomRequest;
import com.coworkhub.business.dto.catalog.RoomDtos.RoomResponse;
import com.coworkhub.business.exception.BusinessRuleException;
import com.coworkhub.business.exception.BusinessRules;
import com.coworkhub.business.exception.ResourceNotFoundException;
import com.coworkhub.business.service.RoomService;
import com.coworkhub.persistence.entity.Equipment;
import com.coworkhub.persistence.entity.Location;
import com.coworkhub.persistence.entity.Room;
import com.coworkhub.persistence.repository.BookingRepository;
import com.coworkhub.persistence.repository.EquipmentRepository;
import com.coworkhub.persistence.repository.LocationRepository;
import com.coworkhub.persistence.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class RoomServiceImpl implements RoomService {

    private final RoomRepository roomRepository;
    private final LocationRepository locationRepository;
    private final EquipmentRepository equipmentRepository;
    private final BookingRepository bookingRepository;

    public RoomServiceImpl(RoomRepository roomRepository, LocationRepository locationRepository,
                           EquipmentRepository equipmentRepository, BookingRepository bookingRepository) {
        this.roomRepository = roomRepository;
        this.locationRepository = locationRepository;
        this.equipmentRepository = equipmentRepository;
        this.bookingRepository = bookingRepository;
    }

    @Override
    public List<RoomResponse> findAll(Long locationId) {
        List<Room> rooms = (locationId == null)
                ? roomRepository.findAllByOrderByIdAsc()
                : roomRepository.findByLocationIdOrderByIdAsc(locationId);
        return rooms.stream().map(RoomResponse::fromEntity).toList();
    }

    @Override
    public RoomResponse findById(Long id) {
        return roomRepository.findWithDetailsById(id)
                .map(RoomResponse::fromEntity)
                .orElseThrow(() -> new ResourceNotFoundException("La sala", id));
    }

    @Override
    @Transactional
    public RoomResponse create(RoomRequest request) {
        Location location = getLocation(request.locationId());
        String name = request.name().trim();
        if (roomRepository.existsByLocationIdAndNameIgnoreCase(location.getId(), name)) {
            throw duplicated(name, location);
        }
        Room room = new Room();
        apply(room, request, location);
        return RoomResponse.fromEntity(roomRepository.save(room));
    }

    @Override
    @Transactional
    public RoomResponse update(Long id, RoomRequest request) {
        Room room = roomRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("La sala", id));
        Location location = getLocation(request.locationId());
        String name = request.name().trim();
        if (roomRepository.existsByLocationIdAndNameIgnoreCaseAndIdNot(location.getId(), name, id)) {
            throw duplicated(name, location);
        }
        apply(room, request, location);
        return RoomResponse.fromEntity(room);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("La sala", id));
        if (bookingRepository.existsByRoomId(id)) {
            throw new BusinessRuleException(BusinessRules.RN_12_IN_USE,
                    "No se puede eliminar la sala '" + room.getName() + "' porque tiene reservas");
        }
        roomRepository.delete(room);
    }

    private void apply(Room room, RoomRequest request, Location location) {
        room.setName(request.name().trim());
        room.setType(request.type());
        room.setCapacity(request.capacity());
        room.setHourlyRate(request.hourlyRate());
        room.setActive(request.active() == null || request.active());
        room.setLocation(location);
        room.setEquipment(resolveEquipment(request.equipmentIds()));
    }

    private Set<Equipment> resolveEquipment(Set<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return new LinkedHashSet<>();
        }
        List<Equipment> found = equipmentRepository.findAllById(ids);
        if (found.size() != ids.size()) {
            Set<Long> foundIds = found.stream().map(Equipment::getId).collect(Collectors.toSet());
            Set<Long> missing = new HashSet<>(ids);
            missing.removeAll(foundIds);
            throw new ResourceNotFoundException("No existe el equipamiento con id " + missing);
        }
        return new LinkedHashSet<>(found);
    }

    private Location getLocation(Long id) {
        return locationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("La sede", id));
    }

    private static BusinessRuleException duplicated(String name, Location location) {
        return new BusinessRuleException(BusinessRules.RN_11_UNIQUE,
                "Ya existe una sala llamada '" + name + "' en la sede '" + location.getName() + "'");
    }
}
