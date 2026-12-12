package com.doodhsetu.domain;

import com.doodhsetu.domain.Enums.PaymentMode;
import com.doodhsetu.domain.Enums.PlanType;
import com.doodhsetu.domain.Enums.Slot;
import com.doodhsetu.domain.Enums.SubscriptionStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** A recurring plan: customer receives `quantity` of a product every day in a slot. */
@Entity
@Table(name = "subscriptions", indexes = {
        @Index(name = "ix_sub_customer", columnList = "customer_id"),
        @Index(name = "ix_sub_provider", columnList = "provider_id")
})
@Getter
@Setter
public class Subscription extends BaseEntity {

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

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Slot slot = Slot.MORNING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PlanType planType;

    @Column(nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private SubscriptionStatus status = SubscriptionStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PaymentMode paymentMode = PaymentMode.CASH;

    /** Price snapshot at time of subscribing (after discount). */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(precision = 5, scale = 2)
    private BigDecimal discountPct = BigDecimal.ZERO;

    @Column(length = 400)
    private String deliveryAddress;
    private Double latitude;
    private Double longitude;

    @Column(length = 300)
    private String note;

    @Column(length = 300)
    private String providerNote;

    @OneToMany(mappedBy = "subscription", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SubscriptionPause> pauses = new ArrayList<>();

    public boolean isPausedOn(LocalDate date) {
        return pauses.stream().anyMatch(p -> !date.isBefore(p.getFromDate()) && !date.isAfter(p.getToDate()));
    }

    public BigDecimal dailyAmount() {
        return unitPrice.multiply(quantity);
    }
}
