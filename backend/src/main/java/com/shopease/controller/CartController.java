package com.shopease.controller;

import com.shopease.dto.AddCartItemRequest;
import com.shopease.dto.CartDto;
import com.shopease.dto.UpdateCartItemRequest;
import com.shopease.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cart;

    public CartController(CartService cart) {
        this.cart = cart;
    }

    @GetMapping
    public CartDto get(Authentication auth) {
        return cart.get(auth.getName());
    }

    @PostMapping("/items")
    @ResponseStatus(HttpStatus.CREATED)
    public CartDto add(Authentication auth, @Valid @RequestBody AddCartItemRequest request) {
        return cart.addItem(auth.getName(), request);
    }

    @PutMapping("/items/{itemId}")
    public CartDto update(Authentication auth, @PathVariable Long itemId,
                          @Valid @RequestBody UpdateCartItemRequest request) {
        return cart.updateItem(auth.getName(), itemId, request.quantity());
    }

    @DeleteMapping("/items/{itemId}")
    public CartDto remove(Authentication auth, @PathVariable Long itemId) {
        return cart.removeItem(auth.getName(), itemId);
    }

    @DeleteMapping
    public CartDto clear(Authentication auth) {
        return cart.clear(auth.getName());
    }
}
