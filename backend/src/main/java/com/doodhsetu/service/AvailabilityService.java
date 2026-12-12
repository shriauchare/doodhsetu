package com.doodhsetu.service;

import com.doodhsetu.domain.Enums.OrderStatus;
import com.doodhsetu.domain.Enums.SubscriptionStatus;
import com.doodhsetu.domain.OrderRequest;
import com.doodhsetu.domain.Product;
import com.doodhsetu.domain.Subscription;
import com.doodhsetu.repo.OrderRequestRepository;
import com.doodhsetu.repo.SubscriptionRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;

/**
 * Stock / capacity logic. Each product has a daily capacity; booked quantity on a date =
 * active subscriptions covering that date (not paused) + confirmed one-time orders for that date.
 */
@Service
public class AvailabilityService {

    private final SubscriptionRepository subscriptions;
    private final OrderRequestRepository orders;

    public AvailabilityService(SubscriptionRepository subscriptions, OrderRequestRepository orders) {
        this.subscriptions = subscriptions;
        this.orders = orders;
    }

    public BigDecimal booked(Product product, LocalDate date) {
        BigDecimal total = BigDecimal.ZERO;
        List<Subscription> subs = subscriptions.findByProductIdAndStatusIn(product.getId(), EnumSet.of(SubscriptionStatus.ACTIVE));
        for (Subscription s : subs) {
            if (!date.isBefore(s.getStartDate()) && !date.isAfter(s.getEndDate()) && !s.isPausedOn(date)) {
                total = total.add(s.getQuantity());
            }
        }
        for (OrderRequest o : orders.findByProductIdAndDeliveryDateAndStatusIn(product.getId(), date,
                EnumSet.of(OrderStatus.CONFIRMED, OrderStatus.DELIVERED))) {
            total = total.add(o.getQuantity());
        }
        return total;
    }

    public BigDecimal available(Product product, LocalDate date) {
        BigDecimal free = product.getDailyCapacity().subtract(booked(product, date));
        return free.signum() < 0 ? BigDecimal.ZERO : free;
    }

    /** Minimum free capacity over a date range (for accepting a subscription). */
    public BigDecimal minAvailable(Product product, LocalDate from, LocalDate to) {
        BigDecimal min = null;
        // checking every day of a yearly plan is fine at this scale; cap at 60 days for speed
        LocalDate end = to.isAfter(from.plusDays(60)) ? from.plusDays(60) : to;
        for (LocalDate d = from; !d.isAfter(end); d = d.plusDays(1)) {
            BigDecimal a = available(product, d);
            if (min == null || a.compareTo(min) < 0) min = a;
        }
        return min == null ? BigDecimal.ZERO : min;
    }
}
