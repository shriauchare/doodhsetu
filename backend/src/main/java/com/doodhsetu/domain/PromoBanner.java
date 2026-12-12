package com.doodhsetu.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/** Promotional banner displayed in the Home carousel on Web & Mobile. */
@Entity
@Table(name = "promo_banners")
@Getter
@Setter
public class PromoBanner extends BaseEntity {

    @Column(nullable = false, length = 120)
    private String title;

    @Column(length = 260)
    private String subtitle;

    @Column(length = 40)
    private String badge;

    @Column(length = 40)
    private String ctaText;

    /** Optional provider to open when tapped. */
    private Long targetProviderId;

    @Column(length = 500)
    private String imageUrl;

    /** Hex background color, e.g. #2E7D32, #1E88E5, #B45309. */
    @Column(length = 20)
    private String bgColor = "#2E7D32";

    private int displayOrder = 0;

    private boolean active = true;
}
