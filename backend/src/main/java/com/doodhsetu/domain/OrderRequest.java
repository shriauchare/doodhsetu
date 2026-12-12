package com.doodhsetu.domain;

import com.doodhsetu.domain.Enums.OrderStatus;
import com.doodhsetu.domain.Enums.PaymentMode;
import com.doodhsetu.domain.Enums.Slot;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * One-time / next-day order request. Provider must CONFIRM (product available) or REJECT.
 */
@Entity
@Table(name = "order_requests", indexes = {
        @Index(name = "ix_order_customer", columnList = "customer_id"),
        @Index(name = "ix_order_provider_date", columnList = "provider_id,deliveryDate")
})
@Getter
@Setter
public class OrderRequest extends BaseEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private User customer;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id")
    private Provider provider;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal quantity;

    @Column(nullable = false)
    private LocalDate deliveryDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Slot slot = Slot.MORNING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private OrderStatus status = OrderStatus.REQUESTED;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PaymentMode paymentMode = PaymentMode.CASH;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(length = 400)
    private String deliveryAddress;
    private Double latitude;
    private Double longitude;

    @Column(length = 300)
    private String note;

    @Column(length = 300)
    private String providerNote;
}
