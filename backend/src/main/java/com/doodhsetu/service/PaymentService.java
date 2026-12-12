package com.doodhsetu.service;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.api.Mapper;
import com.doodhsetu.config.AppProperties;
import com.doodhsetu.config.Errors;
import com.doodhsetu.domain.*;
import com.doodhsetu.domain.Enums.PaymentMode;
import com.doodhsetu.domain.Enums.PaymentStatus;
import com.doodhsetu.notify.NotificationService;
import com.doodhsetu.payment.RazorpayGateway;
import com.doodhsetu.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.*;

@Service
public class PaymentService {

    private final PaymentRepository payments;
    private final LedgerEntryRepository ledger;
    private final ProviderRepository providers;
    private final UserRepository users;
    private final ProviderService providerService;
    private final KhataService khata;
    private final RazorpayGateway razorpay;
    private final NotificationService notify;
    private final BigDecimal commissionPct;
    private final Clock clock;

    public PaymentService(PaymentRepository payments, LedgerEntryRepository ledger, ProviderRepository providers,
                          UserRepository users, ProviderService providerService, KhataService khata,
                          RazorpayGateway razorpay, NotificationService notify, AppProperties props, Clock clock) {
        this.payments = payments;
        this.ledger = ledger;
        this.providers = providers;
        this.users = users;
        this.providerService = providerService;
        this.khata = khata;
        this.razorpay = razorpay;
        this.notify = notify;
        this.commissionPct = props.commission().onlinePercent();
        this.clock = clock;
    }

    /** Provider records a cash payment received from a customer (0% platform commission). */
    @Transactional
    public PaymentDto recordCash(Long providerUserId, CashPayment r) {
        Provider provider = providerService.mine(providerUserId);
        User customer = users.findById(r.customerId()).orElseThrow(() -> Errors.notFound("Customer"));
        Payment p = new Payment();
        p.setCustomer(customer);
        p.setProvider(provider);
        p.setAmount(r.amount().setScale(2, RoundingMode.HALF_UP));
        p.setPlatformFee(BigDecimal.ZERO);
        p.setProviderAmount(p.getAmount());
        p.setMode(PaymentMode.CASH);
        p.setStatus(PaymentStatus.SUCCESS);
        p.setNote(r.note());
        p.setRecordedBy(providerUserId);
        p = payments.save(p);

        khata.recordPayment(p, LocalDate.now(clock));
        BigDecimal bal = khata.balance(provider.getId(), customer.getId());
        notify.notify(customer, "PAYMENT_RECEIVED", p.getAmount(), provider.getFarmName(), "Cash", bal);
        return Mapper.payment(p);
    }

    /** Customer initiates an online payment (2% platform commission split via Razorpay Route). */
    @Transactional
    public OnlinePaymentOrder initOnline(Long customerId, OnlinePaymentInit r) {
        User customer = users.findById(customerId).orElseThrow(() -> Errors.notFound("User"));
        Provider provider = providers.findById(r.providerId()).orElseThrow(() -> Errors.notFound("Provider"));
        BigDecimal amt = r.amount().setScale(2, RoundingMode.HALF_UP);
        BigDecimal fee = amt.multiply(commissionPct).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal providerShare = amt.subtract(fee);

        Payment p = new Payment();
        p.setCustomer(customer);
        p.setProvider(provider);
        p.setAmount(amt);
        p.setPlatformFee(fee);
        p.setProviderAmount(providerShare);
        p.setMode(PaymentMode.ONLINE);
        p.setStatus(PaymentStatus.CREATED);
        p.setRecordedBy(customerId);
        p = payments.save(p);

        String gwOrderId = razorpay.createOrder(amt, providerShare, provider.getRazorpayAccountId(), "DS-" + p.getId());
        p.setGatewayOrderId(gwOrderId);
        payments.save(p);

        return new OnlinePaymentOrder(p.getId(), gwOrderId, razorpay.keyId(), amt, fee, razorpay.isMock());
    }

    @Transactional
    public PaymentDto verifyOnline(Long customerId, OnlinePaymentVerify r) {
        Payment p = payments.findByGatewayOrderId(r.gatewayOrderId()).orElseThrow(() -> Errors.notFound("Payment"));
        if (!p.getCustomer().getId().equals(customerId)) throw Errors.forbidden("Not your payment");
        if (p.getStatus() == PaymentStatus.SUCCESS) return Mapper.payment(p);
        if (!razorpay.verifySignature(r.gatewayOrderId(), r.gatewayPaymentId(), r.signature())) {
            p.setStatus(PaymentStatus.FAILED);
            payments.save(p);
            throw Errors.bad("Payment signature verification failed");
        }
        p.setGatewayPaymentId(r.gatewayPaymentId());
        p.setStatus(PaymentStatus.SUCCESS);
        payments.save(p);

        khata.recordPayment(p, LocalDate.now(clock));
        BigDecimal bal = khata.balance(p.getProvider().getId(), p.getCustomer().getId());
        notify.notify(p.getCustomer(), "PAYMENT_RECEIVED", p.getAmount(), p.getProvider().getFarmName(), "Online", bal);
        return Mapper.payment(p);
    }

    @Transactional(readOnly = true)
    public List<DueDto> providerDues(Long providerUserId) {
        Provider p = providerService.mine(providerUserId);
        List<DueDto> out = new ArrayList<>();
        for (Object[] row : ledger.balancesForProvider(p.getId())) {
            Long cid = ((Number) row[0]).longValue();
            BigDecimal bal = (BigDecimal) row[1];
            User c = users.findById(cid).orElse(null);
            if (c != null) out.add(new DueDto(cid, c.getName(), c.getPhone(), bal));
        }
        out.sort(Comparator.comparing(DueDto::balance).reversed());
        return out;
    }

    @Transactional(readOnly = true)
    public KhataDto providerCustomerKhata(Long providerUserId, Long customerId) {
        Provider p = providerService.mine(providerUserId);
        User c = users.findById(customerId).orElseThrow(() -> Errors.notFound("Customer"));
        return buildKhata(p, c);
    }

    @Transactional(readOnly = true)
    public List<KhataDto> customerKhatas(Long customerId) {
        User c = users.findById(customerId).orElseThrow(() -> Errors.notFound("User"));
        List<KhataDto> out = new ArrayList<>();
        for (Object[] row : ledger.balancesForCustomer(customerId)) {
            Long pid = ((Number) row[0]).longValue();
            providers.findById(pid).ifPresent(p -> out.add(buildKhata(p, c)));
        }
        return out;
    }

    private KhataDto buildKhata(Provider p, User c) {
        BigDecimal bal = ledger.balance(p.getId(), c.getId());
        List<LedgerEntryDto> entries = ledger.findByProviderIdAndCustomerIdOrderByEntryDateDescIdDesc(p.getId(), c.getId())
                .stream().limit(100).map(Mapper::ledger).toList();
        return new KhataDto(p.getId(), p.getFarmName(), c.getId(), c.getName(), c.getPhone(), bal, entries);
    }

    @Transactional
    public void sendReminder(Long providerUserId, Long customerId) {
        Provider p = providerService.mine(providerUserId);
        User c = users.findById(customerId).orElseThrow(() -> Errors.notFound("Customer"));
        BigDecimal bal = ledger.balance(p.getId(), c.getId());
        if (bal.signum() <= 0) throw Errors.bad("Customer has no pending dues");
        String payLink = "https://gavransetu.in/pay?provider=" + p.getId();
        notify.notifyImportant(c, "PAYMENT_REMINDER", SubscriptionService.nameOf(c), bal, p.getFarmName(), payLink);
    }

    @Transactional
    public int sendAllReminders() {
        int sent = 0;
        for (Object[] row : ledger.allPositiveDues()) {
            Long pid = ((Number) row[0]).longValue();
            Long cid = ((Number) row[1]).longValue();
            BigDecimal bal = (BigDecimal) row[2];
            if (bal.compareTo(BigDecimal.TEN) < 0) continue;
            Provider p = providers.findById(pid).orElse(null);
            User c = users.findById(cid).orElse(null);
            if (p == null || c == null) continue;
            notify.notifyImportant(c, "PAYMENT_REMINDER", SubscriptionService.nameOf(c), bal,
                    p.getFarmName(), "https://gavransetu.in/pay?provider=" + p.getId());
            sent++;
        }
        return sent;
    }

    @Transactional(readOnly = true)
    public List<PaymentDto> customerPayments(Long customerId) {
        return payments.findByCustomerIdOrderByCreatedAtDesc(customerId).stream().map(Mapper::payment).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentDto> providerPayments(Long providerUserId) {
        Provider p = providerService.mine(providerUserId);
        return payments.findByProviderIdOrderByCreatedAtDesc(p.getId()).stream().map(Mapper::payment).toList();
    }
}
