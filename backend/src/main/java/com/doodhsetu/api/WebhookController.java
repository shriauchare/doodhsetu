package com.doodhsetu.api;

import com.doodhsetu.notify.WhatsAppGateway;
import com.doodhsetu.service.WhatsAppBotService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Webhooks for WhatsApp Cloud API (plus a dev simulator endpoint). */
@RestController
@RequestMapping("/api/webhooks")
public class WebhookController {

    private final WhatsAppGateway wa;
    private final WhatsAppBotService bot;

    public WebhookController(WhatsAppGateway wa, WhatsAppBotService bot) {
        this.wa = wa;
        this.bot = bot;
    }

    /** Meta WhatsApp webhook verification handshake. */
    @GetMapping("/whatsapp")
    public ResponseEntity<String> verifyWhatsApp(
            @RequestParam("hub.mode") String mode,
            @RequestParam("hub.verify_token") String token,
            @RequestParam("hub.challenge") String challenge) {
        if ("subscribe".equals(mode) && wa.verifyToken().equals(token)) {
            return ResponseEntity.ok(challenge);
        }
        return ResponseEntity.status(403).body("Forbidden");
    }

    /** Meta WhatsApp incoming message webhook. */
    @PostMapping("/whatsapp")
    @SuppressWarnings("unchecked")
    public Map<String, String> incomingWhatsApp(@RequestBody Map<String, Object> payload) {
        try {
            List<Map<String, Object>> entries = (List<Map<String, Object>>) payload.get("entry");
            if (entries != null) {
                for (var entry : entries) {
                    var changes = (List<Map<String, Object>>) entry.get("changes");
                    if (changes == null) continue;
                    for (var ch : changes) {
                        var value = (Map<String, Object>) ch.get("value");
                        var messages = value == null ? null : (List<Map<String, Object>>) value.get("messages");
                        if (messages == null) continue;
                        for (var msg : messages) {
                            String from = (String) msg.get("from");
                            var textObj = (Map<String, Object>) msg.get("text");
                            String body = textObj == null ? "" : (String) textObj.get("body");
                            if (from != null) bot.handleIncoming(from, body);
                        }
                    }
                }
            }
        } catch (Exception ignored) {
            // always return 200 to Meta so it doesn't retry non-text events
        }
        return Map.of("status", "ok");
    }

    /** Dev helper: simulate a customer WhatsApp message and get the bot reply immediately. */
    @PostMapping("/whatsapp/simulate")
    public Map<String, String> simulate(@RequestBody Map<String, String> body) {
        String reply = bot.handleIncoming(body.get("phone"), body.get("message"));
        return Map.of("reply", reply);
    }
}
