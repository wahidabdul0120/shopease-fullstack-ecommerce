package com.shopease.service;

import com.shopease.entity.User;
import com.shopease.exception.UnauthorizedException;
import com.shopease.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserRepository users;

    public UserService(UserRepository users) {
        this.users = users;
    }

    /** Resolves the authenticated principal (JWT subject = email) to a persisted user. */
    public User requireByEmail(String email) {
        return users.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("Your account no longer exists. Please sign in again."));
    }
}
