package com.shopease.controller;

import com.shopease.dto.CheckoutRequest;
import com.shopease.dto.OrderDto;
import com.shopease.service.OrderService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDto checkout(Authentication auth, @Valid @RequestBody CheckoutRequest request) {
        return orders.checkout(auth.getName(), request);
    }

    @GetMapping
    public List<OrderDto> mine(Authentication auth) {
        return orders.listMine(auth.getName());
    }

    @GetMapping("/{id}")
    public OrderDto get(Authentication auth, @PathVariable Long id) {
        boolean admin = auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return orders.get(auth.getName(), id, admin);
    }

    @PostMapping("/{id}/cancel")
    public OrderDto cancel(Authentication auth, @PathVariable Long id) {
        return orders.cancelMine(auth.getName(), id);
    }
}
