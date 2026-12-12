package com.doodhsetu.api;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.security.CurrentUser;
import com.doodhsetu.service.*;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/provider")
public class ProviderController {

    private final ProviderService providers;
    private final SubscriptionService subs;
    private final OrderService orders;
    private final DeliveryService deliveries;
    private final PaymentService payments;
    private final ReportService reports;
    private final Clock clock;

    public ProviderController(ProviderService providers, SubscriptionService subs, OrderService orders,
                              DeliveryService deliveries, PaymentService payments, ReportService reports, Clock clock) {
        this.providers = providers;
        this.subs = subs;
        this.orders = orders;
        this.deliveries = deliveries;
        this.payments = payments;
        this.reports = reports;
        this.clock = clock;
    }

    // ---- Profile & dashboard ----
    @GetMapping("/dashboard")
    public ProviderDashboard dashboard() {
        return reports.dashboard(CurrentUser.id());
    }

    @GetMapping("/profile")
    public ProviderDetail profile() {
        return providers.myDetail(CurrentUser.id());
    }

    @PutMapping("/profile")
    public ProviderDetail updateProfile(@Valid @RequestBody ProviderRequest req) {
        return providers.update(CurrentUser.id(), req);
    }

    @PatchMapping("/profile/photo")
    public ProviderDetail updateFarmPhoto(@RequestBody Map<String, String> body) {
        return providers.updateFarmPhoto(CurrentUser.id(), body.get("photoUrl"));
    }

    // ---- Animals (cow, buffalo, hen, etc.) ----
    @PostMapping("/animals")
    public AnimalDto addAnimal(@Valid @RequestBody AnimalRequest req) {
        return providers.addAnimal(CurrentUser.id(), req);
    }

    @PutMapping("/animals/{id}")
    public AnimalDto updateAnimal(@PathVariable Long id, @Valid @RequestBody AnimalRequest req) {
        return providers.updateAnimal(CurrentUser.id(), id, req);
    }

    @DeleteMapping("/animals/{id}")
    public void deleteAnimal(@PathVariable Long id) {
        providers.deleteAnimal(CurrentUser.id(), id);
    }

    // ---- Products & daily stock ----
    @GetMapping("/products")
    public List<ProductDto> products() {
        return providers.myProducts(CurrentUser.id());
    }

    @PostMapping("/products")
    public ProductDto addProduct(@Valid @RequestBody ProductRequest req) {
        return providers.addProduct(CurrentUser.id(), req);
    }

    @PutMapping("/products/{id}")
    public ProductDto updateProduct(@PathVariable Long id, @Valid @RequestBody ProductRequest req) {
        return providers.updateProduct(CurrentUser.id(), id, req);
    }

    @PatchMapping("/products/{id}/stock")
    public ProductDto updateStock(@PathVariable Long id, @RequestBody Map<String, BigDecimal> body) {
        return providers.updateStock(CurrentUser.id(), id, body.get("dailyCapacity"));
    }

    @PatchMapping("/products/{id}/photo")
    public ProductDto updatePhoto(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return providers.updatePhoto(CurrentUser.id(), id, body.get("photoUrl"));
    }

    @DeleteMapping("/products/{id}")
    public void deleteProduct(@PathVariable Long id) {
        providers.deactivateProduct(CurrentUser.id(), id);
    }

    // ---- Subscriptions ----
    @GetMapping("/subscriptions")
    public List<SubscriptionDto> subscriptions() {
        return subs.forProvider(CurrentUser.id());
    }

    @PostMapping("/subscriptions/{id}/accept")
    public SubscriptionDto acceptSub(@PathVariable Long id, @RequestBody(required = false) DecisionRequest req) {
        return subs.accept(CurrentUser.id(), id, req);
    }

    @PostMapping("/subscriptions/{id}/reject")
    public SubscriptionDto rejectSub(@PathVariable Long id, @RequestBody(required = false) DecisionRequest req) {
        return subs.reject(CurrentUser.id(), id, req);
    }

    // ---- One-time / next-day orders ----
    @GetMapping("/orders")
    public List<OrderDto> orders() {
        return orders.forProvider(CurrentUser.id());
    }

    @PostMapping("/orders/{id}/confirm")
    public OrderDto confirmOrder(@PathVariable Long id, @RequestBody(required = false) DecisionRequest req) {
        return orders.confirm(CurrentUser.id(), id, req);
    }

    @PostMapping("/orders/{id}/reject")
    public OrderDto rejectOrder(@PathVariable Long id, @RequestBody(required = false) DecisionRequest req) {
        return orders.reject(CurrentUser.id(), id, req);
    }

    // ---- Daily delivery sheet ----
    @GetMapping("/deliveries")
    public DailySheet deliveries(@RequestParam(required = false) LocalDate date) {
        LocalDate d = date == null ? LocalDate.now(clock) : date;
        return deliveries.sheet(providers.mine(CurrentUser.id()), d);
    }

    @PatchMapping("/deliveries/{id}")
    public DeliveryDto markDelivery(@PathVariable Long id, @Valid @RequestBody DeliveryUpdate req) {
        return deliveries.mark(CurrentUser.id(), id, req);
    }

    // ---- Khata, cash payments & reminders ----
    @GetMapping("/dues")
    public List<DueDto> dues() {
        return payments.providerDues(CurrentUser.id());
    }

    @GetMapping("/khata/{customerId}")
    public KhataDto khata(@PathVariable Long customerId) {
        return payments.providerCustomerKhata(CurrentUser.id(), customerId);
    }

    @PostMapping("/payments/cash")
    public PaymentDto recordCash(@Valid @RequestBody CashPayment req) {
        return payments.recordCash(CurrentUser.id(), req);
    }

    @GetMapping("/payments")
    public List<PaymentDto> payments() {
        return payments.providerPayments(CurrentUser.id());
    }

    @PostMapping("/reminders/{customerId}")
    public Map<String, String> sendReminder(@PathVariable Long customerId) {
        payments.sendReminder(CurrentUser.id(), customerId);
        return Map.of("status", "Reminder sent via SMS & WhatsApp");
    }

    // ---- Reports ----
    @GetMapping("/reports/monthly")
    public ProviderMonthly monthlyReport(@RequestParam(required = false) String month) {
        YearMonth ym = month == null ? YearMonth.now(clock) : YearMonth.parse(month);
        return reports.providerMonthly(CurrentUser.id(), ym);
    }
}
