package com.doodhsetu.security;

import com.doodhsetu.config.Errors;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class CurrentUser {
    private CurrentUser() {}

    public static AuthUser get() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null || !(a.getPrincipal() instanceof AuthUser u)) {
            throw Errors.forbidden("Not logged in");
        }
        return u;
    }

    public static Long id() {
        return get().id();
    }
}
