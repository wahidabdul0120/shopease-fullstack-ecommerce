package com.shopease.service;

import com.shopease.dto.CategoryDto;
import com.shopease.dto.CategoryRequest;
import com.shopease.dto.Mapper;
import com.shopease.entity.Category;
import com.shopease.exception.ConflictException;
import com.shopease.exception.ResourceNotFoundException;
import com.shopease.repository.CategoryRepository;
import com.shopease.repository.ProductRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {

    private final CategoryRepository categories;
    private final ProductRepository products;

    public CategoryService(CategoryRepository categories, ProductRepository products) {
        this.categories = categories;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> list() {
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : products.countActiveByCategory()) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        return categories.findAll(Sort.by("name")).stream()
                .map(c -> Mapper.toDto(c, counts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional
    public CategoryDto create(CategoryRequest request) {
        String name = request.name().trim();
        if (categories.existsByNameIgnoreCase(name)) {
            throw new ConflictException("A category named \"" + name + "\" already exists");
        }
        Category saved = categories.save(new Category(name, blankToNull(request.description())));
        return Mapper.toDto(saved, 0);
    }

    @Transactional
    public CategoryDto update(Long id, CategoryRequest request) {
        Category category = find(id);
        String name = request.name().trim();
        categories.findByNameIgnoreCase(name).filter(other -> !other.getId().equals(id)).ifPresent(other -> {
            throw new ConflictException("A category named \"" + name + "\" already exists");
        });
        category.setName(name);
        category.setDescription(blankToNull(request.description()));
        long count = products.countActiveByCategory().stream()
                .filter(row -> id.equals(row[0])).mapToLong(row -> (Long) row[1]).findFirst().orElse(0L);
        return Mapper.toDto(category, count);
    }

    @Transactional
    public void delete(Long id) {
        Category category = find(id);
        if (products.existsByCategoryId(id)) {
            throw new ConflictException("This category still has products. Move or remove them first.");
        }
        categories.delete(category);
    }

    Category find(Long id) {
        return categories.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category " + id + " was not found"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
