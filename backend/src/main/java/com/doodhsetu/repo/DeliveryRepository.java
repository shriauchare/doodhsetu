package com.doodhsetu.repo;

import com.doodhsetu.domain.Delivery;
import com.doodhsetu.domain.Enums.DeliveryStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface DeliveryRepository extends JpaRepository<Delivery, Long> {

    List<Delivery> findByProviderIdAndDeliveryDateOrderBySlotAscIdAsc(Long providerId, LocalDate date);

    List<Delivery> findByCustomerIdAndDeliveryDateBetweenOrderByDeliveryDateAsc(Long customerId, LocalDate from, LocalDate to);

    List<Delivery> findByProviderIdAndDeliveryDateBetween(Long providerId, LocalDate from, LocalDate to);

    List<Delivery> findBySubscriptionIdAndDeliveryDateBetweenOrderByDeliveryDateAsc(Long subscriptionId, LocalDate from, LocalDate to);

    boolean existsBySubscriptionIdAndDeliveryDate(Long subscriptionId, LocalDate date);

    boolean existsByOrderId(Long orderId);

    List<Delivery> findBySubscriptionIdAndDeliveryDateBetweenAndStatus(Long subscriptionId, LocalDate from, LocalDate to, DeliveryStatus status);

    List<Delivery> findByDeliveryDateAndStatus(LocalDate date, DeliveryStatus status);

    List<Delivery> findByCustomerIdAndDeliveryDate(Long customerId, LocalDate date);

    @Query("""
            select coalesce(sum(d.quantity), 0) from Delivery d
            where d.product.id = :productId and d.deliveryDate = :date
              and d.status <> com.doodhsetu.domain.Enums.DeliveryStatus.SKIPPED
            """)
    BigDecimal bookedQuantity(@Param("productId") Long productId, @Param("date") LocalDate date);
}
