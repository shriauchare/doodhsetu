package com.doodhsetu.domain;

import com.doodhsetu.domain.Enums.DeliveryStatus;
import com.doodhsetu.domain.Enums.Slot;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/** One line in the daily delivery sheet (from a subscription or a confirmed order). */
@Entity
@Table(name = "deliveries", indexes = {
        @Index(name = "ix_del_provider_date", columnList = "provider_id,deliveryDate"),
        @Index(name = "ix_del_customer_date", columnList = "customer_id,deliveryDate"),
        @Index(name = "ux_del_sub_date", columnList = "subscription_id,deliveryDate")
})
@Getter
@Setter
public class Delivery extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subscription_id")
    private Subscription subscription;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id")
    private OrderRequest order;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private User customer;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id")
    private Provider provider;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(nullable = false)
    private LocalDate deliveryDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Slot slot;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal quantity;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private DeliveryStatus status = DeliveryStatus.SCHEDULED;

    private Instant deliveredAt;

    @Column(length = 200)
    private String note;
}
