package com.doodhsetu.domain;

import com.doodhsetu.domain.Enums.LedgerType;
import com.doodhsetu.domain.Enums.PaymentMode;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Digital khata. CHARGE increases what customer owes the provider; PAYMENT reduces it.
 * Balance (dues) = sum(CHARGE) - sum(PAYMENT) +/- ADJUSTMENT.
 */
@Entity
@Table(name = "ledger_entries", indexes = @Index(name = "ix_ledger_pair", columnList = "provider_id,customer_id"))
@Getter
@Setter
public class LedgerEntry extends BaseEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private User customer;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id")
    private Provider provider;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private LedgerType type;

    /** Signed amount: positive for CHARGE, negative for PAYMENT. */
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private LocalDate entryDate;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private PaymentMode paymentMode;

    private Long deliveryId;
    private Long paymentId;

    @Column(length = 300)
    private String description;
}
