package com.coworkhub.business.service;

import com.coworkhub.business.dto.catalog.RoomDtos.RoomResponse;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public interface AvailabilityService {

    /**
     * Salas activas de una sede libres en la fecha y el rango horario (RF-03), con filtros opcionales
     * de capacidad mínima y equipamiento (la sala debe tener todo el equipamiento pedido).
     */
    List<RoomResponse> findAvailableRooms(Long locationId, LocalDate date, LocalTime from, LocalTime to,
                                          Integer minCapacity, List<Long> equipmentIds);
}
