package com.shopease.dto;

import com.shopease.entity.OrderStatus;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardDto(
        BigDecimal totalRevenue,
        long totalOrders,
        long totalProducts,
        long totalCustomers,
        Map<OrderStatus, Long> ordersByStatus,
        List<ProductDto> lowStockProducts,
        List<OrderDto> recentOrders) {
}
