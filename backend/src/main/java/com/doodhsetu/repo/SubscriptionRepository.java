package com.doodhsetu.repo;

import com.doodhsetu.domain.Enums.SubscriptionStatus;
import com.doodhsetu.domain.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    List<Subscription> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Subscription> findByProviderIdOrderByCreatedAtDesc(Long providerId);
    List<Subscription> findByProviderIdAndStatusIn(Long providerId, Collection<SubscriptionStatus> statuses);

    @Query("""
            select s from Subscription s
            where s.status = com.doodhsetu.domain.Enums.SubscriptionStatus.ACTIVE
              and s.startDate <= :date and s.endDate >= :date
            """)
    List<Subscription> findActiveOn(@Param("date") LocalDate date);

    @Query("""
            select s from Subscription s
            where s.status = com.doodhsetu.domain.Enums.SubscriptionStatus.ACTIVE
              and s.endDate < :date
            """)
    List<Subscription> findExpired(@Param("date") LocalDate date);

    long countByStatus(SubscriptionStatus status);

    List<Subscription> findByProductIdAndStatusIn(Long productId, Collection<SubscriptionStatus> statuses);

    long countByProviderIdAndStatus(Long providerId, SubscriptionStatus status);
}
