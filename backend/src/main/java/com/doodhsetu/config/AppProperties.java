package com.doodhsetu.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String timezone,
        Jwt jwt,
        Otp otp,
        Commission commission,
        Cors cors,
        boolean seedDemoData,
        Sms sms,
        WhatsApp whatsapp,
        Razorpay razorpay
) {
    public record Jwt(String secret, int expiryDays) {}

    public record Otp(int length, int expiryMinutes, int maxAttempts, int maxPerHour, boolean devMode) {}

    public record Commission(BigDecimal onlinePercent) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Sms(String provider, String msg91AuthKey, String msg91SenderId,
                      String msg91OtpTemplateId, String msg91FlowTemplateId) {}

    public record WhatsApp(String provider, String metaPhoneNumberId, String metaAccessToken, String metaVerifyToken) {}

    public record Razorpay(String mode, String keyId, String keySecret, String webhookSecret) {}
}
