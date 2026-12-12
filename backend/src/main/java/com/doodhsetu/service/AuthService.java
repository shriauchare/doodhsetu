package com.doodhsetu.service;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.api.Mapper;
import com.doodhsetu.config.AppProperties;
import com.doodhsetu.config.Errors;
import com.doodhsetu.domain.OtpCode;
import com.doodhsetu.domain.User;
import com.doodhsetu.notify.SmsGateway;
import com.doodhsetu.repo.OtpCodeRepository;
import com.doodhsetu.repo.ProviderRepository;
import com.doodhsetu.repo.UserRepository;
import com.doodhsetu.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;

@Service
public class AuthService {

    /** Demo accounts that accept OTP 123456 when dev-mode is on. */
    public static final String DEMO_OTP = "123456";

    private final UserRepository users;
    private final OtpCodeRepository otps;
    private final ProviderRepository providers;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final SmsGateway sms;
    private final AppProperties.Otp cfg;
    private final SecureRandom random = new SecureRandom();

    public AuthService(UserRepository users, OtpCodeRepository otps, ProviderRepository providers,
                       PasswordEncoder encoder, JwtService jwt, SmsGateway sms, AppProperties props) {
        this.users = users;
        this.otps = otps;
        this.providers = providers;
        this.encoder = encoder;
        this.jwt = jwt;
        this.sms = sms;
        this.cfg = props.otp();
    }

    @Transactional
    public OtpSent requestOtp(String phone) {
        phone = normalize(phone);
        long recent = otps.countByPhoneAndCreatedAtAfter(phone, Instant.now().minus(Duration.ofHours(1)));
        if (recent >= cfg.maxPerHour()) throw Errors.tooMany("Too many OTP requests. Try again after some time.");

        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < cfg.length(); i++) sb.append(random.nextInt(10));
        String code = sb.toString();

        OtpCode otp = new OtpCode();
        otp.setPhone(phone);
        otp.setCodeHash(encoder.encode(code));
        otp.setExpiresAt(Instant.now().plus(Duration.ofMinutes(cfg.expiryMinutes())));
        otps.save(otp);
        sms.sendOtp(phone, code);

        return new OtpSent("OTP sent to +91 " + phone, cfg.expiryMinutes() * 60, cfg.devMode() ? code : null);
    }

    @Transactional
    public AuthResponse verifyOtp(OtpVerify req) {
        String phone = normalize(req.phone());
        boolean ok = cfg.devMode() && DEMO_OTP.equals(req.otp());
        if (!ok) {
            OtpCode otp = otps.findFirstByPhoneAndUsedFalseOrderByCreatedAtDesc(phone)
                    .orElseThrow(() -> Errors.bad("Please request an OTP first"));
            if (otp.getExpiresAt().isBefore(Instant.now())) throw Errors.bad("OTP expired. Please request a new one.");
            if (otp.getAttempts() >= cfg.maxAttempts()) throw Errors.tooMany("Too many wrong attempts. Request a new OTP.");
            otp.setAttempts(otp.getAttempts() + 1);
            if (!encoder.matches(req.otp(), otp.getCodeHash())) {
                otps.save(otp);
                throw Errors.bad("Wrong OTP");
            }
            otp.setUsed(true);
            otps.save(otp);
        }

        boolean[] isNew = {false};
        final String p = phone;
        User user = users.findByPhone(phone).orElseGet(() -> {
            isNew[0] = true;
            User u = new User();
            u.setPhone(p);
            u.setReferralCode(newReferralCode());
            if (req.referralCode() != null && !req.referralCode().isBlank()) {
                users.findByReferralCode(req.referralCode().trim().toUpperCase()).ifPresent(r -> u.setReferredBy(r.getId()));
            }
            return u;
        });
        if (req.name() != null && !req.name().isBlank()) user.setName(req.name().trim());
        if (!user.isActive()) throw Errors.forbidden("Account disabled. Contact support.");
        user = users.save(user);
        return response(user, isNew[0]);
    }

    @Transactional(readOnly = true)
    public AuthResponse refresh(Long userId) {
        User u = users.findById(userId).orElseThrow(() -> Errors.notFound("User"));
        return response(u, false);
    }

    public AuthResponse response(User user, boolean isNew) {
        Long providerId = providers.findByUserId(user.getId()).map(p -> p.getId()).orElse(null);
        return new AuthResponse(jwt.issue(user), Mapper.user(user), isNew, providerId);
    }

    public static String normalize(String phone) {
        String digits = phone == null ? "" : phone.replaceAll("\\D", "");
        if (digits.length() == 12 && digits.startsWith("91")) digits = digits.substring(2);
        if (digits.length() == 11 && digits.startsWith("0")) digits = digits.substring(1);
        if (!digits.matches("^[6-9]\\d{9}$")) throw Errors.bad("Enter a valid 10 digit mobile number");
        return digits;
    }

    private String newReferralCode() {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        String code;
        do {
            StringBuilder sb = new StringBuilder("DS");
            for (int i = 0; i < 6; i++) sb.append(chars.charAt(random.nextInt(chars.length())));
            code = sb.toString();
        } while (users.findByReferralCode(code).isPresent());
        return code;
    }
}
