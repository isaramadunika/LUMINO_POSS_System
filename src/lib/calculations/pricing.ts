/**
 * Exact financial calculations using integer-cent rounding to prevent IEEE-754 drift.
 * Mirrors the PostgreSQL ROUND(..., 2) formulas used in products and complete_sale().
 */

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function toCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export interface DiscountBreakdown {
  originalPrice: number;
  discountPercent: number;
  discountAmount: number;
  finalPrice: number;
}

export function calculateProductDiscount(
  sellingPrice: number,
  discountPercent: number
): DiscountBreakdown {
  const safePrice = Math.max(0, roundMoney(sellingPrice));
  const safePercent = Math.min(100, Math.max(0, roundMoney(discountPercent)));
  const discountAmount = roundMoney((safePrice * safePercent) / 100);
  const finalPrice = roundMoney(Math.max(0, safePrice - discountAmount));

  return {
    originalPrice: safePrice,
    discountPercent: safePercent,
    discountAmount,
    finalPrice,
  };
}

export interface CartLineInput {
  unitPrice: number;
  costPrice?: number;
  discountPercent: number;
  quantity: number;
}

export interface CartLineTotals {
  unitPrice: number;
  discountPercent: number;
  unitDiscountAmount: number;
  finalUnitPrice: number;
  quantity: number;
  lineSubtotal: number;
  lineDiscountTotal: number;
  lineTotal: number;
  estimatedGrossProfit: number;
}

export function calculateLineTotals(item: CartLineInput): CartLineTotals {
  const qty = Math.max(0, Math.floor(item.quantity));
  const breakdown = calculateProductDiscount(item.unitPrice, item.discountPercent);
  const cost = Math.max(0, roundMoney(item.costPrice ?? 0));

  const lineSubtotal = fromCents(toCents(breakdown.originalPrice) * qty);
  const lineDiscountTotal = fromCents(toCents(breakdown.discountAmount) * qty);
  const lineTotal = fromCents(toCents(breakdown.finalPrice) * qty);
  const estimatedGrossProfit = fromCents(
    (toCents(breakdown.finalPrice) - toCents(cost)) * qty
  );

  return {
    unitPrice: breakdown.originalPrice,
    discountPercent: breakdown.discountPercent,
    unitDiscountAmount: breakdown.discountAmount,
    finalUnitPrice: breakdown.finalPrice,
    quantity: qty,
    lineSubtotal,
    lineDiscountTotal,
    lineTotal,
    estimatedGrossProfit,
  };
}

export interface BillSummary {
  subtotal: number;
  discountTotal: number;
  additionalCharges: number;
  totalAmount: number;
  totalItemsCount: number;
  estimatedGrossProfit: number;
}

export function calculateBillSummary(
  items: CartLineInput[],
  additionalCharges = 0
): BillSummary {
  let subtotalCents = 0;
  let discountCents = 0;
  let lineTotalCents = 0;
  let profitCents = 0;
  let totalItemsCount = 0;

  for (const item of items) {
    const line = calculateLineTotals(item);
    subtotalCents += toCents(line.lineSubtotal);
    discountCents += toCents(line.lineDiscountTotal);
    lineTotalCents += toCents(line.lineTotal);
    profitCents += toCents(line.estimatedGrossProfit);
    totalItemsCount += line.quantity;
  }

  const chargesCents = Math.max(0, toCents(additionalCharges));
  const totalCents = Math.max(0, lineTotalCents + chargesCents);

  return {
    subtotal: fromCents(subtotalCents),
    discountTotal: fromCents(discountCents),
    additionalCharges: fromCents(chargesCents),
    totalAmount: fromCents(totalCents),
    totalItemsCount,
    estimatedGrossProfit: fromCents(profitCents),
  };
}

export function calculateChangeDue(
  totalAmount: number,
  amountTendered: number
): number {
  const diffCents = toCents(amountTendered) - toCents(totalAmount);
  return diffCents > 0 ? fromCents(diffCents) : 0;
}
