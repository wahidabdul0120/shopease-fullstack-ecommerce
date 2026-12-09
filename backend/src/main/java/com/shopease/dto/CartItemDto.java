package com.shopease.dto;

import java.math.BigDecimal;

public record CartItemDto(
        Long id,
        Long productId,
        String name,
        String imageUrl,
        String categoryName,
        BigDecimal unitPrice,
        int quantity,
        int stock,
        BigDecimal lineTotal) {
}
