package com.shopease.dto;

import com.shopease.entity.Role;

public record UserDto(Long id, String fullName, String email, Role role) {
}
