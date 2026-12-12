package com.doodhsetu.service;

import com.doodhsetu.config.Errors;
import com.doodhsetu.domain.*;
import com.doodhsetu.domain.Enums.LedgerType;
import com.doodhsetu.domain.Enums.PaymentMode;
import com.doodhsetu.repo.LedgerEntryRepository;
import com.doodhsetu.repo.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Digital khata (ledger) between a provider and a customer. */
@Service
public class KhataService {

    private final LedgerEntryRepository ledger;
    private final UserRepository users;

    public KhataService(LedgerEntryRepository ledger, UserRepository users) {
        this.ledger = ledger;
        this.users = users;
    }

    @Transactional
    public void chargeDelivery(Delivery d) {
        if (ledger.existsByDeliveryId(d.getId())) return;
        LedgerEntry e = base(d.getProvider(), d.getCustomer(), d.getDeliveryDate());
        e.setType(LedgerType.CHARGE);
        e.setAmount(d.getAmount());
        e.setDeliveryId(d.getId());
        e.setDescription(d.getProduct().getName() + " x " + d.getQuantity().stripTrailingZeros().toPlainString()
                + " (" + d.getSlot().name().toLowerCase() + ")");
        ledger.save(e);
    }

    /** Reverses a delivery charge (e.g. provider marked delivered by mistake). */
    @Transactional
    public void reverseDelivery(Delivery d) {
        LedgerEntry e = base(d.getProvider(), d.getCustomer(), d.getDeliveryDate());
        e.setType(LedgerType.ADJUSTMENT);
        e.setAmount(d.getAmount().negate());
        e.setDescription("Reversal: " + d.getProduct().getName() + " not delivered");
        ledger.save(e);
    }

    @Transactional
    public void recordPayment(Payment p, LocalDate date) {
        LedgerEntry e = base(p.getProvider(), p.getCustomer(), date);
        e.setType(LedgerType.PAYMENT);
        e.setAmount(p.getAmount().negate());
        e.setPaymentMode(p.getMode());
        e.setPaymentId(p.getId());
        e.setDescription(p.getMode() == PaymentMode.CASH ? "Cash received" : "Online payment");
        ledger.save(e);
    }

    @Transactional
    public void adjust(Provider provider, Long customerId, BigDecimal amount, String note, LocalDate date) {
        User c = users.findById(customerId).orElseThrow(() -> Errors.notFound("Customer"));
        LedgerEntry e = base(provider, c, date);
        e.setType(LedgerType.ADJUSTMENT);
        e.setAmount(amount);
        e.setDescription(note == null ? "Adjustment" : note);
        ledger.save(e);
    }

    public BigDecimal balance(Long providerId, Long customerId) {
        return ledger.balance(providerId, customerId);
    }

    private LedgerEntry base(Provider p, User c, LocalDate date) {
        LedgerEntry e = new LedgerEntry();
        e.setProvider(p);
        e.setCustomer(c);
        e.setEntryDate(date);
        return e;
    }
}
