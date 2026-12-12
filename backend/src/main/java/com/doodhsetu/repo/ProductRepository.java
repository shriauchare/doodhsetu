package com.doodhsetu.repo;

import com.doodhsetu.domain.Product;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByProviderId(Long providerId);
    List<Product> findByProviderIdAndActiveTrue(Long providerId);
    List<Product> findByProviderIdInAndActiveTrue(Collection<Long> providerIds);
}
