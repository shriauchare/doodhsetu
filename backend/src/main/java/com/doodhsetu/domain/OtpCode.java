package com.doodhsetu.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "otp_codes", indexes = @Index(name = "ix_otp_phone", columnList = "phone"))
@Getter
@Setter
public class OtpCode extends BaseEntity {
    @Column(nullable = false, length = 15)
    private String phone;

    /** BCrypt hash of the OTP - never store raw OTPs. */
    @Column(nullable = false, length = 100)
    private String codeHash;

    @Column(nullable = false)
    private Instant expiresAt;

    private int attempts;
    private boolean used;
}
