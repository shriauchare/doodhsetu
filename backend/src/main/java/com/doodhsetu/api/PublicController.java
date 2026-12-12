package com.doodhsetu.api;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.domain.Enums.ProductCategory;
import com.doodhsetu.domain.PromoBanner;
import com.doodhsetu.repo.PromoBannerRepository;
import com.doodhsetu.service.ProviderService;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/** Public GPS discovery endpoints (no login required to browse nearby providers). */
@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final ProviderService providers;
    private final PromoBannerRepository banners;

    public PublicController(ProviderService providers, PromoBannerRepository banners) {
        this.providers = providers;
        this.banners = banners;
    }

    @GetMapping("/banners")
    public List<PromoBanner> banners() {
        return banners.findByActiveTrueOrderByDisplayOrderAscIdAsc();
    }

    @GetMapping("/providers/nearby")
    public List<ProviderSummary> nearby(
            @RequestParam(defaultValue = "18.5204") double lat,
            @RequestParam(defaultValue = "73.8567") double lng,
            @RequestParam(defaultValue = "25") double radiusKm,
            @RequestParam(required = false) ProductCategory category,
            @RequestParam(required = false) String q) {
        return providers.nearby(lat, lng, radiusKm, category, q);
    }

    @GetMapping("/providers/{id}")
    public ProviderDetail detail(@PathVariable Long id,
                                 @RequestParam(required = false) Double lat,
                                 @RequestParam(required = false) Double lng) {
        return providers.publicDetail(id, lat, lng);
    }

    @GetMapping("/products/{id}/quotes")
    public List<PlanQuote> quotes(@PathVariable Long id, @RequestParam(defaultValue = "1") BigDecimal quantity) {
        return providers.quotes(id, quantity);
    }
}
