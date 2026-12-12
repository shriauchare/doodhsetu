package com.doodhsetu.service;

import com.doodhsetu.config.AppProperties;
import com.doodhsetu.domain.*;
import com.doodhsetu.domain.Enums.*;
import com.doodhsetu.repo.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;

/**
 * Seeds realistic Pune demo data on first boot (when users table is empty and app.seed-demo-data=true).
 * Demo logins (OTP = 123456 in dev mode):
 *   Admin    : 9000000001
 *   Provider : 9822000001 (Sahyadri Gir Gaushala), 9822000002 (Patil Buffalo Dairy), 9822000003 (Deshmukh Country Farm)
 *   Customer : 9822000010 (Aarav Kulkarni), 9822000011 (Priya Joshi)
 */
@Component
public class DemoDataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final AppProperties props;
    private final UserRepository users;
    private final ProviderRepository providers;
    private final AnimalRepository animals;
    private final ProductRepository products;
    private final SubscriptionRepository subs;
    private final OrderRequestRepository orders;
    private final DeliveryService deliveries;
    private final ReviewRepository reviews;
    private final PromoBannerRepository banners;
    private final Clock clock;

    public DemoDataSeeder(AppProperties props, UserRepository users, ProviderRepository providers,
                          AnimalRepository animals, ProductRepository products, SubscriptionRepository subs,
                          OrderRequestRepository orders, DeliveryService deliveries, ReviewRepository reviews,
                          PromoBannerRepository banners, Clock clock) {
        this.props = props;
        this.users = users;
        this.providers = providers;
        this.animals = animals;
        this.products = products;
        this.subs = subs;
        this.orders = orders;
        this.deliveries = deliveries;
        this.reviews = reviews;
        this.banners = banners;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!props.seedDemoData()) return;
        if (users.count() > 0) {
            backfillDemoPhotos();
            seedBanners();
            return;
        }
        log.info("Seeding DoodhSetu demo data (Pune)...");

        saveUser("9000000001", "DoodhSetu Admin", Role.ADMIN, Language.EN, "Shivajinagar, Pune", 18.5308, 73.8475);

        User pUser1 = saveUser("9822000001", "Rameshwar Patil", Role.PROVIDER, Language.MR, "Kothrud, Pune", 18.5074, 73.8077);
        User pUser2 = saveUser("9822000002", "Suresh Yadav", Role.PROVIDER, Language.HI, "Baner, Pune", 18.5590, 73.7868);
        User pUser3 = saveUser("9822000003", "Vikram Deshmukh", Role.PROVIDER, Language.MR, "Wakad, Pune", 18.5913, 73.7610);

        User cust1 = saveUser("9822000010", "Aarav Kulkarni", Role.CUSTOMER, Language.EN, "Flat 402, Paud Road, Kothrud, Pune", 18.5105, 73.8120);
        User cust2 = saveUser("9822000011", "Priya Joshi", Role.CUSTOMER, Language.MR, "Balewadi High Street, Baner, Pune", 18.5620, 73.7790);

        // Provider 1: A2 Gir Cow Gaushala
        Provider p1 = saveProvider(pUser1, "Sahyadri Gir Gaushala",
                "Pure A2 Gir cow milk, bilona ghee and fresh curd delivered straight from our Kothrud gaushala.",
                "Near Vanaz Corner, Kothrud, Pune", "Pune", "411038", 18.5074, 73.8077, 8, "21524001001234", "sahyadri@upi", true, true);
        saveAnimal(p1, AnimalType.COW, "Gir (A2)", 18, "Free-grazing certified Gir cows");
        saveAnimal(p1, AnimalType.COW, "Sahiwal", 6, "Desi A2 Sahiwal cows");
        Product a2Milk = saveProduct(p1, "A2 Gir Cow Milk", ProductCategory.MILK, AnimalType.COW, Unit.LITRE, "90", "120", "3", "6", "12", "Fat 4.6%, A2 Beta-Casein, Raw chilled");
        saveProduct(p1, "Vedic Bilona Ghee", ProductCategory.GHEE, AnimalType.COW, Unit.GRAM_500, "950", "20", "0", "5", "10", "Hand-churned curd bilona");
        saveProduct(p1, "Fresh Malai Paneer", ProductCategory.PANEER, AnimalType.COW, Unit.GRAM_250, "120", "30", "0", "5", "8", "Made fresh every morning");
        saveProduct(p1, "Desi Curd (Dahi)", ProductCategory.CURD, AnimalType.COW, Unit.GRAM_500, "65", "40", "2", "5", "8", "Clay-pot set curd");

        // Provider 2: Buffalo Dairy
        Provider p2 = saveProvider(pUser2, "Patil Murrah Buffalo Dairy",
                "Thick, creamy Murrah buffalo milk, buttermilk and fresh white butter delivered twice daily.",
                "Baner Gaon, Pune", "Pune", "411045", 18.5590, 73.7868, 10, "21524001005678", "patildairy@upi", true, false);
        saveAnimal(p2, AnimalType.BUFFALO, "Murrah", 24, "High-fat healthy Murrah buffaloes");
        saveAnimal(p2, AnimalType.COW, "Jersey", 5, "Clean hygienic milking shed");
        Product bufMilk = saveProduct(p2, "Pure Murrah Buffalo Milk", ProductCategory.MILK, AnimalType.BUFFALO, Unit.LITRE, "78", "180", "2", "5", "10", "Fat 7.2%, SNF 9.0, Zero water");
        saveProduct(p2, "Fresh White Butter (Loni)", ProductCategory.BUTTER, AnimalType.BUFFALO, Unit.GRAM_250, "160", "25", "0", "5", "10", "Unsalted farm butter");
        saveProduct(p2, "Masala Taak (Buttermilk)", ProductCategory.BUTTERMILK, AnimalType.BUFFALO, Unit.LITRE, "45", "50", "0", "5", "8", "Freshly churned");

        // Provider 3: Mixed Farm (Milk + Country Eggs + Desi Chicken)
        Provider p3 = saveProvider(pUser3, "Deshmukh Country Farm",
                "Natural farm offering desi cow milk, free-range gavran eggs and farm-fresh country chicken.",
                "Wakad Phata, Pune", "Pune", "411057", 18.5913, 73.7610, 12, "21524001009999", "deshmukhfarm@upi", true, false);
        saveAnimal(p3, AnimalType.COW, "Khillari / Desi", 8, "Local Maharashtra breed");
        saveAnimal(p3, AnimalType.HEN, "Gavran (Free-range)", 120, "Organic grain fed hens");
        saveProduct(p3, "Desi Cow Milk", ProductCategory.MILK, AnimalType.COW, Unit.LITRE, "72", "60", "2", "5", "10", "Fat 4.2%, Fresh morning milk");
        Product eggs = saveProduct(p3, "Gavran Country Eggs", ProductCategory.EGGS, AnimalType.HEN, Unit.DOZEN, "140", "40", "0", "5", "10", "Free-range brown eggs");
        saveProduct(p3, "Farm Fresh Desi Chicken", ProductCategory.CHICKEN, AnimalType.HEN, Unit.KG, "420", "15", "0", "0", "0", "Cleaned & cut to order");

        // Demo active subscription + deliveries for today
        LocalDate today = LocalDate.now(clock);
        Subscription s1 = new Subscription();
        s1.setCustomer(cust1);
        s1.setProvider(p1);
        s1.setProduct(a2Milk);
        s1.setQuantity(new BigDecimal("2"));
        s1.setSlot(Slot.MORNING);
        s1.setPlanType(PlanType.MONTHLY);
        s1.setStartDate(today.minusDays(5));
        s1.setEndDate(today.plusDays(24));
        s1.setStatus(SubscriptionStatus.ACTIVE);
        s1.setPaymentMode(PaymentMode.ONLINE);
        s1.setDiscountPct(new BigDecimal("6"));
        s1.setUnitPrice(new BigDecimal("84.60"));
        s1.setDeliveryAddress(cust1.getAddress());
        s1.setLatitude(cust1.getLatitude());
        s1.setLongitude(cust1.getLongitude());
        subs.save(s1);

        Subscription s2 = new Subscription();
        s2.setCustomer(cust2);
        s2.setProvider(p2);
        s2.setProduct(bufMilk);
        s2.setQuantity(new BigDecimal("1.5"));
        s2.setSlot(Slot.MORNING);
        s2.setPlanType(PlanType.MONTHLY);
        s2.setStartDate(today.minusDays(3));
        s2.setEndDate(today.plusDays(26));
        s2.setStatus(SubscriptionStatus.ACTIVE);
        s2.setPaymentMode(PaymentMode.CASH);
        s2.setDiscountPct(new BigDecimal("5"));
        s2.setUnitPrice(new BigDecimal("74.10"));
        s2.setDeliveryAddress(cust2.getAddress());
        s2.setLatitude(cust2.getLatitude());
        s2.setLongitude(cust2.getLongitude());
        subs.save(s2);

        // Pending next-day order request for provider 3
        OrderRequest o1 = new OrderRequest();
        o1.setCustomer(cust1);
        o1.setProvider(p3);
        o1.setProduct(eggs);
        o1.setQuantity(BigDecimal.ONE);
        o1.setDeliveryDate(today.plusDays(1));
        o1.setSlot(Slot.MORNING);
        o1.setPaymentMode(PaymentMode.CASH);
        o1.setUnitPrice(eggs.getPricePerUnit());
        o1.setAmount(eggs.getPricePerUnit());
        o1.setDeliveryAddress(cust1.getAddress());
        o1.setNote("Please send fresh morning batch");
        orders.save(o1);

        // Generate deliveries for past 3 days + today
        for (int i = 3; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            deliveries.generateAll(d);
            if (i > 0) deliveries.autoComplete(d);
        }

        // Seed reviews
        saveReview(p1, cust1, 5, "Very pure A2 milk, always on time at 6:30 AM!");
        saveReview(p2, cust2, 5, "Thick malai every day, best buffalo milk in Baner.");
        seedBanners();
        log.info("Demo data ready. Demo OTP = 123456");
    }

    private User saveUser(String phone, String name, Role role, Language lang, String addr, double lat, double lng) {
        User u = new User();
        u.setPhone(phone);
        u.setName(name);
        u.setRole(role);
        u.setLanguage(lang);
        u.setAddress(addr);
        u.setLatitude(lat);
        u.setLongitude(lng);
        u.setReferralCode("DS" + phone.substring(4));
        return users.save(u);
    }

    private Provider saveProvider(User u, String farm, String desc, String addr, String city, String pin,
                                  double lat, double lng, double radius, String fssai, String upi, boolean ver, boolean feat) {
        Provider p = new Provider();
        p.setUser(u);
        p.setFarmName(farm);
        p.setDescription(desc);
        p.setAddress(addr);
        p.setCity(city);
        p.setPincode(pin);
        p.setLatitude(lat);
        p.setLongitude(lng);
        p.setDeliveryRadiusKm(radius);
        p.setFssaiNumber(fssai);
        p.setUpiId(upi);
        p.setVerified(ver);
        p.setFeatured(feat);
        p.setRatingAvg(5.0);
        p.setRatingCount(1);
        return providers.save(p);
    }

    private void saveAnimal(Provider p, AnimalType t, String breed, int count, String notes) {
        Animal a = new Animal();
        a.setProvider(p);
        a.setType(t);
        a.setBreed(breed);
        a.setCount(count);
        a.setNotes(notes);
        animals.save(a);
    }

    private Product saveProduct(Provider p, String name, ProductCategory cat, AnimalType src, Unit unit,
                                String price, String cap, String wDisc, String mDisc, String yDisc, String qual) {
        Product pr = new Product();
        pr.setProvider(p);
        pr.setName(name);
        pr.setCategory(cat);
        pr.setAnimalSource(src);
        pr.setUnit(unit);
        pr.setPricePerUnit(new BigDecimal(price));
        pr.setDailyCapacity(new BigDecimal(cap));
        pr.setWeeklyDiscountPct(new BigDecimal(wDisc));
        pr.setMonthlyDiscountPct(new BigDecimal(mDisc));
        pr.setYearlyDiscountPct(new BigDecimal(yDisc));
        pr.setQualityInfo(qual);
        pr.setPhotoUrl(defaultPhotoFor(cat));
        return products.save(pr);
    }

    private void backfillDemoPhotos() {
        for (Product p : products.findAll()) {
            if (p.getPhotoUrl() == null || p.getPhotoUrl().isBlank()) {
                p.setPhotoUrl(defaultPhotoFor(p.getCategory()));
                products.save(p);
            }
        }
        for (Provider p : providers.findAll()) {
            if (p.getPhotoUrl() == null || p.getPhotoUrl().isBlank()) {
                String n = p.getFarmName() == null ? "" : p.getFarmName().toLowerCase();
                if (n.contains("buffalo")) p.setPhotoUrl("/uploads/demo/farm2.jpg");
                else if (n.contains("country") || n.contains("deshmukh")) p.setPhotoUrl("/uploads/demo/farm3.jpg");
                else p.setPhotoUrl("/uploads/demo/farm1.jpg");
                providers.save(p);
            }
        }
        for (User u : users.findAll()) {
            if (u.getPhotoUrl() == null || u.getPhotoUrl().isBlank()) {
                if ("9822000011".equals(u.getPhone())) u.setPhotoUrl("/uploads/demo/avatar2.svg");
                else u.setPhotoUrl("/uploads/demo/avatar1.svg");
                users.save(u);
            }
        }
    }

    private void seedBanners() {
        if (banners.count() > 0) return;
        Long firstProviderId = providers.findAll().stream().map(Provider::getId).findFirst().orElse(null);
        saveBanner("Save 6% on Monthly A2 Gir Milk!",
                "Farm-fresh morning delivery straight from verified Pune gaushalas. Pause anytime with 1 tap.",
                "MONTHLY OFFER", "Explore A2 Milk", firstProviderId, "/uploads/demo/milk.jpg", "#2E7D32", 1);
        saveBanner("Pure Vedic Bilona Ghee & Fresh Paneer",
                "Hand-churned desi cow ghee & morning malai paneer. Pre-order by 8 PM for next-day delivery.",
                "FARM SPECIAL", "Pre-Order Now", firstProviderId, "/uploads/demo/ghee.jpg", "#B45309", 2);
        saveBanner("Refer a Neighbour, Get 1 Litre Free!",
                "Share your DoodhSetu referral code with friends in your society & earn free milk credits.",
                "REFER & EARN", "View My Code", null, "/uploads/demo/eggs.jpg", "#1E88E5", 3);
    }

    private void saveBanner(String title, String subtitle, String badge, String cta, Long targetProviderId,
                            String imageUrl, String bgColor, int order) {
        PromoBanner b = new PromoBanner();
        b.setTitle(title);
        b.setSubtitle(subtitle);
        b.setBadge(badge);
        b.setCtaText(cta);
        b.setTargetProviderId(targetProviderId);
        b.setImageUrl(imageUrl);
        b.setBgColor(bgColor);
        b.setDisplayOrder(order);
        b.setActive(true);
        banners.save(b);
    }

    private static String defaultPhotoFor(ProductCategory cat) {
        return switch (cat) {
            case GHEE -> "/uploads/demo/ghee.jpg";
            case PANEER -> "/uploads/demo/paneer.jpg";
            case CURD, BUTTER, BUTTERMILK -> "/uploads/demo/curd.jpg";
            case EGGS -> "/uploads/demo/eggs.jpg";
            case CHICKEN -> "/uploads/demo/chicken.jpg";
            default -> "/uploads/demo/milk.jpg";
        };
    }

    private void saveReview(Provider p, User c, int rating, String comment) {
        Review r = new Review();
        r.setProvider(p);
        r.setCustomer(c);
        r.setRating(rating);
        r.setComment(comment);
        reviews.save(r);
    }
}
