package com.doodhsetu.api;

import com.doodhsetu.api.Dto.*;
import com.doodhsetu.config.Errors;
import com.doodhsetu.domain.User;
import com.doodhsetu.repo.UserRepository;
import com.doodhsetu.security.CurrentUser;
import com.doodhsetu.service.AuthService;
import com.doodhsetu.service.ProviderService;
import jakarta.validation.Valid;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me")
public class UserController {

    private final UserRepository users;
    private final AuthService auth;
    private final ProviderService providers;

    public UserController(UserRepository users, AuthService auth, ProviderService providers) {
        this.users = users;
        this.auth = auth;
        this.providers = providers;
    }

    @GetMapping
    public AuthResponse me() {
        return auth.refresh(CurrentUser.id());
    }

    @PutMapping
    @Transactional
    public UserDto update(@Valid @RequestBody UpdateProfile req) {
        User u = users.findById(CurrentUser.id()).orElseThrow(() -> Errors.notFound("User"));
        if (req.name() != null) u.setName(req.name().trim());
        if (req.language() != null) u.setLanguage(req.language());
        if (req.address() != null) u.setAddress(req.address());
        if (req.latitude() != null) u.setLatitude(req.latitude());
        if (req.longitude() != null) u.setLongitude(req.longitude());
        if (req.whatsappOptIn() != null) u.setWhatsappOptIn(req.whatsappOptIn());
        if (req.photoUrl() != null) u.setPhotoUrl(req.photoUrl());
        return Mapper.user(users.save(u));
    }

    @PatchMapping("/photo")
    @Transactional
    public UserDto updatePhoto(@RequestBody java.util.Map<String, String> body) {
        User u = users.findById(CurrentUser.id()).orElseThrow(() -> Errors.notFound("User"));
        u.setPhotoUrl(body.get("photoUrl"));
        return Mapper.user(users.save(u));
    }

    /** Any logged-in customer can register as a milk/farm provider. Returns new JWT with PROVIDER role. */
    @PostMapping("/become-provider")
    public AuthResponse becomeProvider(@Valid @RequestBody ProviderRequest req) {
        return providers.register(CurrentUser.id(), req);
    }
}
