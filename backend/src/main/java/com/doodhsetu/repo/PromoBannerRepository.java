package com.doodhsetu.repo;

import com.doodhsetu.domain.PromoBanner;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PromoBannerRepository extends JpaRepository<PromoBanner, Long> {
    List<PromoBanner> findByActiveTrueOrderByDisplayOrderAscIdAsc();
    List<PromoBanner> findAllByOrderByDisplayOrderAscIdAsc();
}
