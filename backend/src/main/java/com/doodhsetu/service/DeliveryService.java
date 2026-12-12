package com.doodhsetu.service;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.api.Mapper;
import com.doodhsetu.config.Errors;
import com.doodhsetu.domain.*;
import com.doodhsetu.domain.Enums.DeliveryStatus;
import com.doodhsetu.domain.Enums.OrderStatus;
import com.doodhsetu.notify.NotificationService;
import com.doodhsetu.repo.DeliveryRepository;
import com.doodhsetu.repo.OrderRequestRepository;
import com.doodhsetu.repo.SubscriptionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class DeliveryService {
    private static final Logger log = LoggerFactory.getLogger(DeliveryService.class);

    private final DeliveryRepository deliveries;
    private final SubscriptionRepository subs;
    private final OrderRequestRepository orders;
    private final KhataService khata;
    private final NotificationService notify;
    private final Clock clock;

    public DeliveryService(DeliveryRepository deliveries, SubscriptionRepository subs, OrderRequestRepository orders,
                           KhataService khata, NotificationService notify, Clock clock) {
        this.deliveries = deliveries;
        this.subs = subs;
        this.orders = orders;
        this.khata = khata;
        this.notify = notify;
        this.clock = clock;
    }

    // ------------------------------------------------------------------ generation

    /** Creates the delivery row for a subscription on a date (idempotent). */
    @Transactional
    public void generateFor(Subscription s, LocalDate date) {
        if (date.isBefore(s.getStartDate()) || date.isAfter(s.getEndDate()) || s.isPausedOn(date)) return;
        if (deliveries.existsBySubscriptionIdAndDeliveryDate(s.getId(), date)) return;
        Delivery d = new Delivery();
        d.setSubscription(s);
        d.setCustomer(s.getCustomer());
        d.setProvider(s.getProvider());
        d.setProduct(s.getProduct());
        d.setDeliveryDate(date);
        d.setSlot(s.getSlot());
        d.setQuantity(s.getQuantity());
        d.setAmount(s.dailyAmount().setScale(2, RoundingMode.HALF_UP));
        deliveries.save(d);
    }

    /** Generates deliveries for all active subscriptions on a date. Runs daily via scheduler. */
    @Transactional
    public int generateAll(LocalDate date) {
        int n = 0;
        for (Subscription s : subs.findActiveOn(date)) {
            long before = deliveries.count();
            generateFor(s, date);
            if (deliveries.count() > before) n++;
        }
        log.info("Generated {} subscription deliveries for {}", n, date);
        return n;
    }

    @Transactional
    public void createForOrder(OrderRequest o) {
        if (deliveries.existsByOrderId(o.getId())) return;
        Delivery d = new Delivery();
        d.setOrder(o);
        d.setCustomer(o.getCustomer());
        d.setProvider(o.getProvider());
        d.setProduct(o.getProduct());
        d.setDeliveryDate(o.getDeliveryDate());
        d.setSlot(o.getSlot());
        d.setQuantity(o.getQuantity());
        d.setAmount(o.getAmount());
        deliveries.save(d);
    }

    @Transactional
    public void removeScheduledFrom(Subscription s, LocalDate from) {
        removeScheduledBetween(s, from, from.plusYears(2));
    }

    @Transactional
    public void removeScheduledBetween(Subscription s, LocalDate from, LocalDate to) {
        deliveries.deleteAll(deliveries.findBySubscriptionIdAndDeliveryDateBetweenAndStatus(s.getId(), from, to, DeliveryStatus.SCHEDULED));
    }

    // ------------------------------------------------------------------ marking

    @Transactional
    public DeliveryDto mark(Long providerUserId, Long deliveryId, DeliveryUpdate u) {
        Delivery d = deliveries.findById(deliveryId).orElseThrow(() -> Errors.notFound("Delivery"));
        if (!d.getProvider().getUser().getId().equals(providerUserId)) throw Errors.forbidden("Not your delivery");
        if (d.getDeliveryDate().isAfter(LocalDate.now(clock))) throw Errors.bad("Cannot mark a future delivery");
        apply(d, u.status(), u.note(), true);
        return Mapper.delivery(d);
    }

    private void apply(Delivery d, DeliveryStatus status, String note, boolean sendNotification) {
        DeliveryStatus old = d.getStatus();
        if (old == status) return;
        d.setStatus(status);
        if (note != null) d.setNote(note);
        if (status == DeliveryStatus.DELIVERED) {
            d.setDeliveredAt(Instant.now());
            khata.chargeDelivery(d);
            if (d.getOrder() != null) d.getOrder().setStatus(OrderStatus.DELIVERED);
            if (sendNotification) {
                notify.notify(d.getCustomer(), "DELIVERY_DONE", d.getProduct().getName(),
                        d.getQuantity().stripTrailingZeros().toPlainString(), d.getProvider().getFarmName(), d.getAmount());
            }
        } else if (old == DeliveryStatus.DELIVERED) {
            khata.reverseDelivery(d);
            if (d.getOrder() != null) d.getOrder().setStatus(OrderStatus.CONFIRMED);
        }
        deliveries.save(d);
    }

    /** End of day: anything still SCHEDULED is considered delivered (provider marks skips explicitly). */
    @Transactional
    public int autoComplete(LocalDate date) {
        List<Delivery> pending = deliveries.findByDeliveryDateAndStatus(date, DeliveryStatus.SCHEDULED);
        pending.forEach(d -> apply(d, DeliveryStatus.DELIVERED, "auto-confirmed end of day", false));
        log.info("Auto-completed {} deliveries for {}", pending.size(), date);
        return pending.size();
    }

    // ------------------------------------------------------------------ views

    @Transactional(readOnly = true)
    public DailySheet sheet(Provider provider, LocalDate date) {
        List<Delivery> list = deliveries.findByProviderIdAndDeliveryDateOrderBySlotAscIdAsc(provider.getId(), date);
        Map<Long, ProductTotal> totals = new LinkedHashMap<>();
        for (Delivery d : list) {
            if (d.getStatus() == DeliveryStatus.SKIPPED) continue;
            totals.merge(d.getProduct().getId(),
                    new ProductTotal(d.getProduct().getId(), d.getProduct().getName(), d.getProduct().getUnit(), d.getQuantity(), d.getAmount()),
                    (a, b) -> new ProductTotal(a.productId(), a.productName(), a.unit(), a.quantity().add(b.quantity()), a.amount().add(b.amount())));
        }
        Set<Long> stops = new HashSet<>();
        list.forEach(d -> stops.add(d.getCustomer().getId()));
        return new DailySheet(date, stops.size(), new ArrayList<>(totals.values()), list.stream().map(Mapper::delivery).toList());
    }

    @Transactional(readOnly = true)
    public List<DeliveryDto> customerCalendar(Long customerId, LocalDate from, LocalDate to) {
        return deliveries.findByCustomerIdAndDeliveryDateBetweenOrderByDeliveryDateAsc(customerId, from, to)
                .stream().map(Mapper::delivery).toList();
    }

    public BigDecimal dayAmount(DailySheet s) {
        return s.productTotals().stream().map(ProductTotal::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
