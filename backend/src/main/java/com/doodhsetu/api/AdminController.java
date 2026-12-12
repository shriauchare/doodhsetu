package com.doodhsetu.api;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.config.Errors;
import com.doodhsetu.domain.NotificationLog;
import com.doodhsetu.domain.Provider;
import com.doodhsetu.repo.NotificationLogRepository;
import com.doodhsetu.repo.ProviderRepository;
import com.doodhsetu.service.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final ReportService reports;
    private final ProviderRepository providers;
    private final NotificationLogRepository logs;
    private final DeliveryService deliveries;
    private final PaymentService payments;
    private final Clock clock;

    public AdminController(ReportService reports, ProviderRepository providers, NotificationLogRepository logs,
                           DeliveryService deliveries, PaymentService payments, Clock clock) {
        this.reports = reports;
        this.providers = providers;
        this.logs = logs;
        this.deliveries = deliveries;
        this.payments = payments;
        this.clock = clock;
    }

    @GetMapping("/summary")
    public AdminSummary summary() {
        return reports.adminSummary();
    }

    @GetMapping("/providers")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listProviders() {
        return providers.findAll().stream().map(p -> Map.<String, Object>of(
                "id", p.getId(),
                "farmName", p.getFarmName(),
                "owner", p.getUser().getName() == null ? "" : p.getUser().getName(),
                "phone", p.getUser().getPhone(),
                "city", p.getCity() == null ? "" : p.getCity(),
                "fssaiNumber", p.getFssaiNumber() == null ? "" : p.getFssaiNumber(),
                "verified", p.isVerified(),
                "featured", p.isFeatured(),
                "active", p.isActive(),
                "ratingAvg", p.getRatingAvg()
        )).toList();
    }

    @PatchMapping("/providers/{id}")
    @Transactional
    public Map<String, Object> updateProvider(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Provider p = providers.findById(id).orElseThrow(() -> Errors.notFound("Provider"));
        if (body.containsKey("verified")) p.setVerified(Boolean.TRUE.equals(body.get("verified")));
        if (body.containsKey("featured")) p.setFeatured(Boolean.TRUE.equals(body.get("featured")));
        if (body.containsKey("active")) p.setActive(Boolean.TRUE.equals(body.get("active")));
        if (body.containsKey("razorpayAccountId")) p.setRazorpayAccountId((String) body.get("razorpayAccountId"));
        providers.save(p);
        return Map.of("id", p.getId(), "verified", p.isVerified(), "featured", p.isFeatured(), "active", p.isActive());
    }

    @GetMapping("/notifications")
    public List<NotificationLog> notifications() {
        return logs.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 50));
    }

    @PostMapping("/jobs/generate-deliveries")
    public Map<String, Object> runGenerate(@RequestParam(required = false) LocalDate date) {
        LocalDate d = date == null ? LocalDate.now(clock) : date;
        return Map.of("date", d, "generated", deliveries.generateAll(d));
    }

    @PostMapping("/jobs/send-reminders")
    public Map<String, Object> runReminders() {
        return Map.of("sent", payments.sendAllReminders());
    }
}
