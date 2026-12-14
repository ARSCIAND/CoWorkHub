package com.coworkhub.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Detalle de una reserva: un servicio adicional con su cantidad. {@code appliedUnitPrice}
 * guarda el precio vigente al agregarlo, para que un cambio de precio posterior no altere la reserva.
 */
@Entity
@Table(name = "booking_items",
        uniqueConstraints = @UniqueConstraint(name = "uk_item_booking_service", columnNames = {"booking_id", "service_id"}))
@Getter
@Setter
@NoArgsConstructor
public class BookingItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "booking_id", nullable = false)
    private Booking booking;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    private AdditionalService service;

    @Column(nullable = false)
    private Integer quantity;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal appliedUnitPrice;

    public BigDecimal subtotal() {
        return appliedUnitPrice.multiply(BigDecimal.valueOf(quantity));
    }
}
