package com.doodhsetu.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "providers", indexes = {
        @Index(name = "ix_providers_lat", columnList = "latitude"),
        @Index(name = "ix_providers_lng", columnList = "longitude")
})
@Getter
@Setter
public class Provider extends BaseEntity {

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", unique = true)
    private User user;

    @Column(nullable = false, length = 150)
    private String farmName;

    @Column(length = 2000)
    private String description;

    @Column(length = 400)
    private String address;

    @Column(length = 80)
    private String city;

    @Column(length = 10)
    private String pincode;

    @Column(nullable = false)
    private Double latitude;

    @Column(nullable = false)
    private Double longitude;

    /** Provider delivers to customers within this radius. */
    private double deliveryRadiusKm = 5;

    @Column(length = 30)
    private String fssaiNumber;

    @Column(length = 30)
    private String upiId;

    /** Razorpay Route linked account (acc_xxx) - online payments are split to this account. */
    @Column(length = 40)
    private String razorpayAccountId;

    @Column(length = 500)
    private String photoUrl;

    private boolean verified;
    private boolean active = true;
    private boolean featured;

    private boolean morningDelivery = true;
    private boolean eveningDelivery = true;

    /** Next-day order requests must be placed before this time. */
    private LocalTime orderCutoffTime = LocalTime.of(20, 0);

    private double ratingAvg;
    private int ratingCount;

    @OneToMany(mappedBy = "provider", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Animal> animals = new ArrayList<>();

    @OneToMany(mappedBy = "provider", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Product> products = new ArrayList<>();
}
