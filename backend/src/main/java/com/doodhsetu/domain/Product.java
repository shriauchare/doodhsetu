package com.doodhsetu.domain;

import com.doodhsetu.domain.Enums.AnimalType;
import com.doodhsetu.domain.Enums.PlanType;
import com.doodhsetu.domain.Enums.ProductCategory;
import com.doodhsetu.domain.Enums.Unit;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "products")
@Getter
@Setter
public class Product extends BaseEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id")
    private Provider provider;

    @Column(nullable = false, length = 120)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductCategory category;

    /** Which animal this product comes from (optional, e.g. COW for cow milk). */
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private AnimalType animalSource;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Unit unit;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal pricePerUnit;

    /** How many units the provider can supply per day (stock / capacity). */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal dailyCapacity = BigDecimal.ZERO;

    /** Discount % offered for longer plans. */
    @Column(precision = 5, scale = 2)
    private BigDecimal weeklyDiscountPct = BigDecimal.ZERO;
    @Column(precision = 5, scale = 2)
    private BigDecimal monthlyDiscountPct = BigDecimal.ZERO;
    @Column(precision = 5, scale = 2)
    private BigDecimal yearlyDiscountPct = BigDecimal.ZERO;

    /** Optional quality info, e.g. "Fat 4.5%, SNF 8.5, A2". */
    @Column(length = 200)
    private String qualityInfo;

    @Column(length = 1000)
    private String description;

    @Column(length = 500)
    private String photoUrl;

    private boolean subscriptionAllowed = true;
    private boolean active = true;

    public BigDecimal discountFor(PlanType plan) {
        return switch (plan) {
            case ONE_DAY -> BigDecimal.ZERO;
            case WEEKLY -> nz(weeklyDiscountPct);
            case MONTHLY -> nz(monthlyDiscountPct);
            case YEARLY -> nz(yearlyDiscountPct);
        };
    }

    private static BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }
}
