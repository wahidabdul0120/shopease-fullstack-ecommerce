package com.shopease.controller;

import com.shopease.dto.CategoryDto;
import com.shopease.dto.CategoryRequest;
import com.shopease.dto.DashboardDto;
import com.shopease.dto.OrderDto;
import com.shopease.dto.PageResponse;
import com.shopease.dto.ProductDto;
import com.shopease.dto.ProductRequest;
import com.shopease.dto.UpdateOrderStatusRequest;
import com.shopease.entity.OrderStatus;
import com.shopease.service.AdminService;
import com.shopease.service.CategoryService;
import com.shopease.service.OrderService;
import com.shopease.service.ProductService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Every route here requires ROLE_ADMIN (enforced in SecurityConfig for /api/admin/**). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService admin;
    private final ProductService products;
    private final CategoryService categories;
    private final OrderService orders;

    public AdminController(AdminService admin, ProductService products, CategoryService categories,
                           OrderService orders) {
        this.admin = admin;
        this.products = products;
        this.categories = categories;
        this.orders = orders;
    }

    @GetMapping("/dashboard")
    public DashboardDto dashboard() {
        return admin.dashboard();
    }

    // ---- products ----

    @GetMapping("/products")
    public PageResponse<ProductDto> listProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return products.search(q, categoryId, null, null, "name", page, size, true);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductDto createProduct(@Valid @RequestBody ProductRequest request) {
        return products.create(request);
    }

    @PutMapping("/products/{id}")
    public ProductDto updateProduct(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return products.update(id, request);
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archiveProduct(@PathVariable Long id) {
        products.archive(id);
    }

    // ---- categories ----

    @GetMapping("/categories")
    public List<CategoryDto> listCategories() {
        return categories.list();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryDto createCategory(@Valid @RequestBody CategoryRequest request) {
        return categories.create(request);
    }

    @PutMapping("/categories/{id}")
    public CategoryDto updateCategory(@PathVariable Long id, @Valid @RequestBody CategoryRequest request) {
        return categories.update(id, request);
    }

    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable Long id) {
        categories.delete(id);
    }

    // ---- orders ----

    @GetMapping("/orders")
    public PageResponse<OrderDto> listOrders(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return orders.listAll(status, page, size);
    }

    @GetMapping("/orders/{id}")
    public OrderDto getOrder(@PathVariable Long id) {
        return orders.get(null, id, true);
    }

    @PutMapping("/orders/{id}/status")
    public OrderDto updateOrderStatus(@PathVariable Long id, @Valid @RequestBody UpdateOrderStatusRequest request) {
        return orders.updateStatus(id, request.status());
    }
}
