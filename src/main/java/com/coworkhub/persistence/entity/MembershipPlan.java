package com.coworkhub.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** Plan de membresía: horas incluidas al mes, descuento sobre las horas excedentes y tope de reservas activas. */
@Entity
@Table(name = "membership_plans")
@Getter
@Setter
@NoArgsConstructor
public class MembershipPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Column(nullable = false)
    private Integer includedHoursPerMonth;

    /** Porcentaje de descuento (0-100) aplicado a las horas excedentes. */
    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal overageDiscount;

    @Column(nullable = false)
    private Integer maxActiveBookings;

    /** Lado inverso: el dueño es {@link Member#getPlan()}. */
    @OneToMany(mappedBy = "plan", fetch = FetchType.LAZY)
    private List<Member> members = new ArrayList<>();
}
