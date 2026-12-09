package com.shopease.dto;

import com.shopease.entity.Cart;
import com.shopease.entity.CartItem;
import com.shopease.entity.Category;
import com.shopease.entity.Order;
import com.shopease.entity.OrderItem;
import com.shopease.entity.Product;
import com.shopease.entity.User;
import java.math.BigDecimal;
import java.util.List;

/** Entity to DTO conversions. Call inside a transaction so lazy associations can load. */
public final class Mapper {

    private Mapper() {
    }

    public static UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getRole());
    }

    public static CategoryDto toDto(Category c, long productCount) {
        return new CategoryDto(c.getId(), c.getName(), c.getDescription(), productCount);
    }

    public static ProductDto toDto(Product p) {
        return new ProductDto(p.getId(), p.getName(), p.getDescription(), p.getPrice(), p.getStock(),
                p.getImageUrl(), p.isActive(), p.getCategory().getId(), p.getCategory().getName());
    }

    public static CartItemDto toDto(CartItem i) {
        Product p = i.getProduct();
        return new CartItemDto(i.getId(), p.getId(), p.getName(), p.getImageUrl(), p.getCategory().getName(),
                p.getPrice(), i.getQuantity(), p.getStock(),
                p.getPrice().multiply(BigDecimal.valueOf(i.getQuantity())));
    }

    public static CartDto toDto(Cart cart) {
        List<CartItemDto> items = cart.getItems().stream().map(Mapper::toDto).toList();
        int totalItems = items.stream().mapToInt(CartItemDto::quantity).sum();
        BigDecimal subtotal = items.stream().map(CartItemDto::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartDto(items, totalItems, subtotal);
    }

    public static OrderItemDto toDto(OrderItem i) {
        return new OrderItemDto(i.getId(), i.getProduct().getId(), i.getProductName(), i.getProductImageUrl(),
                i.getUnitPrice(), i.getQuantity(), i.getLineTotal());
    }

    public static OrderDto toDto(Order o) {
        List<OrderItemDto> items = o.getItems().stream().map(Mapper::toDto).toList();
        return new OrderDto(o.getId(), o.getStatus(), o.getStatus().nextStatuses(), o.getPaymentMethod(),
                o.getPaymentStatus(), o.getPaymentReference(), o.getTotalAmount(),
                items.stream().mapToInt(OrderItemDto::quantity).sum(),
                o.getShippingFullName(), o.getShippingPhone(), o.getShippingAddress(), o.getShippingCity(),
                o.getShippingPostalCode(), o.getUser().getFullName(), o.getUser().getEmail(),
                o.getCreatedAt(), items);
    }
}
