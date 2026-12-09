package com.shopease.service;

import com.shopease.dto.CheckoutRequest;
import com.shopease.dto.Mapper;
import com.shopease.dto.OrderDto;
import com.shopease.dto.PageResponse;
import com.shopease.entity.Cart;
import com.shopease.entity.CartItem;
import com.shopease.entity.Order;
import com.shopease.entity.OrderItem;
import com.shopease.entity.OrderStatus;
import com.shopease.entity.PaymentMethod;
import com.shopease.entity.PaymentStatus;
import com.shopease.entity.Product;
import com.shopease.entity.User;
import com.shopease.exception.BadRequestException;
import com.shopease.exception.PaymentDeclinedException;
import com.shopease.exception.ResourceNotFoundException;
import com.shopease.repository.CartRepository;
import com.shopease.repository.OrderRepository;
import com.shopease.repository.ProductRepository;
import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    private static final Pattern EXPIRY = Pattern.compile("^(0[1-9]|1[0-2])\\s*/\\s*(\\d{2})$");

    private final CartRepository carts;
    private final ProductRepository products;
    private final OrderRepository orders;
    private final PaymentService payments;
    private final UserService userService;

    public OrderService(CartRepository carts, ProductRepository products, OrderRepository orders,
                        PaymentService payments, UserService userService) {
        this.carts = carts;
        this.products = products;
        this.orders = orders;
        this.payments = payments;
        this.userService = userService;
    }

    /**
     * Converts the cart into an order atomically: stock is locked and decremented, the simulated payment is
     * taken, the order is stored and the cart emptied. Any failure (including a declined card) rolls all of it back.
     */
    @Transactional
    public OrderDto checkout(String email, CheckoutRequest request) {
        User user = userService.requireByEmail(email);
        Cart cart = carts.findByUserId(user.getId())
                .filter(c -> !c.getItems().isEmpty())
                .orElseThrow(() -> new BadRequestException("Your cart is empty"));
        validateCard(request);

        Order order = new Order(user);
        BigDecimal total = BigDecimal.ZERO;
        List<CartItem> lines = cart.getItems().stream()
                .sorted(Comparator.comparing(i -> i.getProduct().getId())) // consistent lock order avoids deadlocks
                .toList();
        for (CartItem line : lines) {
            Product product = products.findByIdForUpdate(line.getProduct().getId())
                    .orElseThrow(() -> new BadRequestException("A product in your cart no longer exists"));
            if (!product.isActive()) {
                throw new BadRequestException(product.getName() + " is no longer available. Remove it from your cart.");
            }
            if (product.getStock() < line.getQuantity()) {
                throw new BadRequestException(product.getStock() == 0
                        ? product.getName() + " just sold out"
                        : "Only " + product.getStock() + " of " + product.getName() + " left");
            }
            product.setStock(product.getStock() - line.getQuantity());
            OrderItem item = new OrderItem(product, line.getQuantity());
            order.addItem(item);
            total = total.add(item.getLineTotal());
        }
        order.setTotalAmount(total);
        order.setShippingFullName(request.fullName().trim());
        order.setShippingPhone(request.phone().trim());
        order.setShippingAddress(request.address().trim());
        order.setShippingCity(request.city().trim());
        order.setShippingPostalCode(request.postalCode().trim());

        PaymentService.PaymentResult payment = payments.charge(request.paymentMethod(), request.cardNumber(), total);
        if (!payment.approved()) {
            throw new PaymentDeclinedException(payment.message());
        }
        order.setPaymentMethod(request.paymentMethod());
        order.setPaymentReference(payment.reference());
        order.setPaymentStatus(payment.pending() ? PaymentStatus.PENDING : PaymentStatus.PAID);

        cart.clear();
        return Mapper.toDto(orders.save(order));
    }

    @Transactional(readOnly = true)
    public List<OrderDto> listMine(String email) {
        User user = userService.requireByEmail(email);
        return orders.findByUserIdOrderByCreatedAtDesc(user.getId()).stream().map(Mapper::toDto).toList();
    }

    @Transactional(readOnly = true)
    public OrderDto get(String email, Long id, boolean admin) {
        if (admin) {
            return Mapper.toDto(find(id));
        }
        User user = userService.requireByEmail(email);
        return Mapper.toDto(orders.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Order " + id + " was not found")));
    }

    /** Customers may cancel only while the order is still PLACED. */
    @Transactional
    public OrderDto cancelMine(String email, Long id) {
        User user = userService.requireByEmail(email);
        Order order = orders.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Order " + id + " was not found"));
        if (order.getStatus() != OrderStatus.PLACED) {
            throw new BadRequestException("This order is already being processed and can no longer be cancelled");
        }
        applyStatus(order, OrderStatus.CANCELLED);
        return Mapper.toDto(order);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderDto> listAll(OrderStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.of(status == null ? orders.findAll(pageable) : orders.findByStatus(status, pageable),
                Mapper::toDto);
    }

    @Transactional
    public OrderDto updateStatus(Long id, OrderStatus target) {
        Order order = find(id);
        applyStatus(order, target);
        return Mapper.toDto(order);
    }

    void applyStatus(Order order, OrderStatus target) {
        if (!order.getStatus().canMoveTo(target)) {
            throw new BadRequestException("An order that is " + order.getStatus() + " cannot be changed to " + target);
        }
        if (target == OrderStatus.CANCELLED) {
            order.getItems().stream()
                    .sorted(Comparator.comparing(i -> i.getProduct().getId()))
                    .forEach(i -> products.findByIdForUpdate(i.getProduct().getId())
                            .ifPresent(p -> p.setStock(p.getStock() + i.getQuantity())));
            if (order.getPaymentStatus() == PaymentStatus.PAID) {
                order.setPaymentStatus(PaymentStatus.REFUNDED); // simulated refund
            }
        }
        if (target == OrderStatus.DELIVERED && order.getPaymentMethod() == PaymentMethod.CASH_ON_DELIVERY) {
            order.setPaymentStatus(PaymentStatus.PAID);
        }
        order.setStatus(target);
    }

    private Order find(Long id) {
        return orders.findById(id).orElseThrow(() -> new ResourceNotFoundException("Order " + id + " was not found"));
    }

    private static void validateCard(CheckoutRequest r) {
        if (r.paymentMethod() != PaymentMethod.CARD) {
            return;
        }
        String number = r.cardNumber() == null ? "" : r.cardNumber().replaceAll("\\s|-", "");
        if (!number.matches("\\d{13,19}")) {
            throw new BadRequestException("Enter a valid card number");
        }
        Matcher m = EXPIRY.matcher(r.cardExpiry() == null ? "" : r.cardExpiry().trim());
        if (!m.matches()) {
            throw new BadRequestException("Enter the card expiry as MM/YY");
        }
        YearMonth expiry = YearMonth.of(2000 + Integer.parseInt(m.group(2)), Integer.parseInt(m.group(1)));
        if (expiry.isBefore(YearMonth.now())) {
            throw new BadRequestException("This card has expired");
        }
        if (r.cardCvv() == null || !r.cardCvv().trim().matches("\\d{3,4}")) {
            throw new BadRequestException("Enter the 3 or 4 digit security code");
        }
    }
}
