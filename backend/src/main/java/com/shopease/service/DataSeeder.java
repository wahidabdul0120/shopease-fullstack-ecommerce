package com.shopease.service;

import com.shopease.config.AppProperties;
import com.shopease.entity.Category;
import com.shopease.entity.Product;
import com.shopease.entity.Role;
import com.shopease.entity.User;
import com.shopease.repository.CategoryRepository;
import com.shopease.repository.ProductRepository;
import com.shopease.repository.UserRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Inserts the demo accounts and sample catalog on first start (idempotent). */
@Component
public class DataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final AppProperties props;
    private final UserRepository users;
    private final CategoryRepository categories;
    private final ProductRepository products;
    private final PasswordEncoder encoder;

    public DataSeeder(AppProperties props, UserRepository users, CategoryRepository categories,
                      ProductRepository products, PasswordEncoder encoder) {
        this.props = props;
        this.users = users;
        this.categories = categories;
        this.products = products;
        this.encoder = encoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        AppProperties.Seed seed = props.seed();
        if (!seed.enabled()) {
            return;
        }
        if (!users.existsByEmail(seed.adminEmail())) {
            users.save(new User("ShopEase Admin", seed.adminEmail(), encoder.encode(seed.adminPassword()), Role.ADMIN));
            log.info("Created demo admin account {}", seed.adminEmail());
        }
        if (!users.existsByEmail(seed.demoUserEmail())) {
            users.save(new User("Demo Customer", seed.demoUserEmail(), encoder.encode(seed.demoUserPassword()), Role.USER));
            log.info("Created demo customer account {}", seed.demoUserEmail());
        }
        if (categories.count() == 0 && products.count() == 0) {
            seedCatalog();
        }
    }

    private void seedCatalog() {
        List<Product> all = new ArrayList<>();

        Category electronics = categories.save(new Category("Electronics", "Phones, audio and everyday tech"));
        all.add(p(electronics, "Wireless Noise-Cancelling Headphones", "Over-ear Bluetooth headphones with active noise cancelling and 30 hours of battery life.", "129.99", 25));
        all.add(p(electronics, "Mechanical Keyboard 75%", "Compact hot-swappable keyboard with tactile switches and white backlight.", "89.00", 40));
        all.add(p(electronics, "Portable Power Bank 20,000 mAh", "Fast-charging USB-C power bank that charges a phone up to five times.", "39.50", 60));
        all.add(p(electronics, "4K Action Camera", "Waterproof 4K camera with image stabilisation and a mounting kit.", "149.00", 12));
        all.add(p(electronics, "Smart Fitness Band", "Heart-rate, sleep and step tracking with a 14-day battery.", "49.99", 3));

        Category home = categories.save(new Category("Home & Kitchen", "Cookware, appliances and decor"));
        all.add(p(home, "Cast Iron Skillet 26 cm", "Pre-seasoned skillet that goes from stovetop to oven to table.", "34.90", 30));
        all.add(p(home, "Pour-Over Coffee Set", "Glass server, reusable steel filter and a gooseneck kettle.", "56.00", 18));
        all.add(p(home, "Bamboo Cutting Board", "Large reversible board with a juice groove, easy on knives.", "24.99", 45));
        all.add(p(home, "Ceramic Dinner Set (12 pieces)", "Four plates, bowls and mugs in a speckled matte glaze.", "78.00", 15));
        all.add(p(home, "LED Desk Lamp", "Dimmable lamp with three colour temperatures and a USB charging port.", "29.99", 50));

        Category fashion = categories.save(new Category("Fashion", "Clothing, shoes and accessories"));
        all.add(p(fashion, "Classic Denim Jacket", "Mid-weight cotton denim jacket with a relaxed fit.", "64.00", 22));
        all.add(p(fashion, "Organic Cotton T-Shirt", "Soft everyday tee in a heavyweight organic cotton jersey.", "19.99", 120));
        all.add(p(fashion, "Canvas Sneakers", "Low-top sneakers with a cushioned insole and rubber sole.", "44.50", 35));
        all.add(p(fashion, "Leather Card Wallet", "Slim full-grain leather wallet that holds up to eight cards.", "27.00", 4));
        all.add(p(fashion, "Wool Beanie", "Warm ribbed beanie knitted from merino wool.", "16.50", 70));

        Category books = categories.save(new Category("Books", "Fiction, non-fiction and learning"));
        all.add(p(books, "The Pragmatic Programmer", "Classic guide to practical software craftsmanship.", "42.00", 28));
        all.add(p(books, "Atomic Habits", "A practical framework for building good habits and breaking bad ones.", "18.99", 55));
        all.add(p(books, "Cooking for Beginners", "One hundred simple recipes with clear, photographed steps.", "22.50", 33));
        all.add(p(books, "World Atlas, Illustrated", "Hardcover atlas with up-to-date maps and country profiles.", "35.00", 14));

        Category sports = categories.save(new Category("Sports & Outdoors", "Gear for training and adventure"));
        all.add(p(sports, "Yoga Mat 6 mm", "Non-slip, high-density mat with a carrying strap.", "26.00", 48));
        all.add(p(sports, "Adjustable Dumbbell Pair", "Two dumbbells that adjust from 2 to 12 kg each.", "119.00", 9));
        all.add(p(sports, "Insulated Water Bottle 750 ml", "Double-wall steel bottle that keeps drinks cold for 24 hours.", "21.99", 85));
        all.add(p(sports, "Trekking Backpack 40 L", "Lightweight backpack with a rain cover and ventilated back panel.", "74.90", 16));

        Category beauty = categories.save(new Category("Beauty & Care", "Skincare and personal care"));
        all.add(p(beauty, "Hydrating Face Moisturiser", "Daily light moisturiser with hyaluronic acid, fragrance free.", "17.90", 65));
        all.add(p(beauty, "Natural Bar Soap Trio", "Three cold-process soaps: oat, lavender and charcoal.", "12.50", 90));
        all.add(p(beauty, "Electric Toothbrush", "Rechargeable brush with a two-minute timer and three modes.", "39.00", 27));
        all.add(p(beauty, "Beard Care Kit", "Oil, balm and a boar-bristle brush in a gift tin.", "31.00", 0));

        products.saveAll(all);
        log.info("Seeded {} sample products", all.size());
    }

    private static Product p(Category category, String name, String description, String price, int stock) {
        return new Product(name, description, new BigDecimal(price), stock, null, category);
    }
}
