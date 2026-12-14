package com.coworkhub.business.service.impl;

import com.coworkhub.business.dto.member.MemberDtos.ConsumptionResponse;
import com.coworkhub.business.dto.member.MemberDtos.MemberCreateRequest;
import com.coworkhub.business.dto.member.MemberDtos.MemberResponse;
import com.coworkhub.business.dto.member.MemberDtos.MemberUpdateRequest;
import com.coworkhub.business.exception.BusinessRuleException;
import com.coworkhub.business.exception.BusinessRules;
import com.coworkhub.business.exception.ResourceNotFoundException;
import com.coworkhub.business.service.MemberService;
import com.coworkhub.business.service.support.PlanUsageCalculator;
import com.coworkhub.persistence.entity.Booking;
import com.coworkhub.persistence.entity.Member;
import com.coworkhub.persistence.entity.MemberStatus;
import com.coworkhub.persistence.entity.MembershipPlan;
import com.coworkhub.persistence.entity.Role;
import com.coworkhub.persistence.entity.UserAccount;
import com.coworkhub.persistence.repository.BookingRepository;
import com.coworkhub.persistence.repository.MemberRepository;
import com.coworkhub.persistence.repository.MembershipPlanRepository;
import com.coworkhub.persistence.repository.UserAccountRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.YearMonth;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class MemberServiceImpl implements MemberService {

    private final MemberRepository memberRepository;
    private final MembershipPlanRepository planRepository;
    private final UserAccountRepository userAccountRepository;
    private final BookingRepository bookingRepository;
    private final PlanUsageCalculator usageCalculator;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public MemberServiceImpl(MemberRepository memberRepository, MembershipPlanRepository planRepository,
                             UserAccountRepository userAccountRepository, BookingRepository bookingRepository,
                             PlanUsageCalculator usageCalculator, PasswordEncoder passwordEncoder, Clock clock) {
        this.memberRepository = memberRepository;
        this.planRepository = planRepository;
        this.userAccountRepository = userAccountRepository;
        this.bookingRepository = bookingRepository;
        this.usageCalculator = usageCalculator;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Override
    public List<MemberResponse> search(String name, MemberStatus status) {
        String filter = (name == null || name.isBlank()) ? null : name.trim();
        return memberRepository.search(filter, status).stream()
                .map(MemberResponse::fromEntity)
                .toList();
    }

    @Override
    public MemberResponse findById(Long id) {
        return MemberResponse.fromEntity(getMember(id));
    }

    @Override
    @Transactional
    public MemberResponse create(MemberCreateRequest request) {
        String document = request.documentNumber().trim();
        String email = request.email().trim().toLowerCase();
        String username = request.username().trim();
        if (memberRepository.existsByDocumentNumber(document)) {
            throw duplicated("un miembro con el documento " + document);
        }
        if (memberRepository.existsByEmailIgnoreCase(email)) {
            throw duplicated("un miembro con el email " + email);
        }
        if (userAccountRepository.existsByUsernameIgnoreCase(username)) {
            throw duplicated("un usuario llamado '" + username + "'");
        }

        Member member = new Member();
        member.setDocumentNumber(document);
        member.setFullName(request.fullName().trim());
        member.setEmail(email);
        member.setStatus(MemberStatus.ACTIVE);
        member.setPlan(getPlan(request.planId()));

        UserAccount account = new UserAccount();
        account.setUsername(username);
        account.setPassword(passwordEncoder.encode(request.password()));
        account.setRole(Role.MEMBER);
        member.attachAccount(account);

        // La cuenta se guarda en cascada con el miembro.
        return MemberResponse.fromEntity(memberRepository.save(member));
    }

    @Override
    @Transactional
    public MemberResponse update(Long id, MemberUpdateRequest request) {
        Member member = getMember(id);
        String email = request.email().trim().toLowerCase();
        if (memberRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw duplicated("un miembro con el email " + email);
        }
        member.setFullName(request.fullName().trim());
        member.setEmail(email);
        member.setPlan(getPlan(request.planId()));
        return MemberResponse.fromEntity(member);
    }

    @Override
    @Transactional
    public MemberResponse changeStatus(Long id, MemberStatus status) {
        Member member = getMember(id);
        member.setStatus(status);
        return MemberResponse.fromEntity(member);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Member member = getMember(id);
        if (bookingRepository.existsByMemberId(id)) {
            throw new BusinessRuleException(BusinessRules.RN_12_IN_USE,
                    "No se puede eliminar a " + member.getFullName() + " porque tiene reservas; puede suspenderlo");
        }
        // La cuenta de usuario se elimina en cascada (orphanRemoval).
        memberRepository.delete(member);
    }

    @Override
    public ConsumptionResponse consumption(Long id, YearMonth month) {
        Member member = getMember(id);
        YearMonth target = month != null ? month : YearMonth.now(clock);
        List<Booking> bookings = usageCalculator.consumingBookings(id, target);
        long usedMinutes = bookings.stream().mapToLong(Booking::durationMinutes).sum();
        long includedMinutes = member.getPlan().getIncludedHoursPerMonth() * 60L;

        return new ConsumptionResponse(
                member.getId(),
                member.getFullName(),
                target.toString(),
                member.getPlan().getName(),
                PlanUsageCalculator.toHours(includedMinutes),
                PlanUsageCalculator.toHours(usedMinutes),
                PlanUsageCalculator.toHours(Math.max(0, includedMinutes - usedMinutes)),
                PlanUsageCalculator.toHours(Math.max(0, usedMinutes - includedMinutes)),
                bookings.size());
    }

    private Member getMember(Long id) {
        return memberRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("El miembro", id));
    }

    private MembershipPlan getPlan(Long planId) {
        return planRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("El plan", planId));
    }

    private static BusinessRuleException duplicated(String what) {
        return new BusinessRuleException(BusinessRules.RN_11_UNIQUE, "Ya existe " + what);
    }
}
