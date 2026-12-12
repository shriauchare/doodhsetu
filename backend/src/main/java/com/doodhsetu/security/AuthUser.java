package com.doodhsetu.security;

import com.doodhsetu.domain.Enums.Role;

/** Authenticated principal stored in the security context. */
public record AuthUser(Long id, String phone, Role role) {}
