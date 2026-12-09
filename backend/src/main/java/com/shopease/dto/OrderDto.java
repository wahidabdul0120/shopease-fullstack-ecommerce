package com.shopease.dto;

import com.shopease.entity.OrderStatus;
import com.shopease.entity.PaymentMethod;
import com.shopease.entity.PaymentStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderDto(
        Long id,
        OrderStatus status,
        List<OrderStatus> nextStatuses,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        String paymentReference,
        BigDecimal totalAmount,
        int itemCount,
        String shippingFullName,
        String shippingPhone,
        String shippingAddress,
        String shippingCity,
        String shippingPostalCode,
        String customerName,
        String customerEmail,
        Instant createdAt,
        List<OrderItemDto> items) {
}
