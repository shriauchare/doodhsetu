package com.doodhsetu.domain;

/** All domain enums in one place for easy reference. */
public final class Enums {
    private Enums() {}

    public enum Role { CUSTOMER, PROVIDER, DELIVERY, ADMIN }

    public enum Language { EN, HI, MR }

    public enum AnimalType { COW, BUFFALO, GOAT, SHEEP, CAMEL, HEN, DUCK, OTHER }

    public enum ProductCategory { MILK, CURD, PANEER, GHEE, BUTTER, BUTTERMILK, KHOVA, CHEESE, SWEETS, EGGS, CHICKEN, VEGETABLES, OTHER }

    /** Unit in which price is quoted. Price is per 1 unit. */
    public enum Unit { LITRE, ML_500, KG, GRAM_500, GRAM_250, PIECE, DOZEN, PACKET }

    public enum PlanType {
        ONE_DAY(1), WEEKLY(7), MONTHLY(30), YEARLY(365);
        public final int days;
        PlanType(int days) { this.days = days; }
    }

    public enum Slot { MORNING, EVENING }

    public enum SubscriptionStatus { PENDING, ACTIVE, PAUSED, REJECTED, CANCELLED, COMPLETED }

    public enum OrderStatus { REQUESTED, CONFIRMED, REJECTED, DELIVERED, CANCELLED }

    public enum DeliveryStatus { SCHEDULED, DELIVERED, SKIPPED }

    public enum PaymentMode { CASH, ONLINE }

    public enum PaymentStatus { CREATED, SUCCESS, FAILED }

    public enum LedgerType { CHARGE, PAYMENT, ADJUSTMENT }

    public enum NotificationChannel { SMS, WHATSAPP }
}
