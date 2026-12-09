package com.shopease.service;

import com.shopease.dto.AuthResponse;
import com.shopease.dto.LoginRequest;
import com.shopease.dto.Mapper;
import com.shopease.dto.RegisterRequest;
import com.shopease.dto.UserDto;
import com.shopease.entity.Role;
import com.shopease.entity.User;
import com.shopease.exception.ConflictException;
import com.shopease.exception.UnauthorizedException;
import com.shopease.repository.UserRepository;
import com.shopease.security.TokenService;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final TokenService tokens;
    private final UserService userService;

    public AuthService(UserRepository users, PasswordEncoder encoder, TokenService tokens, UserService userService) {
        this.users = users;
        this.encoder = encoder;
        this.tokens = tokens;
        this.userService = userService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalize(request.email());
        if (users.existsByEmail(email)) {
            throw new ConflictException("An account with this email already exists");
        }
        // Self-registration always creates a regular customer; admins are provisioned separately.
        User user = users.save(new User(request.fullName().trim(), email, encoder.encode(request.password()), Role.USER));
        return respond(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = users.findByEmail(normalize(request.email()))
                .filter(u -> encoder.matches(request.password(), u.getPassword()))
                .orElseThrow(() -> new UnauthorizedException("Incorrect email or password"));
        return respond(user);
    }

    @Transactional(readOnly = true)
    public UserDto me(String email) {
        return Mapper.toDto(userService.requireByEmail(email));
    }

    private AuthResponse respond(User user) {
        TokenService.Token token = tokens.issue(user);
        return new AuthResponse(token.value(), token.expiresAt(), Mapper.toDto(user));
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
