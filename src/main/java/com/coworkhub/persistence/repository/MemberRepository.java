package com.coworkhub.persistence.repository;

import com.coworkhub.persistence.entity.Member;
import com.coworkhub.persistence.entity.MemberStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MemberRepository extends JpaRepository<Member, Long> {

    /** Listado con filtros opcionales por nombre y estado; trae plan y cuenta en la misma consulta. */
    @Query("""
            select m from Member m
              join fetch m.plan
              left join fetch m.account
            where (:name is null or lower(m.fullName) like lower(concat('%', :name, '%')))
              and (:status is null or m.status = :status)
            order by m.id
            """)
    List<Member> search(@Param("name") String name, @Param("status") MemberStatus status);

    @EntityGraph(attributePaths = {"plan", "account"})
    Optional<Member> findWithDetailsById(Long id);

    boolean existsByDocumentNumber(String documentNumber);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    boolean existsByPlanId(Long planId);

    /** Bloquea al miembro para validar en serie su tope de reservas (RN-06) y sus horas (RN-07). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from Member m join fetch m.plan where m.id = :id")
    Optional<Member> findByIdForUpdate(@Param("id") Long id);
}
