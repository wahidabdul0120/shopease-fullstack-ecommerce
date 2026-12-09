package com.shopease.service;

import com.shopease.dto.DashboardDto;
import com.shopease.dto.Mapper;
import com.shopease.entity.OrderStatus;
import com.shopease.entity.Role;
import com.shopease.repository.OrderRepository;
import com.shopease.repository.ProductRepository;
import com.shopease.repository.UserRepository;
import java.math.BigDecimal;
import java.util.EnumMap;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private static final int LOW_STOCK_THRESHOLD = 5;

    private final OrderRepository orders;
    private final ProductRepository products;
    private final UserRepository users;

    public AdminService(OrderRepository orders, ProductRepository products, UserRepository users) {
        this.orders = orders;
        this.products = products;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public DashboardDto dashboard() {
        Map<OrderStatus, Long> byStatus = new EnumMap<>(OrderStatus.class);
        for (OrderStatus s : OrderStatus.values()) {
            byStatus.put(s, 0L);
        }
        for (Object[] row : orders.countByStatus()) {
            byStatus.put((OrderStatus) row[0], (Long) row[1]);
        }
        BigDecimal revenue = orders.totalRevenue();
        return new DashboardDto(
                revenue == null ? BigDecimal.ZERO : revenue,
                orders.count(),
                products.countByActiveTrue(),
                users.countByRole(Role.USER),
                byStatus,
                products.findLowStock(LOW_STOCK_THRESHOLD).stream().limit(8).map(Mapper::toDto).toList(),
                orders.findTop5ByOrderByCreatedAtDesc().stream().map(Mapper::toDto).toList());
    }
}
