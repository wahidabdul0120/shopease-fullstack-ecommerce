package com.shopease.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopease.dto.CheckoutRequest;
import com.shopease.dto.OrderDto;
import com.shopease.entity.Cart;
import com.shopease.entity.CartItem;
import com.shopease.entity.Category;
import com.shopease.entity.Order;
import com.shopease.entity.OrderStatus;
import com.shopease.entity.PaymentMethod;
import com.shopease.entity.PaymentStatus;
import com.shopease.entity.Product;
import com.shopease.entity.Role;
import com.shopease.entity.User;
import com.shopease.exception.BadRequestException;
import com.shopease.exception.PaymentDeclinedException;
import com.shopease.repository.CartRepository;
import com.shopease.repository.OrderRepository;
import com.shopease.repository.ProductRepository;
import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class OrderServiceTest {

    @Mock CartRepository carts;
    @Mock ProductRepository products;
    @Mock OrderRepository orders;
    @Mock UserService userService;

    OrderService service;
    User user;
    Product product;
    Cart cart;

    @BeforeEach
    void setUp() {
        service = new OrderService(carts, products, orders, new PaymentService(), userService);
        user = new User("Test User", "t@example.com", "hash", Role.USER);
        ReflectionTestUtils.setField(user, "id", 1L);
        product = new Product("Widget", "d", new BigDecimal("10.00"), 5, null, new Category("Cat", null));
        ReflectionTestUtils.setField(product, "id", 7L);
        cart = new Cart(user);
        cart.addItem(new CartItem(product, 2));

        when(userService.requireByEmail("t@example.com")).thenReturn(user);
        when(carts.findByUserId(1L)).thenReturn(Optional.of(cart));
        when(products.findByIdForUpdate(7L)).thenReturn(Optional.of(product));
        when(orders.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private CheckoutRequest card(String number) {
        String expiry = String.format("%02d/%02d", YearMonth.now().plusYears(2).getMonthValue(),
                YearMonth.now().plusYears(2).getYear() % 100);
        return new CheckoutRequest("Test User", "555", "1 Main St", "Town", "12345",
                PaymentMethod.CARD, number, expiry, "123");
    }

    @Test
    void checkoutWithApprovedCardCreatesPaidOrderAndDecrementsStock() {
        OrderDto dto = service.checkout("t@example.com", card("4242 4242 4242 4242"));

        assertEquals(new BigDecimal("20.00"), dto.totalAmount());
        assertEquals(PaymentStatus.PAID, dto.paymentStatus());
        assertEquals(OrderStatus.PLACED, dto.status());
        assertEquals(3, product.getStock());
        assertTrue(cart.getItems().isEmpty());
        assertTrue(dto.paymentReference().startsWith("SIM-"));
    }

    @Test
    void cashOnDeliveryLeavesPaymentPending() {
        CheckoutRequest cod = new CheckoutRequest("Test User", "555", "1 Main St", "Town", "12345",
                PaymentMethod.CASH_ON_DELIVERY, null, null, null);
        OrderDto dto = service.checkout("t@example.com", cod);
        assertEquals(PaymentStatus.PENDING, dto.paymentStatus());
    }

    @Test
    void declinedCardThrowsAndNothingIsSaved() {
        assertThrows(PaymentDeclinedException.class,
                () -> service.checkout("t@example.com", card(PaymentService.DECLINED_TEST_CARD)));
        verify(orders, never()).save(any());
    }

    @Test
    void insufficientStockIsRejected() {
        product.setStock(1);
        assertThrows(BadRequestException.class, () -> service.checkout("t@example.com", card("4242424242424242")));
        verify(orders, never()).save(any());
    }

    @Test
    void emptyCartIsRejected() {
        cart.clear();
        assertThrows(BadRequestException.class, () -> service.checkout("t@example.com", card("4242424242424242")));
    }

    @Test
    void malformedCardNumberIsRejected() {
        assertThrows(BadRequestException.class, () -> service.checkout("t@example.com", card("12")));
    }

    @Test
    void cancellingRestoresStockAndRefundsPaidOrder() {
        OrderDto placed = service.checkout("t@example.com", card("4242424242424242"));
        assertEquals(3, product.getStock());

        Order order = new Order(user);
        order.addItem(new com.shopease.entity.OrderItem(product, 2));
        order.setPaymentMethod(PaymentMethod.CARD);
        order.setPaymentStatus(PaymentStatus.PAID);
        ReflectionTestUtils.setField(order, "id", 99L);
        when(orders.findByIdAndUserId(99L, 1L)).thenReturn(Optional.of(order));

        service.cancelMine("t@example.com", 99L);

        assertEquals(5, product.getStock());
        assertEquals(OrderStatus.CANCELLED, order.getStatus());
        assertEquals(PaymentStatus.REFUNDED, order.getPaymentStatus());
        assertEquals(OrderStatus.PLACED, placed.status());
    }

    @Test
    void invalidStatusTransitionIsRejected() {
        Order order = new Order(user);
        order.setStatus(OrderStatus.DELIVERED);
        when(orders.findById(anyLong())).thenReturn(Optional.of(order));
        assertThrows(BadRequestException.class, () -> service.updateStatus(1L, OrderStatus.PROCESSING));
    }
}
