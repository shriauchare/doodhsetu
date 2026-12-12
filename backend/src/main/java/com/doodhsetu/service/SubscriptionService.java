package com.doodhsetu.service;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.api.Mapper;
import com.doodhsetu.config.Errors;
import com.doodhsetu.domain.*;
import com.doodhsetu.domain.Enums.Slot;
import com.doodhsetu.domain.Enums.SubscriptionStatus;
import com.doodhsetu.notify.NotificationService;
import com.doodhsetu.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;

@Service
public class SubscriptionService {

    private final SubscriptionRepository subs;
    private final SubscriptionPauseRepository pauses;
    private final ProductRepository products;
    private final UserRepository users;
    private final ProviderService providerService;
    private final AvailabilityService availability;
    private final DeliveryService deliveries;
    private final NotificationService notify;
    private final Clock clock;

    public SubscriptionService(SubscriptionRepository subs, SubscriptionPauseRepository pauses, ProductRepository products,
                               UserRepository users, ProviderService providerService, AvailabilityService availability,
                               DeliveryService deliveries, NotificationService notify, Clock clock) {
        this.subs = subs;
        this.pauses = pauses;
        this.products = products;
        this.users = users;
        this.providerService = providerService;
        this.availability = availability;
        this.deliveries = deliveries;
        this.notify = notify;
        this.clock = clock;
    }

    // ------------------------------------------------------------------ customer

    @Transactional
    public SubscriptionDto create(Long customerId, SubscriptionRequest r) {
        User customer = users.findById(customerId).orElseThrow(() -> Errors.notFound("User"));
        Product product = products.findById(r.productId()).orElseThrow(() -> Errors.notFound("Product"));
        Provider provider = product.getProvider();
        if (!product.isActive() || !provider.isActive()) throw Errors.bad("This product is not available now");
        if (!product.isSubscriptionAllowed()) throw Errors.bad("Provider does not offer plans for this product");
        if (provider.getUser().getId().equals(customerId)) throw Errors.bad("You cannot subscribe to your own product");
        checkSlot(provider, r.slot());
        LocalDate today = LocalDate.now(clock);
        if (r.startDate().isBefore(today.plusDays(1))) throw Errors.bad("Plan can start from tomorrow onwards");
        checkDistance(provider, r.latitude(), r.longitude(), customer);

        Subscription s = new Subscription();
        s.setCustomer(customer);
        s.setProvider(provider);
        s.setProduct(product);
        s.setQuantity(r.quantity());
        s.setSlot(r.slot());
        s.setPlanType(r.planType());
        s.setStartDate(r.startDate());
        s.setEndDate(r.startDate().plusDays(r.planType().days - 1L));
        s.setPaymentMode(r.paymentMode());
        s.setDiscountPct(product.discountFor(r.planType()));
        s.setUnitPrice(Mapper.discounted(product.getPricePerUnit(), s.getDiscountPct()));
        s.setDeliveryAddress(r.deliveryAddress() != null ? r.deliveryAddress() : customer.getAddress());
        s.setLatitude(r.latitude() != null ? r.latitude() : customer.getLatitude());
        s.setLongitude(r.longitude() != null ? r.longitude() : customer.getLongitude());
        s.setNote(r.note());
        s.setStatus(SubscriptionStatus.PENDING);
        subs.save(s);

        notify.notify(provider.getUser(), "SUB_REQUESTED", r.planType().name().toLowerCase(),
                r.quantity().stripTrailingZeros().toPlainString(), product.getName(), nameOf(customer));
        return Mapper.subscription(s);
    }

    @Transactional(readOnly = true)
    public List<SubscriptionDto> mine(Long customerId) {
        return subs.findByCustomerIdOrderByCreatedAtDesc(customerId).stream().map(Mapper::subscription).toList();
    }

    @Transactional
    public SubscriptionDto cancel(Long customerId, Long id) {
        Subscription s = ownedByCustomer(customerId, id);
        if (EnumSet.of(SubscriptionStatus.CANCELLED, SubscriptionStatus.COMPLETED, SubscriptionStatus.REJECTED).contains(s.getStatus()))
            throw Errors.bad("Plan already closed");
        s.setStatus(SubscriptionStatus.CANCELLED);
        // remove future scheduled deliveries (from tomorrow)
        deliveries.removeScheduledFrom(s, LocalDate.now(clock).plusDays(1));
        return Mapper.subscription(subs.save(s));
    }

    @Transactional
    public SubscriptionDto pause(Long customerId, Long id, PauseRequest r) {
        Subscription s = ownedByCustomer(customerId, id);
        if (s.getStatus() != SubscriptionStatus.ACTIVE && s.getStatus() != SubscriptionStatus.PENDING)
            throw Errors.bad("Only active plans can be paused");
        LocalDate tomorrow = LocalDate.now(clock).plusDays(1);
        if (r.fromDate().isBefore(tomorrow)) throw Errors.bad("Pause can start from tomorrow onwards");
        if (r.toDate().isBefore(r.fromDate())) throw Errors.bad("End date must be after start date");
        SubscriptionPause p = new SubscriptionPause();
        p.setSubscription(s);
        p.setFromDate(r.fromDate());
        p.setToDate(r.toDate());
        p.setReason(r.reason());
        s.getPauses().add(p);
        pauses.save(p);
        // Extend the plan by the paused days so customer doesn't lose them
        long pausedDays = r.toDate().toEpochDay() - r.fromDate().toEpochDay() + 1;
        s.setEndDate(s.getEndDate().plusDays(pausedDays));
        deliveries.removeScheduledBetween(s, r.fromDate(), r.toDate());
        return Mapper.subscription(subs.save(s));
    }

    @Transactional
    public SubscriptionDto removePause(Long customerId, Long id, Long pauseId) {
        Subscription s = ownedByCustomer(customerId, id);
        SubscriptionPause p = s.getPauses().stream().filter(x -> x.getId().equals(pauseId)).findFirst()
                .orElseThrow(() -> Errors.notFound("Pause"));
        if (!p.getFromDate().isAfter(LocalDate.now(clock))) throw Errors.bad("Pause already started; it cannot be removed");
        long pausedDays = p.getToDate().toEpochDay() - p.getFromDate().toEpochDay() + 1;
        s.setEndDate(s.getEndDate().minusDays(pausedDays));
        s.getPauses().remove(p);
        return Mapper.subscription(subs.save(s));
    }

    @Transactional
    public SubscriptionDto changeQuantity(Long customerId, Long id, ChangeQuantity r) {
        Subscription s = ownedByCustomer(customerId, id);
        if (s.getStatus() != SubscriptionStatus.ACTIVE && s.getStatus() != SubscriptionStatus.PENDING)
            throw Errors.bad("Plan is not active");
        if (s.getStatus() == SubscriptionStatus.ACTIVE && r.quantity().compareTo(s.getQuantity()) > 0) {
            var extra = r.quantity().subtract(s.getQuantity());
            LocalDate tomorrow = LocalDate.now(clock).plusDays(1);
            if (availability.minAvailable(s.getProduct(), tomorrow, s.getEndDate()).compareTo(extra) < 0)
                throw Errors.conflict("Provider does not have enough stock for the increased quantity");
        }
        s.setQuantity(r.quantity());
        return Mapper.subscription(subs.save(s));
    }

    // ------------------------------------------------------------------ provider

    @Transactional(readOnly = true)
    public List<SubscriptionDto> forProvider(Long providerUserId) {
        Provider p = providerService.mine(providerUserId);
        return subs.findByProviderIdOrderByCreatedAtDesc(p.getId()).stream().map(Mapper::subscription).toList();
    }

    @Transactional
    public SubscriptionDto accept(Long providerUserId, Long id, DecisionRequest r) {
        Subscription s = ownedByProvider(providerUserId, id);
        if (s.getStatus() != SubscriptionStatus.PENDING) throw Errors.bad("Plan is not pending");
        LocalDate today = LocalDate.now(clock);
        LocalDate from = s.getStartDate().isBefore(today) ? today : s.getStartDate();
        if (availability.minAvailable(s.getProduct(), from, s.getEndDate()).compareTo(s.getQuantity()) < 0)
            throw Errors.conflict("Not enough daily stock. Increase stock for " + s.getProduct().getName() + " or reject.");
        s.setStatus(SubscriptionStatus.ACTIVE);
        s.setProviderNote(r == null ? null : r.note());
        subs.save(s);
        if (!s.getStartDate().isAfter(today)) deliveries.generateFor(s, today);
        notify.notify(s.getCustomer(), "SUB_STATUS", s.getPlanType().name().toLowerCase(), s.getProduct().getName(),
                "ACCEPTED", s.getProvider().getFarmName());
        return Mapper.subscription(s);
    }

    @Transactional
    public SubscriptionDto reject(Long providerUserId, Long id, DecisionRequest r) {
        Subscription s = ownedByProvider(providerUserId, id);
        if (s.getStatus() != SubscriptionStatus.PENDING) throw Errors.bad("Plan is not pending");
        s.setStatus(SubscriptionStatus.REJECTED);
        s.setProviderNote(r == null ? null : r.note());
        subs.save(s);
        notify.notify(s.getCustomer(), "SUB_STATUS", s.getPlanType().name().toLowerCase(), s.getProduct().getName(),
                "REJECTED", s.getProvider().getFarmName());
        return Mapper.subscription(s);
    }

    // ------------------------------------------------------------------ helpers

    private Subscription ownedByCustomer(Long customerId, Long id) {
        Subscription s = subs.findById(id).orElseThrow(() -> Errors.notFound("Plan"));
        if (!s.getCustomer().getId().equals(customerId)) throw Errors.forbidden("Not your plan");
        return s;
    }

    private Subscription ownedByProvider(Long providerUserId, Long id) {
        Subscription s = subs.findById(id).orElseThrow(() -> Errors.notFound("Plan"));
        if (!s.getProvider().getUser().getId().equals(providerUserId)) throw Errors.forbidden("Not your customer's plan");
        return s;
    }

    static void checkSlot(Provider p, Slot slot) {
        if (slot == Slot.MORNING && !p.isMorningDelivery()) throw Errors.bad("Provider does not deliver in the morning");
        if (slot == Slot.EVENING && !p.isEveningDelivery()) throw Errors.bad("Provider does not deliver in the evening");
    }

    static void checkDistance(Provider p, Double lat, Double lng, User customer) {
        Double la = lat != null ? lat : customer.getLatitude();
        Double ln = lng != null ? lng : customer.getLongitude();
        if (la == null || ln == null) return;
        double d = Geo.distanceKm(la, ln, p.getLatitude(), p.getLongitude());
        if (d > p.getDeliveryRadiusKm())
            throw Errors.bad(String.format("Provider delivers within %.1f km; your location is %.1f km away", p.getDeliveryRadiusKm(), d));
    }

    static String nameOf(User u) {
        return u.getName() != null ? u.getName() : u.getPhone();
    }
}
