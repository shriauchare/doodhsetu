package com.doodhsetu.api;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.security.CurrentUser;
import com.doodhsetu.service.*;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {

    private final SubscriptionService subs;
    private final OrderService orders;
    private final DeliveryService deliveries;
    private final PaymentService payments;
    private final ReportService reports;
    private final ProviderService providers;
    private final Clock clock;

    public CustomerController(SubscriptionService subs, OrderService orders, DeliveryService deliveries,
                              PaymentService payments, ReportService reports, ProviderService providers, Clock clock) {
        this.subs = subs;
        this.orders = orders;
        this.deliveries = deliveries;
        this.payments = payments;
        this.reports = reports;
        this.providers = providers;
        this.clock = clock;
    }

    // ---- Subscriptions (one-day, weekly, monthly, yearly) ----
    @GetMapping("/subscriptions")
    public List<SubscriptionDto> subscriptions() {
        return subs.mine(CurrentUser.id());
    }

    @PostMapping("/subscriptions")
    public SubscriptionDto subscribe(@Valid @RequestBody SubscriptionRequest req) {
        return subs.create(CurrentUser.id(), req);
    }

    @PostMapping("/subscriptions/{id}/cancel")
    public SubscriptionDto cancelSub(@PathVariable Long id) {
        return subs.cancel(CurrentUser.id(), id);
    }

    @PostMapping("/subscriptions/{id}/pause")
    public SubscriptionDto pauseSub(@PathVariable Long id, @Valid @RequestBody PauseRequest req) {
        return subs.pause(CurrentUser.id(), id, req);
    }

    @DeleteMapping("/subscriptions/{id}/pause/{pauseId}")
    public SubscriptionDto removePause(@PathVariable Long id, @PathVariable Long pauseId) {
        return subs.removePause(CurrentUser.id(), id, pauseId);
    }

    @PatchMapping("/subscriptions/{id}/quantity")
    public SubscriptionDto changeQuantity(@PathVariable Long id, @Valid @RequestBody ChangeQuantity req) {
        return subs.changeQuantity(CurrentUser.id(), id, req);
    }

    // ---- One-time / next-day orders ----
    @GetMapping("/orders")
    public List<OrderDto> orders() {
        return orders.mine(CurrentUser.id());
    }

    @PostMapping("/orders")
    public OrderDto createOrder(@Valid @RequestBody OrderCreate req) {
        return orders.create(CurrentUser.id(), req);
    }

    @PostMapping("/orders/{id}/cancel")
    public OrderDto cancelOrder(@PathVariable Long id) {
        return orders.cancel(CurrentUser.id(), id);
    }

    // ---- Delivery calendar ----
    @GetMapping("/deliveries")
    public List<DeliveryDto> calendar(@RequestParam(required = false) String month) {
        YearMonth ym = month == null ? YearMonth.now(clock) : YearMonth.parse(month);
        return deliveries.customerCalendar(CurrentUser.id(), ym.atDay(1), ym.atEndOfMonth());
    }

    // ---- Khata, bills & online payments ----
    @GetMapping("/khata")
    public List<KhataDto> khatas() {
        return payments.customerKhatas(CurrentUser.id());
    }

    @GetMapping("/bills/{providerId}")
    public CustomerBill bill(@PathVariable Long providerId, @RequestParam(required = false) String month) {
        YearMonth ym = month == null ? YearMonth.now(clock) : YearMonth.parse(month);
        return reports.customerBill(CurrentUser.id(), providerId, ym);
    }

    @PostMapping("/payments/online/init")
    public OnlinePaymentOrder initPayment(@Valid @RequestBody OnlinePaymentInit req) {
        return payments.initOnline(CurrentUser.id(), req);
    }

    @PostMapping("/payments/online/verify")
    public PaymentDto verifyPayment(@Valid @RequestBody OnlinePaymentVerify req) {
        return payments.verifyOnline(CurrentUser.id(), req);
    }

    @GetMapping("/payments")
    public List<PaymentDto> myPayments() {
        return payments.customerPayments(CurrentUser.id());
    }

    // ---- Reviews ----
    @PostMapping("/providers/{providerId}/review")
    public ReviewDto review(@PathVariable Long providerId, @Valid @RequestBody ReviewRequest req) {
        return providers.review(CurrentUser.id(), providerId, req);
    }
}
