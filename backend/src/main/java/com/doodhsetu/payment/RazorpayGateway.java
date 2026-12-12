package com.doodhsetu.payment;

import com.doodhsetu.config.AppProperties;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Razorpay integration.
 * - mode=mock : no network, fake order ids, signature "mock_ok" accepted (for development).
 * - mode=live : real Razorpay Orders API. If the provider has a Route linked account,
 *               the provider's share is transferred automatically and the platform keeps the commission.
 */
@Component
public class RazorpayGateway {

    private final AppProperties.Razorpay cfg;
    private final RestClient http;

    public RazorpayGateway(AppProperties props) {
        this.cfg = props.razorpay();
        this.http = RestClient.builder().baseUrl("https://api.razorpay.com/v1").build();
    }

    public boolean isMock() {
        return !"live".equalsIgnoreCase(cfg.mode());
    }

    public String keyId() {
        return isMock() ? "rzp_test_mock" : cfg.keyId();
    }

    /** Creates an order; amounts in rupees. Returns gateway order id. */
    @SuppressWarnings("unchecked")
    public String createOrder(BigDecimal amount, BigDecimal providerShare, String linkedAccountId, String receipt) {
        if (isMock()) return "order_mock_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);

        Map<String, Object> body = new java.util.HashMap<>();
        body.put("amount", toPaise(amount));
        body.put("currency", "INR");
        body.put("receipt", receipt);
        if (linkedAccountId != null && !linkedAccountId.isBlank()) {
            List<Map<String, Object>> transfers = new ArrayList<>();
            transfers.add(Map.of("account", linkedAccountId, "amount", toPaise(providerShare), "currency", "INR"));
            body.put("transfers", transfers);
        }
        Map<String, Object> res = http.post().uri("/orders")
                .headers(h -> h.setBasicAuth(cfg.keyId(), cfg.keySecret()))
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve().body(Map.class);
        return (String) res.get("id");
    }

    /** Verifies checkout signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
    public boolean verifySignature(String orderId, String paymentId, String signature) {
        if (isMock()) return "mock_ok".equals(signature);
        return constantTimeEquals(hmac(orderId + "|" + paymentId, cfg.keySecret()), signature);
    }

    public boolean verifyWebhook(String payload, String signature) {
        if (isMock()) return true;
        return constantTimeEquals(hmac(payload, cfg.webhookSecret()), signature);
    }

    private static long toPaise(BigDecimal rupees) {
        return rupees.movePointRight(2).setScale(0, java.math.RoundingMode.HALF_UP).longValueExact();
    }

    private static String hmac(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) return false;
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
