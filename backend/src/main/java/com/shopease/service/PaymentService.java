package com.shopease.service;

import com.shopease.entity.PaymentMethod;
import java.math.BigDecimal;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * SIMULATED payment processor for demos. No real gateway is contacted and no card data is stored.
 * <ul>
 *   <li>Cash on delivery: payment stays pending until delivery.</li>
 *   <li>Card: any well-formed card is approved, except {@value #DECLINED_TEST_CARD}, which is declined.</li>
 * </ul>
 */
@Service
public class PaymentService {

    public static final String DECLINED_TEST_CARD = "4000000000000002";

    public record PaymentResult(boolean approved, boolean pending, String reference, String message) {
    }

    public PaymentResult charge(PaymentMethod method, String cardNumber, BigDecimal amount) {
        if (method == PaymentMethod.CASH_ON_DELIVERY) {
            return new PaymentResult(true, true, reference("COD"), "Pay in cash on delivery");
        }
        String digits = cardNumber == null ? "" : cardNumber.replaceAll("\\s|-", "");
        if (digits.equals(DECLINED_TEST_CARD)) {
            return new PaymentResult(false, false, null, "Your card was declined (simulated). Try a different card.");
        }
        return new PaymentResult(true, false, reference("SIM"), "Payment approved (simulated)");
    }

    private static String reference(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase(Locale.ROOT);
    }
}
