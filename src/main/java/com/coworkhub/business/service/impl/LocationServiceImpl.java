package com.coworkhub.business.service.impl;

import com.coworkhub.business.dto.catalog.LocationDtos.LocationRequest;
import com.coworkhub.business.dto.catalog.LocationDtos.LocationResponse;
import com.coworkhub.business.exception.BusinessRuleException;
import com.coworkhub.business.exception.BusinessRules;
import com.coworkhub.business.exception.ResourceNotFoundException;
import com.coworkhub.business.service.LocationService;
import com.coworkhub.persistence.entity.Location;
import com.coworkhub.persistence.repository.LocationRepository;
import com.coworkhub.persistence.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class LocationServiceImpl implements LocationService {

    private final LocationRepository locationRepository;
    private final RoomRepository roomRepository;

    public LocationServiceImpl(LocationRepository locationRepository, RoomRepository roomRepository) {
        this.locationRepository = locationRepository;
        this.roomRepository = roomRepository;
    }

    @Override
    public List<LocationResponse> findAll() {
        return locationRepository.findAllByOrderByIdAsc().stream()
                .map(LocationResponse::fromEntity)
                .toList();
    }

    @Override
    public LocationResponse findById(Long id) {
        return LocationResponse.fromEntity(getLocation(id));
    }

    @Override
    @Transactional
    public LocationResponse create(LocationRequest request) {
        Location location = new Location();
        apply(location, request);
        return LocationResponse.fromEntity(locationRepository.save(location));
    }

    @Override
    @Transactional
    public LocationResponse update(Long id, LocationRequest request) {
        Location location = getLocation(id);
        apply(location, request);
        return LocationResponse.fromEntity(location);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Location location = getLocation(id);
        if (roomRepository.existsByLocationId(id)) {
            throw new BusinessRuleException(BusinessRules.RN_12_IN_USE,
                    "No se puede eliminar la sede '" + location.getName() + "' porque tiene salas");
        }
        locationRepository.delete(location);
    }

    private Location getLocation(Long id) {
        return locationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("La sede", id));
    }

    private static void apply(Location location, LocationRequest request) {
        location.setName(request.name().trim());
        location.setCity(request.city().trim());
        location.setAddress(request.address().trim());
        location.setOpeningTime(request.openingTime());
        location.setClosingTime(request.closingTime());
    }
}
