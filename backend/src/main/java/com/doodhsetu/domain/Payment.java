package com.doodhsetu.domain;

import com.doodhsetu.domain.Enums.PaymentMode;
import com.doodhsetu.domain.Enums.PaymentStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "payments", indexes = @Index(name = "ix_pay_gateway_order", columnList = "gatewayOrderId"))
@Getter
@Setter
public class Payment extends BaseEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private User customer;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id")
    private Provider provider;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    /** Platform commission (our income), e.g. 2% of online payments. */
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal platformFee = BigDecimal.ZERO;

    /** Amount that goes to provider = amount - platformFee. */
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal providerAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PaymentMode mode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PaymentStatus status = PaymentStatus.CREATED;

    @Column(length = 60)
    private String gatewayOrderId;

    @Column(length = 60)
    private String gatewayPaymentId;

    @Column(length = 300)
    private String note;

    /** Who recorded it (provider recording cash, or customer paying online). */
    private Long recordedBy;
}
