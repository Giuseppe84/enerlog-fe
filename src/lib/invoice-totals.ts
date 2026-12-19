import type { TaxRegime } from "@/types/invoice";

// Anteprima dei totali: replica il calcolo del backend, che resta quello che vale
export interface TotalsInput {
  regime: TaxRegime;
  items: { quantity: number; unitPrice: number; vatRate: number }[];
  pensionFundRate: number;
  pensionFundVatRate: number;
  withholdingRate: number;
  chargeStampDuty: boolean;
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const STAMP_THRESHOLD = 77.47;
export const STAMP_AMOUNT = 2;

export function computeTotals(input: TotalsInput) {
  const forfettario = input.regime === "FORFETTARIO";
  const lines = input.items.map((i) => ({
    taxable: r2(i.quantity * i.unitPrice),
    rate: forfettario ? 0 : i.vatRate,
  }));
  const subtotal = r2(lines.reduce((s, l) => s + l.taxable, 0));

  const fundAmount = input.pensionFundRate > 0 ? r2((subtotal * input.pensionFundRate) / 100) : 0;
  const bases = new Map<number, number>();
  const addBase = (rate: number, base: number) => bases.set(rate, (bases.get(rate) ?? 0) + base);
  lines.forEach((l) => addBase(l.rate, l.taxable));
  if (fundAmount) addBase(forfettario ? 0 : input.pensionFundVatRate, fundAmount);

  const taxAmount = r2([...bases].reduce((s, [rate, base]) => s + r2((base * rate) / 100), 0));
  const stampDutyApplies = (bases.get(0) ?? 0) > STAMP_THRESHOLD;
  const stampDutyAmount = stampDutyApplies && input.chargeStampDuty ? STAMP_AMOUNT : 0;
  const withholdingAmount =
    !forfettario && input.withholdingRate > 0 ? r2((subtotal * input.withholdingRate) / 100) : 0;
  const totalAmount = r2(subtotal + fundAmount + taxAmount + stampDutyAmount);

  return {
    lines, subtotal, fundAmount, taxAmount, stampDutyApplies, stampDutyAmount,
    withholdingAmount, totalAmount, netPayable: r2(totalAmount - withholdingAmount),
  };
}