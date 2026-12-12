package com.doodhsetu.repo;

import com.doodhsetu.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByPhone(String phone);
    Optional<User> findByReferralCode(String code);
    long countByRole(com.doodhsetu.domain.Enums.Role role);
}
