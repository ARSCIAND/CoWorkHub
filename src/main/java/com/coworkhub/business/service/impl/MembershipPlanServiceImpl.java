package com.coworkhub.business.service.impl;

import com.coworkhub.business.dto.catalog.PlanDtos.PlanRequest;
import com.coworkhub.business.dto.catalog.PlanDtos.PlanResponse;
import com.coworkhub.business.exception.BusinessRuleException;
import com.coworkhub.business.exception.BusinessRules;
import com.coworkhub.business.exception.ResourceNotFoundException;
import com.coworkhub.business.service.MembershipPlanService;
import com.coworkhub.persistence.entity.MembershipPlan;
import com.coworkhub.persistence.repository.MemberRepository;
import com.coworkhub.persistence.repository.MembershipPlanRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class MembershipPlanServiceImpl implements MembershipPlanService {

    private final MembershipPlanRepository planRepository;
    private final MemberRepository memberRepository;

    public MembershipPlanServiceImpl(MembershipPlanRepository planRepository, MemberRepository memberRepository) {
        this.planRepository = planRepository;
        this.memberRepository = memberRepository;
    }

    @Override
    public List<PlanResponse> findAll() {
        return planRepository.findAllByOrderByIdAsc().stream()
                .map(PlanResponse::fromEntity)
                .toList();
    }

    @Override
    public PlanResponse findById(Long id) {
        return PlanResponse.fromEntity(getPlan(id));
    }

    @Override
    @Transactional
    public PlanResponse create(PlanRequest request) {
        String name = request.name().trim();
        if (planRepository.existsByNameIgnoreCase(name)) {
            throw duplicated(name);
        }
        MembershipPlan plan = new MembershipPlan();
        apply(plan, request);
        return PlanResponse.fromEntity(planRepository.save(plan));
    }

    @Override
    @Transactional
    public PlanResponse update(Long id, PlanRequest request) {
        MembershipPlan plan = getPlan(id);
        String name = request.name().trim();
        if (planRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw duplicated(name);
        }
        apply(plan, request);
        return PlanResponse.fromEntity(plan);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        MembershipPlan plan = getPlan(id);
        if (memberRepository.existsByPlanId(id)) {
            throw new BusinessRuleException(BusinessRules.RN_12_IN_USE,
                    "No se puede eliminar el plan '" + plan.getName() + "' porque tiene miembros");
        }
        planRepository.delete(plan);
    }

    private MembershipPlan getPlan(Long id) {
        return planRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("El plan", id));
    }

    private static void apply(MembershipPlan plan, PlanRequest request) {
        plan.setName(request.name().trim());
        plan.setIncludedHoursPerMonth(request.includedHoursPerMonth());
        plan.setOverageDiscount(request.overageDiscount());
        plan.setMaxActiveBookings(request.maxActiveBookings());
    }

    private static BusinessRuleException duplicated(String name) {
        return new BusinessRuleException(BusinessRules.RN_11_UNIQUE, "Ya existe un plan llamado '" + name + "'");
    }
}
