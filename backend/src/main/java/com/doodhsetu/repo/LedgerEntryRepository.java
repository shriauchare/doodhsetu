package com.doodhsetu.repo;

import com.doodhsetu.domain.LedgerEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {

    List<LedgerEntry> findByProviderIdAndCustomerIdOrderByEntryDateDescIdDesc(Long providerId, Long customerId);

    List<LedgerEntry> findByProviderIdAndCustomerIdAndEntryDateBetweenOrderByEntryDateAscIdAsc(
            Long providerId, Long customerId, LocalDate from, LocalDate to);

    @Query("select coalesce(sum(l.amount), 0) from LedgerEntry l where l.provider.id = :providerId and l.customer.id = :customerId")
    BigDecimal balance(@Param("providerId") Long providerId, @Param("customerId") Long customerId);

    @Query("""
            select coalesce(sum(l.amount), 0) from LedgerEntry l
            where l.provider.id = :providerId and l.customer.id = :customerId and l.entryDate < :before
            """)
    BigDecimal balanceBefore(@Param("providerId") Long providerId, @Param("customerId") Long customerId, @Param("before") LocalDate before);

    /** Rows of [customerId, balance] for every customer of a provider. */
    @Query("""
            select l.customer.id, sum(l.amount) from LedgerEntry l
            where l.provider.id = :providerId
            group by l.customer.id
            """)
    List<Object[]> balancesForProvider(@Param("providerId") Long providerId);

    /** Rows of [providerId, customerId, balance] with positive dues, across platform (for reminders). */
    @Query("""
            select l.provider.id, l.customer.id, sum(l.amount) from LedgerEntry l
            group by l.provider.id, l.customer.id
            having sum(l.amount) > 0
            """)
    List<Object[]> allPositiveDues();

    /** Rows of [providerId, balance] for a customer. */
    @Query("""
            select l.provider.id, sum(l.amount) from LedgerEntry l
            where l.customer.id = :customerId
            group by l.provider.id
            """)
    List<Object[]> balancesForCustomer(@Param("customerId") Long customerId);

    boolean existsByDeliveryId(Long deliveryId);
}
