package com.doodhsetu.service;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.api.Mapper;
import com.doodhsetu.config.Errors;
import com.doodhsetu.domain.*;
import com.doodhsetu.domain.Enums.ProductCategory;
import com.doodhsetu.domain.Enums.Role;
import com.doodhsetu.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ProviderService {

    private final ProviderRepository providers;
    private final UserRepository users;
    private final AnimalRepository animals;
    private final ProductRepository products;
    private final ReviewRepository reviews;
    private final AvailabilityService availability;
    private final AuthService auth;
    private final Clock clock;

    public ProviderService(ProviderRepository providers, UserRepository users, AnimalRepository animals,
                           ProductRepository products, ReviewRepository reviews, AvailabilityService availability,
                           AuthService auth, Clock clock) {
        this.providers = providers;
        this.users = users;
        this.animals = animals;
        this.products = products;
        this.reviews = reviews;
        this.availability = availability;
        this.auth = auth;
        this.clock = clock;
    }

    // ------------------------------------------------------------------ registration

    /** Turns the logged-in user into a provider (or updates the profile). Returns a fresh token with PROVIDER role. */
    @Transactional
    public AuthResponse register(Long userId, ProviderRequest req) {
        User user = users.findById(userId).orElseThrow(() -> Errors.notFound("User"));
        Provider p = providers.findByUserId(userId).orElseGet(Provider::new);
        p.setUser(user);
        apply(p, req);
        providers.save(p);
        if (user.getRole() == Role.CUSTOMER) {
            user.setRole(Role.PROVIDER);
            users.save(user);
        }
        return auth.response(user, false);
    }

    @Transactional
    public ProviderDetail update(Long userId, ProviderRequest req) {
        Provider p = mine(userId);
        apply(p, req);
        return detail(providers.save(p), null, null);
    }

    @Transactional
    public ProviderDetail updateFarmPhoto(Long userId, String photoUrl) {
        Provider p = mine(userId);
        p.setPhotoUrl(photoUrl);
        return detail(providers.save(p), null, null);
    }

    private void apply(Provider p, ProviderRequest r) {
        p.setFarmName(r.farmName());
        p.setDescription(r.description());
        p.setAddress(r.address());
        p.setCity(r.city());
        p.setPincode(r.pincode());
        p.setLatitude(r.latitude());
        p.setLongitude(r.longitude());
        if (r.deliveryRadiusKm() != null) p.setDeliveryRadiusKm(r.deliveryRadiusKm());
        p.setFssaiNumber(r.fssaiNumber());
        p.setUpiId(r.upiId());
        p.setPhotoUrl(r.photoUrl());
        if (r.morningDelivery() != null) p.setMorningDelivery(r.morningDelivery());
        if (r.eveningDelivery() != null) p.setEveningDelivery(r.eveningDelivery());
        if (r.orderCutoffTime() != null) p.setOrderCutoffTime(r.orderCutoffTime());
    }

    public Provider mine(Long userId) {
        return providers.findByUserId(userId).orElseThrow(() -> Errors.notFound("Provider profile"));
    }

    @Transactional(readOnly = true)
    public ProviderDetail myDetail(Long userId) {
        return detail(mine(userId), null, null);
    }

    // ------------------------------------------------------------------ animals

    @Transactional
    public AnimalDto addAnimal(Long userId, AnimalRequest r) {
        Animal a = new Animal();
        a.setProvider(mine(userId));
        applyAnimal(a, r);
        return Mapper.animal(animals.save(a));
    }

    @Transactional
    public AnimalDto updateAnimal(Long userId, Long animalId, AnimalRequest r) {
        Animal a = ownedAnimal(userId, animalId);
        applyAnimal(a, r);
        return Mapper.animal(animals.save(a));
    }

    @Transactional
    public void deleteAnimal(Long userId, Long animalId) {
        animals.delete(ownedAnimal(userId, animalId));
    }

    private Animal ownedAnimal(Long userId, Long animalId) {
        Animal a = animals.findById(animalId).orElseThrow(() -> Errors.notFound("Animal"));
        if (!a.getProvider().getUser().getId().equals(userId)) throw Errors.forbidden("Not your animal");
        return a;
    }

    private void applyAnimal(Animal a, AnimalRequest r) {
        a.setType(r.type());
        a.setBreed(r.breed());
        a.setCount(r.count());
        a.setNotes(r.notes());
        a.setPhotoUrl(r.photoUrl());
    }

    // ------------------------------------------------------------------ products

    @Transactional(readOnly = true)
    public List<ProductDto> myProducts(Long userId) {
        LocalDate tomorrow = LocalDate.now(clock).plusDays(1);
        return products.findByProviderId(mine(userId).getId()).stream()
                .map(p -> Mapper.product(p, availability.available(p, tomorrow))).toList();
    }

    @Transactional
    public ProductDto addProduct(Long userId, ProductRequest r) {
        Product p = new Product();
        p.setProvider(mine(userId));
        applyProduct(p, r);
        p = products.save(p);
        return Mapper.product(p, p.getDailyCapacity());
    }

    @Transactional
    public ProductDto updateProduct(Long userId, Long productId, ProductRequest r) {
        Product p = ownedProduct(userId, productId);
        applyProduct(p, r);
        p = products.save(p);
        return Mapper.product(p, availability.available(p, LocalDate.now(clock).plusDays(1)));
    }

    /** Quick stock update - "today I have 40 litres". */
    @Transactional
    public ProductDto updateStock(Long userId, Long productId, BigDecimal dailyCapacity) {
        if (dailyCapacity == null || dailyCapacity.signum() < 0) throw Errors.bad("Stock must be 0 or more");
        Product p = ownedProduct(userId, productId);
        p.setDailyCapacity(dailyCapacity);
        p = products.save(p);
        return Mapper.product(p, availability.available(p, LocalDate.now(clock).plusDays(1)));
    }

    /** Quick photo update for a product. */
    @Transactional
    public ProductDto updatePhoto(Long userId, Long productId, String photoUrl) {
        Product p = ownedProduct(userId, productId);
        p.setPhotoUrl(photoUrl);
        p = products.save(p);
        return Mapper.product(p, availability.available(p, LocalDate.now(clock).plusDays(1)));
    }

    @Transactional
    public void deactivateProduct(Long userId, Long productId) {
        Product p = ownedProduct(userId, productId);
        p.setActive(false); // soft delete - keeps history for subscriptions / bills
        products.save(p);
    }

    private Product ownedProduct(Long userId, Long productId) {
        Product p = products.findById(productId).orElseThrow(() -> Errors.notFound("Product"));
        if (!p.getProvider().getUser().getId().equals(userId)) throw Errors.forbidden("Not your product");
        return p;
    }

    private void applyProduct(Product p, ProductRequest r) {
        p.setName(r.name());
        p.setCategory(r.category());
        p.setAnimalSource(r.animalSource());
        p.setUnit(r.unit());
        p.setPricePerUnit(r.pricePerUnit());
        p.setDailyCapacity(r.dailyCapacity());
        p.setWeeklyDiscountPct(nz(r.weeklyDiscountPct()));
        p.setMonthlyDiscountPct(nz(r.monthlyDiscountPct()));
        p.setYearlyDiscountPct(nz(r.yearlyDiscountPct()));
        p.setQualityInfo(r.qualityInfo());
        p.setDescription(r.description());
        p.setPhotoUrl(r.photoUrl());
        if (r.subscriptionAllowed() != null) p.setSubscriptionAllowed(r.subscriptionAllowed());
        if (r.active() != null) p.setActive(r.active());
    }

    private static BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }

    // ------------------------------------------------------------------ discovery (GPS)

    @Transactional(readOnly = true)
    public List<ProviderSummary> nearby(double lat, double lng, double radiusKm, ProductCategory category, String q) {
        double radius = Math.min(Math.max(radiusKm, 1), 100);
        double dLat = radius / 111.0;
        double dLng = radius / (111.0 * Math.max(Math.cos(Math.toRadians(lat)), 0.01));
        List<Provider> found = providers.findInBox(lat - dLat, lat + dLat, lng - dLng, lng + dLng);
        if (found.isEmpty()) return List.of();

        Map<Long, List<Product>> productsByProvider = products
                .findByProviderIdInAndActiveTrue(found.stream().map(Provider::getId).toList())
                .stream().collect(Collectors.groupingBy(p -> p.getProvider().getId()));

        String query = q == null ? null : q.trim().toLowerCase(Locale.ROOT);
        List<ProviderSummary> out = new ArrayList<>();
        for (Provider p : found) {
            double dist = Geo.distanceKm(lat, lng, p.getLatitude(), p.getLongitude());
            if (dist > radius) continue;
            List<Product> prods = productsByProvider.getOrDefault(p.getId(), List.of());
            if (category != null && prods.stream().noneMatch(x -> x.getCategory() == category)) continue;
            if (query != null && !query.isEmpty()
                    && !p.getFarmName().toLowerCase(Locale.ROOT).contains(query)
                    && prods.stream().noneMatch(x -> x.getName().toLowerCase(Locale.ROOT).contains(query))) continue;

            List<String> animalLabels = p.getAnimals().stream()
                    .map(a -> a.getCount() + " " + (a.getBreed() == null ? "" : a.getBreed() + " ") + a.getType().name().toLowerCase())
                    .toList();
            List<ProductCategory> cats = prods.stream().map(Product::getCategory).distinct().toList();
            BigDecimal starting = prods.stream()
                    .filter(x -> category == null || x.getCategory() == category)
                    .map(Product::getPricePerUnit).min(Comparator.naturalOrder()).orElse(null);
            out.add(new ProviderSummary(p.getId(), p.getFarmName(), p.getCity(), p.getAddress(), p.getLatitude(),
                    p.getLongitude(), round(dist), p.getDeliveryRadiusKm(), dist <= p.getDeliveryRadiusKm(),
                    p.getRatingAvg(), p.getRatingCount(), p.isVerified(), p.isFeatured(), p.getPhotoUrl(),
                    animalLabels, cats, starting));
        }
        // featured first, then those who deliver to you, then nearest
        out.sort(Comparator.comparing(ProviderSummary::featured).reversed()
                .thenComparing(Comparator.comparing(ProviderSummary::deliversToYou).reversed())
                .thenComparingDouble(ProviderSummary::distanceKm));
        return out;
    }

    @Transactional(readOnly = true)
    public ProviderDetail publicDetail(Long providerId, Double lat, Double lng) {
        Provider p = providers.findById(providerId).orElseThrow(() -> Errors.notFound("Provider"));
        if (!p.isActive()) throw Errors.notFound("Provider");
        return detail(p, lat, lng);
    }

    private ProviderDetail detail(Provider p, Double lat, Double lng) {
        LocalDate tomorrow = LocalDate.now(clock).plusDays(1);
        Double dist = (lat != null && lng != null) ? round(Geo.distanceKm(lat, lng, p.getLatitude(), p.getLongitude())) : null;
        List<ProductDto> prods = products.findByProviderId(p.getId()).stream()
                .map(x -> Mapper.product(x, availability.available(x, tomorrow))).toList();
        List<ReviewDto> revs = reviews.findByProviderIdOrderByCreatedAtDesc(p.getId()).stream()
                .limit(20).map(Mapper::review).toList();
        return new ProviderDetail(p.getId(), p.getFarmName(), p.getDescription(), p.getAddress(), p.getCity(),
                p.getPincode(), p.getLatitude(), p.getLongitude(), dist, p.getDeliveryRadiusKm(),
                p.getUser().getPhone(), p.getUser().getName(), p.getFssaiNumber(), p.getUpiId(), p.getPhotoUrl(),
                p.isVerified(), p.isFeatured(), p.isMorningDelivery(), p.isEveningDelivery(), p.getOrderCutoffTime(),
                p.getRatingAvg(), p.getRatingCount(),
                p.getAnimals().stream().map(Mapper::animal).toList(), prods, revs, p.getRazorpayAccountId());
    }

    @Transactional(readOnly = true)
    public List<PlanQuote> quotes(Long productId, BigDecimal quantity) {
        Product p = products.findById(productId).orElseThrow(() -> Errors.notFound("Product"));
        return Mapper.quotes(p, quantity == null ? BigDecimal.ONE : quantity);
    }

    // ------------------------------------------------------------------ reviews

    @Transactional
    public ReviewDto review(Long customerId, Long providerId, ReviewRequest r) {
        Provider p = providers.findById(providerId).orElseThrow(() -> Errors.notFound("Provider"));
        User c = users.findById(customerId).orElseThrow(() -> Errors.notFound("User"));
        Review rev = reviews.findByProviderIdAndCustomerId(providerId, customerId).orElseGet(Review::new);
        rev.setProvider(p);
        rev.setCustomer(c);
        rev.setRating(r.rating());
        rev.setComment(r.comment());
        reviews.save(rev);
        List<Review> all = reviews.findByProviderIdOrderByCreatedAtDesc(providerId);
        p.setRatingCount(all.size());
        p.setRatingAvg(Math.round(all.stream().mapToInt(Review::getRating).average().orElse(0) * 10) / 10.0);
        providers.save(p);
        return Mapper.review(rev);
    }

    private static double round(double v) { return Math.round(v * 10) / 10.0; }
}
