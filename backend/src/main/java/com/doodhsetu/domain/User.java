package com.doodhsetu.domain;

import com.doodhsetu.domain.Enums.Language;
import com.doodhsetu.domain.Enums.Role;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "users", indexes = @Index(name = "ux_users_phone", columnList = "phone", unique = true))
@Getter
@Setter
public class User extends BaseEntity {

    /** 10 digit Indian mobile number, stored without +91. */
    @Column(nullable = false, length = 15)
    private String phone;

    @Column(length = 120)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role = Role.CUSTOMER;

    @Enumerated(EnumType.STRING)
    @Column(length = 5)
    private Language language = Language.EN;

    /** Default delivery address & location for customers. */
    @Column(length = 400)
    private String address;
    private Double latitude;
    private Double longitude;

    private boolean whatsappOptIn = true;
    private boolean active = true;

    /** Referral code of this user, and who referred them. */
    @Column(length = 12)
    private String referralCode;
    private Long referredBy;

    @Column(length = 500)
    private String photoUrl;
}
