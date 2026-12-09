package com.shopease.repository;

import com.shopease.entity.Order;
import com.shopease.entity.OrderStatus;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<Order> findByIdAndUserId(Long id, Long userId);

    Page<Order> findByStatus(OrderStatus status, Pageable pageable);

    List<Order> findTop5ByOrderByCreatedAtDesc();

    /** Revenue ignores cancelled orders. May be null when there are no orders. */
    @Query("select sum(o.totalAmount) from ShopOrder o where o.status <> com.shopease.entity.OrderStatus.CANCELLED")
    BigDecimal totalRevenue();

    @Query("select o.status, count(o) from ShopOrder o group by o.status")
    List<Object[]> countByStatus();
}
