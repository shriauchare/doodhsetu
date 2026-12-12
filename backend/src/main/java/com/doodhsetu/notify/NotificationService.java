package com.doodhsetu.notify;

import com.doodhsetu.domain.Enums.Language;
import com.doodhsetu.domain.Enums.NotificationChannel;
import com.doodhsetu.domain.NotificationLog;
import com.doodhsetu.domain.User;
import com.doodhsetu.repo.NotificationLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.EnumMap;
import java.util.Map;

/**
 * All customer/provider notifications in English, Hindi and Marathi.
 * Each message is sent on WhatsApp (if user opted in) and important ones also as SMS.
 */
@Service
public class NotificationService {
    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final SmsGateway sms;
    private final WhatsAppGateway whatsapp;
    private final NotificationLogRepository logs;

    private static final Map<String, Map<Language, String>> T = Map.of(
            "ORDER_REQUESTED", lang(
                    "GavranSetu: New order request - %s x %s for %s from %s. Please confirm in the app.",
                    "गावरानसेतु: नया ऑर्डर - %s x %s, %s के लिए, ग्राहक %s. कृपया ऐप में कन्फर्म करें.",
                    "गावरानसेतु: नवीन ऑर्डर - %s x %s, %s साठी, ग्राहक %s. कृपया ॲपमध्ये कन्फर्म करा."),
            "ORDER_STATUS", lang(
                    "GavranSetu: Your order for %s on %s is %s by %s.",
                    "गावरानसेतु: %s का आपका ऑर्डर (%s) %s - %s.",
                    "गावरानसेतु: %s ची तुमची ऑर्डर (%s) %s - %s."),
            "SUB_REQUESTED", lang(
                    "GavranSetu: New %s plan request - %s %s daily from %s. Please accept in the app.",
                    "गावरानसेतु: नया %s प्लान अनुरोध - रोज़ %s %s, ग्राहक %s. कृपया ऐप में स्वीकार करें.",
                    "गावरानसेतु: नवीन %s प्लॅन विनंती - दररोज %s %s, ग्राहक %s. कृपया ॲपमध्ये स्वीकारा."),
            "SUB_STATUS", lang(
                    "GavranSetu: Your %s plan for %s is %s by %s.",
                    "गावरानसेतु: %s प्लान (%s) %s - %s.",
                    "गावरानसेतु: %s प्लॅन (%s) %s - %s."),
            "PAYMENT_REMINDER", lang(
                    "GavranSetu: Namaste %s, Rs %s is pending for %s. Pay by cash or online: %s",
                    "गावरानसेतु: नमस्ते %s, %s रुपये %s को बकाया हैं. नकद या ऑनलाइन भुगतान करें: %s",
                    "गावरानसेतु: नमस्कार %s, %s रुपये %s यांना बाकी आहेत. रोख किंवा ऑनलाइन भरा: %s"),
            "PAYMENT_RECEIVED", lang(
                    "GavranSetu: Payment of Rs %s received by %s (%s). Balance due: Rs %s. Thank you!",
                    "गावरानसेतु: %s रुपये का भुगतान %s को मिला (%s). बाकी: %s रुपये. धन्यवाद!",
                    "गावरानसेतु: %s रुपये पेमेंट %s यांना मिळाले (%s). बाकी: %s रुपये. धन्यवाद!"),
            "MONTHLY_BILL", lang(
                    "GavranSetu: Bill for %s from %s: Rs %s. Total due: Rs %s. Pay: %s",
                    "गावरानसेतु: %s का बिल, %s: %s रुपये. कुल बकाया: %s रुपये. भुगतान: %s",
                    "गावरानसेतु: %s चे बिल, %s: %s रुपये. एकूण बाकी: %s रुपये. पेमेंट: %s"),
            "DELIVERY_DONE", lang(
                    "GavranSetu: Delivered today - %s x %s by %s. Rs %s added to your khata.",
                    "गावरानसेतु: आज डिलीवर - %s x %s, %s द्वारा. %s रुपये खाते में जुड़े.",
                    "गावरानसेतु: आज डिलिव्हरी - %s x %s, %s कडून. %s रुपये खात्यात जमा.")
    );

    public NotificationService(SmsGateway sms, WhatsAppGateway whatsapp, NotificationLogRepository logs) {
        this.sms = sms;
        this.whatsapp = whatsapp;
        this.logs = logs;
    }

    private static Map<Language, String> lang(String en, String hi, String mr) {
        Map<Language, String> m = new EnumMap<>(Language.class);
        m.put(Language.EN, en);
        m.put(Language.HI, hi);
        m.put(Language.MR, mr);
        return m;
    }

    public String render(String template, Language language, Object... args) {
        Map<Language, String> m = T.get(template);
        String fmt = m.getOrDefault(language == null ? Language.EN : language, m.get(Language.EN));
        return String.format(fmt, args);
    }

    /** WhatsApp only (falls back to SMS if user has not opted in to WhatsApp). */
    public void notify(User to, String template, Object... args) {
        String msg = render(template, to.getLanguage(), args);
        if (to.isWhatsappOptIn()) {
            send(NotificationChannel.WHATSAPP, to.getPhone(), template, msg);
        } else {
            send(NotificationChannel.SMS, to.getPhone(), template, msg);
        }
    }

    /** Important messages (payment reminders, bills): both SMS and WhatsApp. */
    public void notifyImportant(User to, String template, Object... args) {
        String msg = render(template, to.getLanguage(), args);
        send(NotificationChannel.SMS, to.getPhone(), template, msg);
        if (to.isWhatsappOptIn()) send(NotificationChannel.WHATSAPP, to.getPhone(), template, msg);
    }

    public void sendRawWhatsApp(String phone, String text) {
        send(NotificationChannel.WHATSAPP, phone, "BOT_REPLY", text);
    }

    private void send(NotificationChannel ch, String phone, String template, String msg) {
        NotificationLog l = new NotificationLog();
        l.setChannel(ch);
        l.setPhone(phone);
        l.setTemplate(template);
        l.setMessage(msg);
        try {
            if (ch == NotificationChannel.SMS) sms.send(phone, msg);
            else whatsapp.sendText(phone, msg);
            l.setSuccess(true);
        } catch (Exception e) {
            log.warn("Notification {} to {} failed: {}", ch, phone, e.getMessage());
            l.setSuccess(false);
            l.setError(e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage().substring(0, Math.min(490, e.getMessage().length())));
        }
        logs.save(l);
    }
}
