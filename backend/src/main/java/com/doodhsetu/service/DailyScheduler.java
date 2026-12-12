package com.doodhsetu.service;

import com.doodhsetu.domain.Enums.SubscriptionStatus;
import com.doodhsetu.domain.Subscription;
import com.doodhsetu.repo.SubscriptionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

/** Scheduled background jobs (IST). */
@Component
public class DailyScheduler {
    private static final Logger log = LoggerFactory.getLogger(DailyScheduler.class);

    private final DeliveryService deliveries;
    private final PaymentService payments;
    private final SubscriptionRepository subs;
    private final Clock clock;

    public DailyScheduler(DeliveryService deliveries, PaymentService payments, SubscriptionRepository subs, Clock clock) {
        this.deliveries = deliveries;
        this.payments = payments;
        this.subs = subs;
        this.clock = clock;
    }

    /** 04:00 AM IST: generate today's delivery sheet for all active subscriptions. */
    @Scheduled(cron = "0 0 4 * * *", zone = "Asia/Kolkata")
    public void morningGenerate() {
        LocalDate today = LocalDate.now(clock);
        deliveries.generateAll(today);
        completeExpired(today);
    }

    /** 10:30 PM IST: auto-confirm any remaining scheduled deliveries for today. */
    @Scheduled(cron = "0 30 22 * * *", zone = "Asia/Kolkata")
    public void nightAutoComplete() {
        deliveries.autoComplete(LocalDate.now(clock));
    }

    /** 1st & 5th of every month at 09:00 AM IST: send SMS + WhatsApp payment reminders. */
    @Scheduled(cron = "0 0 9 1,5 * *", zone = "Asia/Kolkata")
    public void monthlyReminders() {
        int n = payments.sendAllReminders();
        log.info("Monthly payment reminders sent: {}", n);
    }

    @Transactional
    public int completeExpired(LocalDate today) {
        List<Subscription> expired = subs.findExpired(today);
        expired.forEach(s -> s.setStatus(SubscriptionStatus.COMPLETED));
        subs.saveAll(expired);
        return expired.size();
    }
}
