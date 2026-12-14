package com.coworkhub.business.service;

import com.coworkhub.business.dto.catalog.RoomDtos.RoomRequest;
import com.coworkhub.business.dto.catalog.RoomDtos.RoomResponse;

import java.util.List;

public interface RoomService {

    /** Lista las salas; si {@code locationId} no es nulo, solo las de esa sede. */
    List<RoomResponse> findAll(Long locationId);

    RoomResponse findById(Long id);

    RoomResponse create(RoomRequest request);

    RoomResponse update(Long id, RoomRequest request);

    void delete(Long id);
}
