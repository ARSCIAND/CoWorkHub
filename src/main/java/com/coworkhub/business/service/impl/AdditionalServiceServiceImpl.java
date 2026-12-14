package com.coworkhub.business.service.impl;

import com.coworkhub.business.dto.catalog.AdditionalServiceDtos.AdditionalServiceRequest;
import com.coworkhub.business.dto.catalog.AdditionalServiceDtos.AdditionalServiceResponse;
import com.coworkhub.business.exception.BusinessRuleException;
import com.coworkhub.business.exception.BusinessRules;
import com.coworkhub.business.exception.ResourceNotFoundException;
import com.coworkhub.business.service.AdditionalServiceService;
import com.coworkhub.persistence.entity.AdditionalService;
import com.coworkhub.persistence.repository.AdditionalServiceRepository;
import com.coworkhub.persistence.repository.BookingItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class AdditionalServiceServiceImpl implements AdditionalServiceService {

    private final AdditionalServiceRepository serviceRepository;
    private final BookingItemRepository bookingItemRepository;

    public AdditionalServiceServiceImpl(AdditionalServiceRepository serviceRepository,
                                        BookingItemRepository bookingItemRepository) {
        this.serviceRepository = serviceRepository;
        this.bookingItemRepository = bookingItemRepository;
    }

    @Override
    public List<AdditionalServiceResponse> findAll() {
        return serviceRepository.findAllByOrderByIdAsc().stream()
                .map(AdditionalServiceResponse::fromEntity)
                .toList();
    }

    @Override
    public AdditionalServiceResponse findById(Long id) {
        return AdditionalServiceResponse.fromEntity(getService(id));
    }

    @Override
    @Transactional
    public AdditionalServiceResponse create(AdditionalServiceRequest request) {
        String name = request.name().trim();
        if (serviceRepository.existsByNameIgnoreCase(name)) {
            throw duplicated(name);
        }
        AdditionalService service = new AdditionalService();
        service.setName(name);
        service.setUnitPrice(request.unitPrice());
        return AdditionalServiceResponse.fromEntity(serviceRepository.save(service));
    }

    @Override
    @Transactional
    public AdditionalServiceResponse update(Long id, AdditionalServiceRequest request) {
        AdditionalService service = getService(id);
        String name = request.name().trim();
        if (serviceRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw duplicated(name);
        }
        // Cambiar el precio no altera las reservas existentes: cada item guarda su appliedUnitPrice.
        service.setName(name);
        service.setUnitPrice(request.unitPrice());
        return AdditionalServiceResponse.fromEntity(service);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        AdditionalService service = getService(id);
        if (bookingItemRepository.existsByServiceId(id)) {
            throw new BusinessRuleException(BusinessRules.RN_12_IN_USE,
                    "No se puede eliminar el servicio '" + service.getName() + "' porque se usó en reservas");
        }
        serviceRepository.delete(service);
    }

    private AdditionalService getService(Long id) {
        return serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("El servicio adicional", id));
    }

    private static BusinessRuleException duplicated(String name) {
        return new BusinessRuleException(BusinessRules.RN_11_UNIQUE,
                "Ya existe un servicio adicional llamado '" + name + "'");
    }
}
