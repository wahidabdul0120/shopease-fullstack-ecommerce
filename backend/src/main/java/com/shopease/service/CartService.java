package com.shopease.service;

import com.shopease.dto.AddCartItemRequest;
import com.shopease.dto.CartDto;
import com.shopease.dto.Mapper;
import com.shopease.entity.Cart;
import com.shopease.entity.CartItem;
import com.shopease.entity.Product;
import com.shopease.entity.User;
import com.shopease.exception.BadRequestException;
import com.shopease.exception.ResourceNotFoundException;
import com.shopease.repository.CartRepository;
import com.shopease.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {

    private final CartRepository carts;
    private final ProductRepository products;
    private final UserService userService;

    public CartService(CartRepository carts, ProductRepository products, UserService userService) {
        this.carts = carts;
        this.products = products;
        this.userService = userService;
    }

    @Transactional
    public CartDto get(String email) {
        return Mapper.toDto(cartFor(userService.requireByEmail(email)));
    }

    @Transactional
    public CartDto addItem(String email, AddCartItemRequest request) {
        Cart cart = cartFor(userService.requireByEmail(email));
        Product product = products.findById(request.productId())
                .filter(Product::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("That product is no longer available"));

        CartItem existing = cart.getItems().stream()
                .filter(i -> i.getProduct().getId().equals(product.getId()))
                .findFirst().orElse(null);
        int newQuantity = request.quantity() + (existing == null ? 0 : existing.getQuantity());
        ensureStock(product, newQuantity);

        if (existing == null) {
            cart.addItem(new CartItem(product, newQuantity));
        } else {
            existing.setQuantity(newQuantity);
            cart.touch();
        }
        return Mapper.toDto(carts.saveAndFlush(cart));
    }

    @Transactional
    public CartDto updateItem(String email, Long itemId, int quantity) {
        Cart cart = cartFor(userService.requireByEmail(email));
        CartItem item = requireItem(cart, itemId);
        ensureStock(item.getProduct(), quantity);
        item.setQuantity(quantity);
        cart.touch();
        return Mapper.toDto(cart);
    }

    @Transactional
    public CartDto removeItem(String email, Long itemId) {
        Cart cart = cartFor(userService.requireByEmail(email));
        cart.removeItem(requireItem(cart, itemId));
        return Mapper.toDto(cart);
    }

    @Transactional
    public CartDto clear(String email) {
        Cart cart = cartFor(userService.requireByEmail(email));
        cart.clear();
        return Mapper.toDto(cart);
    }

    private Cart cartFor(User user) {
        return carts.findByUserId(user.getId()).orElseGet(() -> carts.save(new Cart(user)));
    }

    private static CartItem requireItem(Cart cart, Long itemId) {
        return cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Cart item " + itemId + " was not found"));
    }

    private static void ensureStock(Product product, int quantity) {
        if (product.getStock() <= 0) {
            throw new BadRequestException(product.getName() + " is out of stock");
        }
        if (quantity > product.getStock()) {
            throw new BadRequestException("Only " + product.getStock() + " of " + product.getName() + " available");
        }
    }
}
