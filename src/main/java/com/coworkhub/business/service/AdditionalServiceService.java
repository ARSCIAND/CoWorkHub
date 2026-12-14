package com.coworkhub.business.service;

import com.coworkhub.business.dto.catalog.AdditionalServiceDtos.AdditionalServiceRequest;
import com.coworkhub.business.dto.catalog.AdditionalServiceDtos.AdditionalServiceResponse;

import java.util.List;

/** Gestión del catálogo de servicios adicionales. */
public interface AdditionalServiceService {

    List<AdditionalServiceResponse> findAll();

    AdditionalServiceResponse findById(Long id);

    AdditionalServiceResponse create(AdditionalServiceRequest request);

    AdditionalServiceResponse update(Long id, AdditionalServiceRequest request);

    void delete(Long id);
}
