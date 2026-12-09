package com.shopease.dto;

import java.math.BigDecimal;

public record OrderItemDto(
        Long id,
        Long productId,
        String name,
        String imageUrl,
        BigDecimal unitPrice,
        int quantity,
        BigDecimal lineTotal) {
}
