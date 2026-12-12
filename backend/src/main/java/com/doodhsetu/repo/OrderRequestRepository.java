package com.doodhsetu.repo;

import com.doodhsetu.domain.Enums.OrderStatus;
import com.doodhsetu.domain.OrderRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface OrderRequestRepository extends JpaRepository<OrderRequest, Long> {
    List<OrderRequest> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<OrderRequest> findByProviderIdOrderByDeliveryDateDescCreatedAtDesc(Long providerId);
    List<OrderRequest> findByProviderIdAndStatusOrderByDeliveryDateAsc(Long providerId, OrderStatus status);
    List<OrderRequest> findByStatusAndDeliveryDateBefore(OrderStatus status, LocalDate date);
    List<OrderRequest> findByProductIdAndDeliveryDateAndStatusIn(Long productId, LocalDate date, Collection<OrderStatus> statuses);
}
