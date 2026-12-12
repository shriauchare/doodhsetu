package com.doodhsetu.domain;

import com.doodhsetu.domain.Enums.NotificationChannel;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "notification_logs")
@Getter
@Setter
public class NotificationLog extends BaseEntity {

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private NotificationChannel channel;

    @Column(nullable = false, length = 15)
    private String phone;

    /** Template key, e.g. OTP, PAYMENT_REMINDER, ORDER_CONFIRMED. */
    @Column(length = 40)
    private String template;

    @Column(length = 2000)
    private String message;

    private boolean success;

    @Column(length = 500)
    private String error;
}
