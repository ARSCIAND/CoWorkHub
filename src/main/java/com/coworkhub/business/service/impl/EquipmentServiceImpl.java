package com.coworkhub.business.service.impl;

import com.coworkhub.business.dto.catalog.EquipmentDtos.EquipmentRequest;
import com.coworkhub.business.dto.catalog.EquipmentDtos.EquipmentResponse;
import com.coworkhub.business.exception.BusinessRuleException;
import com.coworkhub.business.exception.BusinessRules;
import com.coworkhub.business.exception.ResourceNotFoundException;
import com.coworkhub.business.service.EquipmentService;
import com.coworkhub.persistence.entity.Equipment;
import com.coworkhub.persistence.repository.EquipmentRepository;
import com.coworkhub.persistence.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class EquipmentServiceImpl implements EquipmentService {

    private final EquipmentRepository equipmentRepository;
    private final RoomRepository roomRepository;

    public EquipmentServiceImpl(EquipmentRepository equipmentRepository, RoomRepository roomRepository) {
        this.equipmentRepository = equipmentRepository;
        this.roomRepository = roomRepository;
    }

    @Override
    public List<EquipmentResponse> findAll() {
        return equipmentRepository.findAllByOrderByIdAsc().stream()
                .map(EquipmentResponse::fromEntity)
                .toList();
    }

    @Override
    public EquipmentResponse findById(Long id) {
        return EquipmentResponse.fromEntity(getEquipment(id));
    }

    @Override
    @Transactional
    public EquipmentResponse create(EquipmentRequest request) {
        String name = request.name().trim();
        if (equipmentRepository.existsByNameIgnoreCase(name)) {
            throw duplicated(name);
        }
        Equipment equipment = new Equipment();
        equipment.setName(name);
        return EquipmentResponse.fromEntity(equipmentRepository.save(equipment));
    }

    @Override
    @Transactional
    public EquipmentResponse update(Long id, EquipmentRequest request) {
        Equipment equipment = getEquipment(id);
        String name = request.name().trim();
        if (equipmentRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw duplicated(name);
        }
        equipment.setName(name);
        return EquipmentResponse.fromEntity(equipment);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Equipment equipment = getEquipment(id);
        if (roomRepository.existsByEquipmentId(id)) {
            throw new BusinessRuleException(BusinessRules.RN_12_IN_USE,
                    "No se puede eliminar el equipamiento '" + equipment.getName() + "' porque está asignado a salas");
        }
        equipmentRepository.delete(equipment);
    }

    private Equipment getEquipment(Long id) {
        return equipmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("El equipamiento", id));
    }

    private static BusinessRuleException duplicated(String name) {
        return new BusinessRuleException(BusinessRules.RN_11_UNIQUE,
                "Ya existe un equipamiento llamado '" + name + "'");
    }
}
