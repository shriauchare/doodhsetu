package com.doodhsetu.api;

import com.doodhsetu.domain.Enums.*;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** All request / response DTOs of the REST API. */
public final class Dto {
    private Dto() {}

    // ---------- Auth & user ----------
    public record OtpRequest(@NotBlank @Pattern(regexp = "^[6-9]\\d{9}$", message = "must be a valid 10 digit Indian mobile number") String phone) {}

    public record OtpSent(String message, int expiresInSeconds, String devOtp) {}

    public record OtpVerify(@NotBlank String phone, @NotBlank String otp, String name, String referralCode) {}

    public record AuthResponse(String token, UserDto user, boolean newUser, Long providerId) {}

    public record UserDto(Long id, String phone, String name, Role role, Language language, String address,
                          Double latitude, Double longitude, boolean whatsappOptIn, String referralCode, String photoUrl) {}

    public record UpdateProfile(@Size(max = 120) String name, Language language, @Size(max = 400) String address,
                                Double latitude, Double longitude, Boolean whatsappOptIn, String photoUrl) {}

    // ---------- Provider ----------
    public record ProviderRequest(@NotBlank @Size(max = 150) String farmName, @Size(max = 2000) String description,
                                  @Size(max = 400) String address, @Size(max = 80) String city, @Size(max = 10) String pincode,
                                  @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
                                  @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
                                  @DecimalMin("0.5") @DecimalMax("50") Double deliveryRadiusKm,
                                  String fssaiNumber, String upiId, String photoUrl,
                                  Boolean morningDelivery, Boolean eveningDelivery, LocalTime orderCutoffTime) {}

    public record ProviderSummary(Long id, String farmName, String city, String address, double latitude, double longitude,
                                  double distanceKm, double deliveryRadiusKm, boolean deliversToYou,
                                  double ratingAvg, int ratingCount, boolean verified, boolean featured, String photoUrl,
                                  List<String> animals, List<ProductCategory> categories, BigDecimal startingPrice) {}

    public record ProviderDetail(Long id, String farmName, String description, String address, String city, String pincode,
                                 double latitude, double longitude, Double distanceKm, double deliveryRadiusKm,
                                 String phone, String ownerName, String fssaiNumber, String upiId, String photoUrl,
                                 boolean verified, boolean featured, boolean morningDelivery, boolean eveningDelivery,
                                 LocalTime orderCutoffTime, double ratingAvg, int ratingCount,
                                 List<AnimalDto> animals, List<ProductDto> products, List<ReviewDto> reviews,
                                 String razorpayAccountId) {}

    public record AnimalRequest(@NotNull AnimalType type, @Size(max = 60) String breed, @Min(1) int count,
                                @Size(max = 500) String notes, String photoUrl) {}

    public record AnimalDto(Long id, AnimalType type, String breed, int count, String notes, String photoUrl) {}

    public record ProductRequest(@NotBlank @Size(max = 120) String name, @NotNull ProductCategory category,
                                 AnimalType animalSource, @NotNull Unit unit,
                                 @NotNull @DecimalMin("0.01") BigDecimal pricePerUnit,
                                 @NotNull @DecimalMin("0") BigDecimal dailyCapacity,
                                 @DecimalMin("0") @DecimalMax("90") BigDecimal weeklyDiscountPct,
                                 @DecimalMin("0") @DecimalMax("90") BigDecimal monthlyDiscountPct,
                                 @DecimalMin("0") @DecimalMax("90") BigDecimal yearlyDiscountPct,
                                 @Size(max = 200) String qualityInfo, @Size(max = 1000) String description,
                                 String photoUrl, Boolean subscriptionAllowed, Boolean active) {}

    public record ProductDto(Long id, Long providerId, String name, ProductCategory category, AnimalType animalSource,
                             Unit unit, BigDecimal pricePerUnit, BigDecimal dailyCapacity,
                             BigDecimal weeklyDiscountPct, BigDecimal monthlyDiscountPct, BigDecimal yearlyDiscountPct,
                             String qualityInfo, String description, String photoUrl,
                             boolean subscriptionAllowed, boolean active, BigDecimal availableTomorrow) {}

    public record PlanQuote(PlanType planType, int days, BigDecimal unitPrice, BigDecimal discountPct,
                            BigDecimal dailyAmount, BigDecimal totalAmount) {}

    // ---------- Subscriptions ----------
    public record SubscriptionRequest(@NotNull Long productId, @NotNull @DecimalMin("0.25") BigDecimal quantity,
                                      @NotNull Slot slot, @NotNull PlanType planType, @NotNull LocalDate startDate,
                                      @NotNull PaymentMode paymentMode, @Size(max = 400) String deliveryAddress,
                                      Double latitude, Double longitude, @Size(max = 300) String note) {}

    public record SubscriptionDto(Long id, Long customerId, String customerName, String customerPhone,
                                  Long providerId, String providerName, Long productId, String productName, Unit unit,
                                  BigDecimal quantity, Slot slot, PlanType planType, LocalDate startDate, LocalDate endDate,
                                  SubscriptionStatus status, PaymentMode paymentMode, BigDecimal unitPrice,
                                  BigDecimal discountPct, BigDecimal dailyAmount, BigDecimal estimatedTotal,
                                  String deliveryAddress, String note, String providerNote,
                                  List<PauseDto> pauses, Instant createdAt) {}

    public record PauseRequest(@NotNull LocalDate fromDate, @NotNull LocalDate toDate, @Size(max = 200) String reason) {}

    public record PauseDto(Long id, LocalDate fromDate, LocalDate toDate, String reason) {}

    public record DecisionRequest(@Size(max = 300) String note) {}

    public record ChangeQuantity(@NotNull @DecimalMin("0.25") BigDecimal quantity) {}

    // ---------- One-time / next-day orders ----------
    public record OrderCreate(@NotNull Long productId, @NotNull @DecimalMin("0.25") BigDecimal quantity,
                              @NotNull LocalDate deliveryDate, @NotNull Slot slot, @NotNull PaymentMode paymentMode,
                              @Size(max = 400) String deliveryAddress, Double latitude, Double longitude,
                              @Size(max = 300) String note) {}

    public record OrderDto(Long id, Long customerId, String customerName, String customerPhone,
                           Long providerId, String providerName, Long productId, String productName, Unit unit,
                           BigDecimal quantity, LocalDate deliveryDate, Slot slot, OrderStatus status,
                           PaymentMode paymentMode, BigDecimal unitPrice, BigDecimal amount,
                           String deliveryAddress, String note, String providerNote, Instant createdAt) {}

    // ---------- Deliveries ----------
    public record DeliveryDto(Long id, LocalDate deliveryDate, Slot slot, Long customerId, String customerName,
                              String customerPhone, String address, Double latitude, Double longitude,
                              Long providerId, String providerName, Long productId, String productName, Unit unit,
                              BigDecimal quantity, BigDecimal amount, DeliveryStatus status,
                              Long subscriptionId, Long orderId, String note) {}

    public record DeliveryUpdate(@NotNull DeliveryStatus status, @Size(max = 200) String note) {}

    // ---------- Khata & payments ----------
    public record LedgerEntryDto(Long id, LocalDate entryDate, LedgerType type, BigDecimal amount,
                                 PaymentMode paymentMode, String description) {}

    public record KhataDto(Long providerId, String providerName, Long customerId, String customerName,
                           String customerPhone, BigDecimal balance, List<LedgerEntryDto> entries) {}

    public record DueDto(Long customerId, String customerName, String customerPhone, BigDecimal balance) {}

    public record CashPayment(@NotNull Long customerId, @NotNull @DecimalMin("1") BigDecimal amount, @Size(max = 300) String note) {}

    public record OnlinePaymentInit(@NotNull Long providerId, @NotNull @DecimalMin("1") BigDecimal amount) {}

    public record OnlinePaymentOrder(Long paymentId, String gatewayOrderId, String keyId, BigDecimal amount,
                                     BigDecimal platformFee, boolean mock) {}

    public record OnlinePaymentVerify(@NotBlank String gatewayOrderId, @NotBlank String gatewayPaymentId, @NotBlank String signature) {}

    public record PaymentDto(Long id, Long customerId, String customerName, Long providerId, String providerName,
                             BigDecimal amount, BigDecimal platformFee, BigDecimal providerAmount,
                             PaymentMode mode, PaymentStatus status, String note, Instant createdAt) {}

    // ---------- Reviews ----------
    public record ReviewRequest(@Min(1) @Max(5) int rating, @Size(max = 1000) String comment) {}

    public record ReviewDto(Long id, String customerName, int rating, String comment, Instant createdAt) {}

    // ---------- Reports ----------
    public record DailySheet(LocalDate date, int totalStops, List<ProductTotal> productTotals, List<DeliveryDto> deliveries) {}

    public record ProductTotal(Long productId, String productName, Unit unit, BigDecimal quantity, BigDecimal amount) {}

    public record ProviderMonthly(String month, BigDecimal deliveredAmount, BigDecimal collected, BigDecimal collectedCash,
                                  BigDecimal collectedOnline, BigDecimal platformFees, BigDecimal outstandingDues,
                                  int activeSubscriptions, int customers, List<ProductTotal> productTotals,
                                  List<DailyAmount> daily) {}

    public record DailyAmount(LocalDate date, BigDecimal amount) {}

    public record CustomerBill(String month, Long providerId, String providerName, Long customerId, String customerName,
                               String customerPhone, BigDecimal openingBalance, BigDecimal charges, BigDecimal payments,
                               BigDecimal closingBalance, List<DeliveryDto> deliveries, List<LedgerEntryDto> entries) {}

    public record AdminSummary(long customers, long providers, long pendingVerification, long activeSubscriptions,
                               BigDecimal collectedThisMonth, BigDecimal platformFeesThisMonth) {}

    public record ProviderDashboard(Long providerId, String farmName, int pendingOrders, int pendingSubscriptions,
                                    int todayStops, BigDecimal todayAmount, BigDecimal outstandingDues,
                                    int activeSubscriptions) {}
}
