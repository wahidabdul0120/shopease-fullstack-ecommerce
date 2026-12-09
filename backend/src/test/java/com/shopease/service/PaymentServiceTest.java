package com.shopease.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.shopease.entity.PaymentMethod;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class PaymentServiceTest {

    private final PaymentService service = new PaymentService();

    @Test
    void approvesOrdinaryCards() {
        PaymentService.PaymentResult r = service.charge(PaymentMethod.CARD, "4242 4242 4242 4242", BigDecimal.TEN);
        assertTrue(r.approved());
        assertFalse(r.pending());
    }

    @Test
    void declinesTheDocumentedTestCard() {
        assertFalse(service.charge(PaymentMethod.CARD, "4000-0000-0000-0002", BigDecimal.TEN).approved());
    }

    @Test
    void cashOnDeliveryIsApprovedButPending() {
        PaymentService.PaymentResult r = service.charge(PaymentMethod.CASH_ON_DELIVERY, null, BigDecimal.TEN);
        assertTrue(r.approved());
        assertTrue(r.pending());
    }
}
