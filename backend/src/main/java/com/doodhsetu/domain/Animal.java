package com.doodhsetu.domain;

import com.doodhsetu.domain.Enums.AnimalType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "animals")
@Getter
@Setter
public class Animal extends BaseEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id")
    private Provider provider;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AnimalType type;

    /** e.g. Gir, Sahiwal, Murrah, Jersey, HF, Desi */
    @Column(length = 60)
    private String breed;

    private int count = 1;

    @Column(length = 500)
    private String notes;

    @Column(length = 500)
    private String photoUrl;
}
