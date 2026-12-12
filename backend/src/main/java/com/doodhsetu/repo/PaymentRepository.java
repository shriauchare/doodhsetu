package com.doodhsetu.repo;

import com.doodhsetu.domain.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByGatewayOrderId(String gatewayOrderId);
    List<Payment> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Payment> findByProviderIdOrderByCreatedAtDesc(Long providerId);

    @Query("""
            select coalesce(sum(p.amount), 0) from Payment p
            where p.status = com.doodhsetu.domain.Enums.PaymentStatus.SUCCESS and p.createdAt between :from and :to
            """)
    BigDecimal totalCollected(@Param("from") Instant from, @Param("to") Instant to);

    @Query("""
            select coalesce(sum(p.platformFee), 0) from Payment p
            where p.status = com.doodhsetu.domain.Enums.PaymentStatus.SUCCESS and p.createdAt between :from and :to
            """)
    BigDecimal totalPlatformFee(@Param("from") Instant from, @Param("to") Instant to);
}
