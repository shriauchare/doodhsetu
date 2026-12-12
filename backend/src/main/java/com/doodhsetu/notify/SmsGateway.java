package com.doodhsetu.notify;

import com.doodhsetu.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

/**
 * Sends SMS. provider=log (dev) just logs; provider=msg91 uses MSG91 (DLT-compliant Indian SMS).
 * MSG91 requires DLT registered templates - configure template ids in application.yml.
 */
@Component
public class SmsGateway {
    private static final Logger log = LoggerFactory.getLogger(SmsGateway.class);
    private final AppProperties.Sms cfg;
    private final RestClient http = RestClient.create();

    public SmsGateway(AppProperties props) {
        this.cfg = props.sms();
    }

    public void sendOtp(String phone, String otp) {
        if (!"msg91".equalsIgnoreCase(cfg.provider())) {
            log.info("[SMS-DEV] OTP for {} is {}", phone, otp);
            return;
        }
        http.post().uri("https://control.msg91.com/api/v5/otp?template_id={t}&mobile=91{m}&otp={o}",
                        cfg.msg91OtpTemplateId(), phone, otp)
                .header("authkey", cfg.msg91AuthKey())
                .retrieve().toBodilessEntity();
    }

    /** Generic text via MSG91 Flow; the flow template should contain a single variable ##message##. */
    public void send(String phone, String message) {
        if (!"msg91".equalsIgnoreCase(cfg.provider())) {
            log.info("[SMS-DEV] to {}: {}", phone, message);
            return;
        }
        Map<String, Object> body = Map.of(
                "template_id", cfg.msg91FlowTemplateId(),
                "short_url", "0",
                "recipients", List.of(Map.of("mobiles", "91" + phone, "message", message)));
        http.post().uri("https://control.msg91.com/api/v5/flow")
                .header("authkey", cfg.msg91AuthKey())
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve().toBodilessEntity();
    }
}
