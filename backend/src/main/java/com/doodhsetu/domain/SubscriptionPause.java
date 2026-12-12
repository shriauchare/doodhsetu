package com.doodhsetu.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

/** Vacation / pause window for a subscription (both dates inclusive). */
@Entity
@Table(name = "subscription_pauses")
@Getter
@Setter
public class SubscriptionPause extends BaseEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "subscription_id")
    private Subscription subscription;

    @Column(nullable = false)
    private LocalDate fromDate;

    @Column(nullable = false)
    private LocalDate toDate;

    @Column(length = 200)
    private String reason;
}
