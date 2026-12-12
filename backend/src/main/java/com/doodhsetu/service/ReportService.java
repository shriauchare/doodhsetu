package com.doodhsetu.service;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.api.Mapper;
import com.doodhsetu.config.Errors;
import com.doodhsetu.domain.*;
import com.doodhsetu.domain.Enums.*;
import com.doodhsetu.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Service
public class ReportService {

    private final DeliveryRepository deliveries;
    private final PaymentRepository payments;
    private final LedgerEntryRepository ledger;
    private final SubscriptionRepository subs;
    private final OrderRequestRepository orders;
    private final ProviderRepository providers;
    private final UserRepository users;
    private final ProviderService providerService;
    private final DeliveryService deliveryService;
    private final Clock clock;

    public ReportService(DeliveryRepository deliveries, PaymentRepository payments, LedgerEntryRepository ledger,
                         SubscriptionRepository subs, OrderRequestRepository orders, ProviderRepository providers,
                         UserRepository users, ProviderService providerService, DeliveryService deliveryService, Clock clock) {
        this.deliveries = deliveries;
        this.payments = payments;
        this.ledger = ledger;
        this.subs = subs;
        this.orders = orders;
        this.providers = providers;
        this.users = users;
        this.providerService = providerService;
        this.deliveryService = deliveryService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public ProviderDashboard dashboard(Long providerUserId) {
        Provider p = providerService.mine(providerUserId);
        LocalDate today = LocalDate.now(clock);
        DailySheet sheet = deliveryService.sheet(p, today);
        int pendingOrders = orders.findByProviderIdAndStatusOrderByDeliveryDateAsc(p.getId(), OrderStatus.REQUESTED).size();
        int pendingSubs = subs.findByProviderIdAndStatusIn(p.getId(), List.of(SubscriptionStatus.PENDING)).size();
        int activeSubs = (int) subs.countByProviderIdAndStatus(p.getId(), SubscriptionStatus.ACTIVE);
        BigDecimal dues = ledger.balancesForProvider(p.getId()).stream()
                .map(r -> (BigDecimal) r[1])
                .filter(b -> b.signum() > 0)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new ProviderDashboard(p.getId(), p.getFarmName(), pendingOrders, pendingSubs,
                sheet.totalStops(), deliveryService.dayAmount(sheet), dues, activeSubs);
    }

    @Transactional(readOnly = true)
    public ProviderMonthly providerMonthly(Long providerUserId, YearMonth ym) {
        Provider p = providerService.mine(providerUserId);
        LocalDate from = ym.atDay(1), to = ym.atEndOfMonth();
        ZoneId zone = clock.getZone();
        Instant fromInst = from.atStartOfDay(zone).toInstant();
        Instant toInst = to.plusDays(1).atStartOfDay(zone).toInstant();

        List<Delivery> delList = deliveries.findByProviderIdAndDeliveryDateBetween(p.getId(), from, to);
        BigDecimal deliveredAmt = BigDecimal.ZERO;
        Map<Long, ProductTotal> byProduct = new LinkedHashMap<>();
        Map<LocalDate, BigDecimal> byDay = new TreeMap<>();
        Set<Long> customers = new HashSet<>();

        for (Delivery d : delList) {
            if (d.getStatus() == DeliveryStatus.SKIPPED) continue;
            customers.add(d.getCustomer().getId());
            if (d.getStatus() == DeliveryStatus.DELIVERED) {
                deliveredAmt = deliveredAmt.add(d.getAmount());
                byDay.merge(d.getDeliveryDate(), d.getAmount(), BigDecimal::add);
                byProduct.merge(d.getProduct().getId(),
                        new ProductTotal(d.getProduct().getId(), d.getProduct().getName(), d.getProduct().getUnit(), d.getQuantity(), d.getAmount()),
                        (a, b) -> new ProductTotal(a.productId(), a.productName(), a.unit(), a.quantity().add(b.quantity()), a.amount().add(b.amount())));
            }
        }

        List<Payment> payList = payments.findByProviderIdOrderByCreatedAtDesc(p.getId()).stream()
                .filter(x -> x.getStatus() == PaymentStatus.SUCCESS
                        && !x.getCreatedAt().isBefore(fromInst) && x.getCreatedAt().isBefore(toInst))
                .toList();
        BigDecimal cash = BigDecimal.ZERO, online = BigDecimal.ZERO, fees = BigDecimal.ZERO;
        for (Payment pay : payList) {
            if (pay.getMode() == PaymentMode.CASH) cash = cash.add(pay.getAmount());
            else online = online.add(pay.getAmount());
            fees = fees.add(pay.getPlatformFee());
        }

        BigDecimal dues = ledger.balancesForProvider(p.getId()).stream()
                .map(r -> (BigDecimal) r[1]).filter(b -> b.signum() > 0)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int activeSubs = (int) subs.countByProviderIdAndStatus(p.getId(), SubscriptionStatus.ACTIVE);
        List<DailyAmount> daily = byDay.entrySet().stream().map(e -> new DailyAmount(e.getKey(), e.getValue())).toList();

        return new ProviderMonthly(ym.toString(), deliveredAmt, cash.add(online), cash, online, fees, dues,
                activeSubs, customers.size(), new ArrayList<>(byProduct.values()), daily);
    }

    @Transactional(readOnly = true)
    public CustomerBill customerBill(Long customerId, Long providerId, YearMonth ym) {
        User c = users.findById(customerId).orElseThrow(() -> Errors.notFound("User"));
        Provider p = providers.findById(providerId).orElseThrow(() -> Errors.notFound("Provider"));
        LocalDate from = ym.atDay(1), to = ym.atEndOfMonth();

        BigDecimal opening = ledger.balanceBefore(providerId, customerId, from);
        List<LedgerEntry> entries = ledger.findByProviderIdAndCustomerIdAndEntryDateBetweenOrderByEntryDateAscIdAsc(
                providerId, customerId, from, to);
        BigDecimal charges = BigDecimal.ZERO, paid = BigDecimal.ZERO;
        for (LedgerEntry e : entries) {
            if (e.getAmount().signum() > 0) charges = charges.add(e.getAmount());
            else paid = paid.add(e.getAmount().abs());
        }
        BigDecimal closing = opening.add(charges).subtract(paid);

        List<DeliveryDto> dels = deliveries.findByCustomerIdAndDeliveryDateBetweenOrderByDeliveryDateAsc(customerId, from, to)
                .stream().filter(d -> d.getProvider().getId().equals(providerId)).map(Mapper::delivery).toList();

        return new CustomerBill(ym.toString(), p.getId(), p.getFarmName(), c.getId(), c.getName(), c.getPhone(),
                opening, charges, paid, closing, dels, entries.stream().map(Mapper::ledger).toList());
    }

    @Transactional(readOnly = true)
    public AdminSummary adminSummary() {
        YearMonth ym = YearMonth.now(clock);
        ZoneId zone = clock.getZone();
        Instant from = ym.atDay(1).atStartOfDay(zone).toInstant();
        Instant to = ym.atEndOfMonth().plusDays(1).atStartOfDay(zone).toInstant();
        return new AdminSummary(
                users.countByRole(Role.CUSTOMER),
                providers.count(),
                providers.countByVerifiedFalse(),
                subs.countByStatus(SubscriptionStatus.ACTIVE),
                payments.totalCollected(from, to),
                payments.totalPlatformFee(from, to));
    }
}
