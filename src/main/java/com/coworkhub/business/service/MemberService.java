package com.coworkhub.business.service;

import com.coworkhub.business.dto.member.MemberDtos.ConsumptionResponse;
import com.coworkhub.business.dto.member.MemberDtos.MemberCreateRequest;
import com.coworkhub.business.dto.member.MemberDtos.MemberResponse;
import com.coworkhub.business.dto.member.MemberDtos.MemberUpdateRequest;
import com.coworkhub.persistence.entity.MemberStatus;

import java.time.YearMonth;
import java.util.List;

public interface MemberService {

    /** Lista los miembros, con filtros opcionales por nombre (contiene) y estado. */
    List<MemberResponse> search(String name, MemberStatus status);

    MemberResponse findById(Long id);

    /** Registra el miembro y su cuenta de usuario con rol MEMBER (RF-02). */
    MemberResponse create(MemberCreateRequest request);

    MemberResponse update(Long id, MemberUpdateRequest request);

    MemberResponse changeStatus(Long id, MemberStatus status);

    void delete(Long id);

    /** Consumo de horas del mes (RF-10). Si {@code month} es nulo, el mes actual. */
    ConsumptionResponse consumption(Long id, YearMonth month);
}
