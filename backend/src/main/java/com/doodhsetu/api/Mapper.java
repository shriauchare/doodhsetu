package com.doodhsetu.api;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.domain.*;
import com.doodhsetu.domain.Enums.PlanType;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/** Entity -> DTO mapping. Call inside a transaction (touches lazy relations). */
public final class Mapper {
    private Mapper() {}

    public static UserDto user(User u) {
        return new UserDto(u.getId(), u.getPhone(), u.getName(), u.getRole(), u.getLanguage(), u.getAddress(),
                u.getLatitude(), u.getLongitude(), u.isWhatsappOptIn(), u.getReferralCode(), u.getPhotoUrl());
    }

    public static AnimalDto animal(Animal a) {
        return new AnimalDto(a.getId(), a.getType(), a.getBreed(), a.getCount(), a.getNotes(), a.getPhotoUrl());
    }

    public static ProductDto product(Product p, BigDecimal availableTomorrow) {
        return new ProductDto(p.getId(), p.getProvider().getId(), p.getName(), p.getCategory(), p.getAnimalSource(),
                p.getUnit(), p.getPricePerUnit(), p.getDailyCapacity(), p.getWeeklyDiscountPct(),
                p.getMonthlyDiscountPct(), p.getYearlyDiscountPct(), p.getQualityInfo(), p.getDescription(),
                p.getPhotoUrl(), p.isSubscriptionAllowed(), p.isActive(), availableTomorrow);
    }

    public static ReviewDto review(Review r) {
        return new ReviewDto(r.getId(), r.getCustomer().getName(), r.getRating(), r.getComment(), r.getCreatedAt());
    }

    public static PauseDto pause(SubscriptionPause p) {
        return new PauseDto(p.getId(), p.getFromDate(), p.getToDate(), p.getReason());
    }

    public static SubscriptionDto subscription(Subscription s) {
        long days = s.getEndDate().toEpochDay() - s.getStartDate().toEpochDay() + 1;
        BigDecimal daily = s.dailyAmount().setScale(2, RoundingMode.HALF_UP);
        return new SubscriptionDto(s.getId(), s.getCustomer().getId(), s.getCustomer().getName(), s.getCustomer().getPhone(),
                s.getProvider().getId(), s.getProvider().getFarmName(), s.getProduct().getId(), s.getProduct().getName(),
                s.getProduct().getUnit(), s.getQuantity(), s.getSlot(), s.getPlanType(), s.getStartDate(), s.getEndDate(),
                s.getStatus(), s.getPaymentMode(), s.getUnitPrice(), s.getDiscountPct(), daily,
                daily.multiply(BigDecimal.valueOf(days)), s.getDeliveryAddress(), s.getNote(), s.getProviderNote(),
                s.getPauses().stream().map(Mapper::pause).toList(), s.getCreatedAt());
    }

    public static OrderDto order(OrderRequest o) {
        return new OrderDto(o.getId(), o.getCustomer().getId(), o.getCustomer().getName(), o.getCustomer().getPhone(),
                o.getProvider().getId(), o.getProvider().getFarmName(), o.getProduct().getId(), o.getProduct().getName(),
                o.getProduct().getUnit(), o.getQuantity(), o.getDeliveryDate(), o.getSlot(), o.getStatus(),
                o.getPaymentMode(), o.getUnitPrice(), o.getAmount(), o.getDeliveryAddress(), o.getNote(),
                o.getProviderNote(), o.getCreatedAt());
    }

    public static DeliveryDto delivery(Delivery d) {
        String address = null;
        Double lat = null, lng = null;
        if (d.getSubscription() != null) {
            address = d.getSubscription().getDeliveryAddress();
            lat = d.getSubscription().getLatitude();
            lng = d.getSubscription().getLongitude();
        } else if (d.getOrder() != null) {
            address = d.getOrder().getDeliveryAddress();
            lat = d.getOrder().getLatitude();
            lng = d.getOrder().getLongitude();
        }
        if (address == null) address = d.getCustomer().getAddress();
        return new DeliveryDto(d.getId(), d.getDeliveryDate(), d.getSlot(), d.getCustomer().getId(),
                d.getCustomer().getName(), d.getCustomer().getPhone(), address, lat, lng,
                d.getProvider().getId(), d.getProvider().getFarmName(), d.getProduct().getId(), d.getProduct().getName(),
                d.getProduct().getUnit(), d.getQuantity(), d.getAmount(), d.getStatus(),
                d.getSubscription() == null ? null : d.getSubscription().getId(),
                d.getOrder() == null ? null : d.getOrder().getId(), d.getNote());
    }

    public static LedgerEntryDto ledger(LedgerEntry l) {
        return new LedgerEntryDto(l.getId(), l.getEntryDate(), l.getType(), l.getAmount(), l.getPaymentMode(), l.getDescription());
    }

    public static PaymentDto payment(Payment p) {
        return new PaymentDto(p.getId(), p.getCustomer().getId(), p.getCustomer().getName(), p.getProvider().getId(),
                p.getProvider().getFarmName(), p.getAmount(), p.getPlatformFee(), p.getProviderAmount(), p.getMode(),
                p.getStatus(), p.getNote(), p.getCreatedAt());
    }

    public static List<PlanQuote> quotes(Product p, BigDecimal quantity) {
        return java.util.Arrays.stream(PlanType.values()).map(plan -> {
            BigDecimal disc = p.discountFor(plan);
            BigDecimal unit = discounted(p.getPricePerUnit(), disc);
            BigDecimal daily = unit.multiply(quantity).setScale(2, RoundingMode.HALF_UP);
            return new PlanQuote(plan, plan.days, unit, disc, daily, daily.multiply(BigDecimal.valueOf(plan.days)));
        }).toList();
    }

    public static BigDecimal discounted(BigDecimal price, BigDecimal discountPct) {
        return price.multiply(BigDecimal.valueOf(100).subtract(discountPct))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }
}
