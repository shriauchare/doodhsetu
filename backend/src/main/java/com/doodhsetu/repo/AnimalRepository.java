package com.doodhsetu.repo;

import com.doodhsetu.domain.Animal;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AnimalRepository extends JpaRepository<Animal, Long> {
    List<Animal> findByProviderId(Long providerId);
}
