package com.shopease.service;

import com.shopease.dto.Mapper;
import com.shopease.dto.PageResponse;
import com.shopease.dto.ProductDto;
import com.shopease.dto.ProductRequest;
import com.shopease.entity.Category;
import com.shopease.entity.Product;
import com.shopease.exception.ResourceNotFoundException;
import com.shopease.repository.CartItemRepository;
import com.shopease.repository.ProductRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {

    private static final int MAX_PAGE_SIZE = 60;

    private final ProductRepository products;
    private final CartItemRepository cartItems;
    private final CategoryService categories;

    public ProductService(ProductRepository products, CartItemRepository cartItems, CategoryService categories) {
        this.products = products;
        this.cartItems = cartItems;
        this.categories = categories;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductDto> search(String q, Long categoryId, BigDecimal minPrice, BigDecimal maxPrice,
                                           String sort, int page, int size, boolean includeInactive) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE), sortFor(sort));
        return PageResponse.of(
                products.findAll(ProductSpecifications.filter(q, categoryId, minPrice, maxPrice, includeInactive), pageable),
                Mapper::toDto);
    }

    @Transactional(readOnly = true)
    public ProductDto get(Long id, boolean includeInactive) {
        Product product = find(id);
        if (!product.isActive() && !includeInactive) {
            throw new ResourceNotFoundException("Product " + id + " was not found");
        }
        return Mapper.toDto(product);
    }

    @Transactional
    public ProductDto create(ProductRequest request) {
        Category category = categories.find(request.categoryId());
        Product product = new Product(request.name().trim(), clean(request.description()), scale(request.price()),
                request.stock(), clean(request.imageUrl()), category);
        product.setActive(request.active() == null || request.active());
        return Mapper.toDto(products.save(product));
    }

    @Transactional
    public ProductDto update(Long id, ProductRequest request) {
        Product product = find(id);
        product.setName(request.name().trim());
        product.setDescription(clean(request.description()));
        product.setPrice(scale(request.price()));
        product.setStock(request.stock());
        product.setImageUrl(clean(request.imageUrl()));
        product.setCategory(categories.find(request.categoryId()));
        if (request.active() != null) {
            product.setActive(request.active());
        }
        if (!product.isActive()) {
            cartItems.deleteByProductId(id);
        }
        return Mapper.toDto(product);
    }

    /** Products referenced by past orders cannot be hard-deleted, so "delete" archives them. */
    @Transactional
    public void archive(Long id) {
        Product product = find(id);
        product.setActive(false);
        cartItems.deleteByProductId(id);
    }

    private Product find(Long id) {
        return products.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product " + id + " was not found"));
    }

    private static Sort sortFor(String sort) {
        if (sort == null) {
            return Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by("id"));
        }
        return switch (sort) {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "price").and(Sort.by("id"));
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "price").and(Sort.by("id"));
            case "name" -> Sort.by(Sort.Direction.ASC, "name").and(Sort.by("id"));
            default -> Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by("id"));
        };
    }

    private static BigDecimal scale(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private static String clean(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
