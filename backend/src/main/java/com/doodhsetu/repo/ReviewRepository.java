package com.doodhsetu.repo;

import com.doodhsetu.domain.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByProviderIdOrderByCreatedAtDesc(Long providerId);
    Optional<Review> findByProviderIdAndCustomerId(Long providerId, Long customerId);
}
