package com.doodhsetu.service;

import com.doodhsetu.api.Dto.PauseRequest;
import com.doodhsetu.domain.Delivery;
import com.doodhsetu.domain.Enums.SubscriptionStatus;
import com.doodhsetu.domain.Subscription;
import com.doodhsetu.domain.User;
import com.doodhsetu.notify.NotificationService;
import com.doodhsetu.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

/**
 * Interactive WhatsApp bot for customers.
 * Supports:
 *  - "1" or "pause"  -> pause all active subscriptions for tomorrow
 *  - "2" or "bill"   -> show pending dues across providers
 *  - "3" or "today"  -> show today's scheduled/delivered items
 *  - anything else   -> show menu
 */
@Service
public class WhatsAppBotService {

    private final UserRepository users;
    private final SubscriptionRepository subs;
    private final DeliveryRepository deliveries;
    private final LedgerEntryRepository ledger;
    private final ProviderRepository providers;
    private final SubscriptionService subscriptionService;
    private final NotificationService notify;
    private final Clock clock;

    public WhatsAppBotService(UserRepository users, SubscriptionRepository subs, DeliveryRepository deliveries,
                              LedgerEntryRepository ledger, ProviderRepository providers,
                              SubscriptionService subscriptionService, NotificationService notify, Clock clock) {
        this.users = users;
        this.subs = subs;
        this.deliveries = deliveries;
        this.ledger = ledger;
        this.providers = providers;
        this.subscriptionService = subscriptionService;
        this.notify = notify;
        this.clock = clock;
    }

    @Transactional
    public String handleIncoming(String rawPhone, String text) {
        String phone = AuthService.normalize(rawPhone);
        User user = users.findByPhone(phone).orElse(null);
        String reply;
        if (user == null) {
            reply = "Namaste! Welcome to GavranSetu. Download the app or visit https://gavransetu.in to register with this mobile number.";
        } else {
            String cmd = text == null ? "" : text.trim().toLowerCase(Locale.ROOT);
            if (cmd.equals("1") || cmd.contains("pause") || cmd.contains("band") || cmd.contains("skip")) {
                reply = pauseTomorrow(user);
            } else if (cmd.equals("2") || cmd.contains("bill") || cmd.contains("due") || cmd.contains("khata")) {
                reply = duesSummary(user);
            } else if (cmd.equals("3") || cmd.contains("today") || cmd.contains("aaj")) {
                reply = todaySummary(user);
            } else {
                reply = menu(user);
            }
        }
        notify.sendRawWhatsApp(phone, reply);
        return reply;
    }

    private String pauseTomorrow(User user) {
        LocalDate tomorrow = LocalDate.now(clock).plusDays(1);
        List<Subscription> active = subs.findByCustomerIdOrderByCreatedAtDesc(user.getId()).stream()
                .filter(s -> s.getStatus() == SubscriptionStatus.ACTIVE && !s.isPausedOn(tomorrow)).toList();
        if (active.isEmpty()) return "You have no active deliveries scheduled for tomorrow (" + tomorrow + ").";
        int count = 0;
        for (Subscription s : active) {
            subscriptionService.pause(user.getId(), s.getId(), new PauseRequest(tomorrow, tomorrow, "Paused via WhatsApp"));
            count++;
        }
        return "Done! Paused " + count + " plan(s) for tomorrow (" + tomorrow + "). Your plan end date has been extended by 1 day.";
    }

    private String duesSummary(User user) {
        List<Object[]> rows = ledger.balancesForCustomer(user.getId());
        if (rows.isEmpty()) return "Your khata balance is Rs 0. No pending dues.";
        StringBuilder sb = new StringBuilder("Your GavranSetu Khata:\n");
        BigDecimal total = BigDecimal.ZERO;
        for (Object[] r : rows) {
            Long pid = ((Number) r[0]).longValue();
            BigDecimal bal = (BigDecimal) r[1];
            total = total.add(bal);
            String farm = providers.findById(pid).map(p -> p.getFarmName()).orElse("Provider #" + pid);
            sb.append("- ").append(farm).append(": Rs ").append(bal).append("\n");
        }
        sb.append("Total due: Rs ").append(total).append("\nPay online at https://gavransetu.in");
        return sb.toString();
    }

    private String todaySummary(User user) {
        LocalDate today = LocalDate.now(clock);
        List<Delivery> list = deliveries.findByCustomerIdAndDeliveryDate(user.getId(), today);
        if (list.isEmpty()) return "No deliveries scheduled for today (" + today + ").";
        StringBuilder sb = new StringBuilder("Deliveries for today (" + today + "):\n");
        for (Delivery d : list) {
            sb.append("- ").append(d.getProduct().getName()).append(" x ")
                    .append(d.getQuantity().stripTrailingZeros().toPlainString())
                    .append(" (").append(d.getSlot().name().toLowerCase()).append(") - ")
                    .append(d.getStatus().name()).append("\n");
        }
        return sb.toString();
    }

    private String menu(User user) {
        return """
                Namaste %s! Welcome to GavranSetu Bot.
                Reply with a number:
                1 - Pause tomorrow's milk delivery
                2 - Check my pending bill / khata
                3 - Today's delivery status
                """.formatted(SubscriptionService.nameOf(user));
    }
}
