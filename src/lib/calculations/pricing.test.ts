import { describe, expect, it } from "vitest";
import {
  calculateBillSummary,
  calculateChangeDue,
  calculateLineTotals,
  calculateProductDiscount,
} from "./pricing";

describe("Financial & Discount Calculations", () => {
  it("calculates percentage discount accurately (Rs. 1,000 @ 10% -> Rs. 900)", () => {
    const result = calculateProductDiscount(1000, 10);
    expect(result.discountAmount).toBe(100);
    expect(result.finalPrice).toBe(900);
  });

  it("clamps invalid negative prices and discounts > 100%", () => {
    const neg = calculateProductDiscount(-250, 15);
    expect(neg.originalPrice).toBe(0);
    expect(neg.finalPrice).toBe(0);

    const over = calculateProductDiscount(500, 140);
    expect(over.discountPercent).toBe(100);
    expect(over.discountAmount).toBe(500);
    expect(over.finalPrice).toBe(0);
  });

  it("calculates Coca-Cola 1L example accurately (Rs. 350 @ 10% x 2 = Rs. 630)", () => {
    const line = calculateLineTotals({
      unitPrice: 350,
      costPrice: 250,
      discountPercent: 10,
      quantity: 2,
    });
    expect(line.unitDiscountAmount).toBe(35);
    expect(line.finalUnitPrice).toBe(315);
    expect(line.lineSubtotal).toBe(700);
    expect(line.lineDiscountTotal).toBe(70);
    expect(line.lineTotal).toBe(630);
    expect(line.estimatedGrossProfit).toBe(130);
  });

  it("calculates multi-item bill summary with additional charges and exact decimal precision", () => {
    const summary = calculateBillSummary(
      [
        { unitPrice: 350, costPrice: 250, discountPercent: 10, quantity: 2 },
        { unitPrice: 199.99, costPrice: 120, discountPercent: 5, quantity: 3 },
      ],
      25.5
    );
    expect(summary.subtotal).toBe(1299.97);
    expect(summary.discountTotal).toBe(100);
    expect(summary.additionalCharges).toBe(25.5);
    expect(summary.totalAmount).toBe(1225.47);
    expect(summary.totalItemsCount).toBe(5);
  });

  it("calculates change due accurately", () => {
    expect(calculateChangeDue(630, 1000)).toBe(370);
    expect(calculateChangeDue(630, 500)).toBe(0);
  });
});
