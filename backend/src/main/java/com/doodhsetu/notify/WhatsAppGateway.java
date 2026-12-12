package com.doodhsetu.notify;

import com.doodhsetu.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Map;

/**
 * WhatsApp via Meta WhatsApp Cloud API. provider=log (dev) just logs.
 * NOTE: business-initiated messages outside the 24h window must use approved templates;
 * plain text works for replies within 24h of a customer message (bot conversations).
 */
@Component
public class WhatsAppGateway {
    private static final Logger log = LoggerFactory.getLogger(WhatsAppGateway.class);
    private final AppProperties.WhatsApp cfg;
    private final RestClient http = RestClient.create();

    public WhatsAppGateway(AppProperties props) {
        this.cfg = props.whatsapp();
    }

    public boolean isLive() {
        return "meta".equalsIgnoreCase(cfg.provider());
    }

    public String verifyToken() {
        return cfg.metaVerifyToken();
    }

    public void sendText(String phone, String text) {
        if (!isLive()) {
            log.info("[WHATSAPP-DEV] to {}:\n{}", phone, text);
            return;
        }
        Map<String, Object> body = Map.of(
                "messaging_product", "whatsapp",
                "to", "91" + phone,
                "type", "text",
                "text", Map.of("preview_url", false, "body", text));
        http.post().uri("https://graph.facebook.com/v21.0/{id}/messages", cfg.metaPhoneNumberId())
                .header("Authorization", "Bearer " + cfg.metaAccessToken())
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve().toBodilessEntity();
    }
}
