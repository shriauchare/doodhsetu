package com.doodhsetu.repo;

import com.doodhsetu.domain.Provider;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProviderRepository extends JpaRepository<Provider, Long> {

    Optional<Provider> findByUserId(Long userId);

    /** Bounding-box pre-filter; exact distance (haversine) is computed in Java. Portable across SQL Server/H2. */
    @Query("""
            select p from Provider p
            where p.active = true
              and p.latitude between :minLat and :maxLat
              and p.longitude between :minLng and :maxLng
            """)
    List<Provider> findInBox(@Param("minLat") double minLat, @Param("maxLat") double maxLat,
                             @Param("minLng") double minLng, @Param("maxLng") double maxLng);

    long countByVerifiedFalse();
}
