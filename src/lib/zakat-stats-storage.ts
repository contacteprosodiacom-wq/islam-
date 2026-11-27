export type ZakatCurrency = 'EUR' | 'USD' | 'GBP' | 'CAD' | 'XOF';
export type NisabStandard = 'silver' | 'gold';
export type GoldKarat = 24 | 21 | 18;

export interface ZakatBullionPrices {
  goldPerGram: number;
  silverPerGram: number;
}

export const CURRENCY_SYMBOLS: Record<ZakatCurrency, string> = {
  EUR: '€',
  USD: '$',
  GBP: '£',
  CAD: 'CA$',
  XOF: 'CFA',
};

/**
 * Reference bullion prices per gram (24k gold & pure silver) per currency.
 * Users can adjust these values directly in the calculator toolbar.
 */
export const DEFAULT_BULLION_PRICES: Record<ZakatCurrency, ZakatBullionPrices> = {
  EUR: { goldPerGram: 78, silverPerGram: 0.92 },
  USD: { goldPerGram: 84, silverPerGram: 1.0 },
  GBP: { goldPerGram: 66, silverPerGram: 0.78 },
  CAD: { goldPerGram: 115, silverPerGram: 1.35 },
  XOF: { goldPerGram: 51000, silverPerGram: 600 },
};

export const GOLD_KARAT_PURITY: Record<GoldKarat, number> = {
  24: 1,
  21: 21 / 24,
  18: 18 / 24,
};

export interface ZakatAssetsInput {
  savings: number;
  goldValue: number;
  goldGrams: number;
  goldKarat: GoldKarat;
  businessStocks: number;
  investments: number;
  receivables: number;
}

export interface ZakatLiabilitiesInput {
  immediateDebts: number;
  monthlyBills: number;
  commercialDebts: number;
}

export interface ZakatAssessmentInput {
  currency: ZakatCurrency;
  nisabStandard: NisabStandard;
  goldPricePerGram: number;
  silverPricePerGram: number;
  hawlMet: boolean;
  assets: ZakatAssetsInput;
  liabilities: ZakatLiabilitiesInput;
}

export interface ZakatAssessmentResult {
  goldGramsValue: number;
  totalGoldAndSilver: number;
  totalAssets: number;
  totalLiabilities: number;
  netWealth: number;
  nisabValue: number;
  nisabReached: boolean;
  nisabCoveragePct: number;
  isEligible: boolean;
  zakatDue: number;
}

export interface ZakatCalculationRecord {
  id: string;
  createdAt: string;
  label: string;
  currency: ZakatCurrency;
  nisabStandard: NisabStandard;
  goldPricePerGram: number;
  silverPricePerGram: number;
  hawlMet: boolean;
  assets: ZakatAssetsInput;
  liabilities: ZakatLiabilitiesInput;
  totalGoldAndSilver: number;
  totalAssets: number;
  totalLiabilities: number;
  netWealth: number;
  nisabValue: number;
  isEligible: boolean;
  zakatDue: number;
  status: 'planned' | 'paid';
  paidAt: string | null;
}

export const ZAKAT_STATS_STORAGE_KEY = 'islam_zakat_calculations_v1';
export const ZAKAT_STATS_UPDATED_EVENT = 'islam_zakat_stats_updated';

const MAX_STORED_RECORDS = 50;

export function roundMoney(value: number, currency: ZakatCurrency): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (currency === 'XOF') {
    return Math.round(value);
  }
  return Math.round(value * 100) / 100;
}

export function formatZakatAmount(
  amount: number,
  currency: ZakatCurrency,
  locale = 'fr-FR',
  withDecimals = true
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
  const fractionDigits = currency === 'XOF' || !withDecimals ? 0 : 2;
  const formatted = safe.toLocaleString(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  return `${formatted} ${symbol}`;
}

export function computeZakatAssessment(input: ZakatAssessmentInput): ZakatAssessmentResult {
  const safeGoldPrice = Math.max(0, Number(input.goldPricePerGram) || 0);
  const safeSilverPrice = Math.max(0, Number(input.silverPricePerGram) || 0);
  const purity = GOLD_KARAT_PURITY[input.assets.goldKarat] ?? 1;

  const goldGramsValue = roundMoney(
    Math.max(0, Number(input.assets.goldGrams) || 0) * purity * safeGoldPrice,
    input.currency
  );
  const totalGoldAndSilver = roundMoney(
    Math.max(0, Number(input.assets.goldValue) || 0) + goldGramsValue,
    input.currency
  );

  const totalAssets = roundMoney(
    Math.max(0, Number(input.assets.savings) || 0) +
      totalGoldAndSilver +
      Math.max(0, Number(input.assets.businessStocks) || 0) +
      Math.max(0, Number(input.assets.investments) || 0) +
      Math.max(0, Number(input.assets.receivables) || 0),
    input.currency
  );

  const totalLiabilities = roundMoney(
    Math.max(0, Number(input.liabilities.immediateDebts) || 0) +
      Math.max(0, Number(input.liabilities.monthlyBills) || 0) +
      Math.max(0, Number(input.liabilities.commercialDebts) || 0),
    input.currency
  );

  const netWealth = roundMoney(Math.max(0, totalAssets - totalLiabilities), input.currency);

  const nisabValue = roundMoney(
    input.nisabStandard === 'gold' ? 85 * safeGoldPrice : 595 * safeSilverPrice,
    input.currency
  );

  const nisabReached = nisabValue > 0 && netWealth >= nisabValue;
  const nisabCoveragePct =
    nisabValue > 0 ? Math.min(100, Math.round((netWealth / nisabValue) * 100)) : 0;
  const isEligible = nisabReached && input.hawlMet;
  const zakatDue = isEligible ? roundMoney(netWealth * 0.025, input.currency) : 0;

  return {
    goldGramsValue,
    totalGoldAndSilver,
    totalAssets,
    totalLiabilities,
    netWealth,
    nisabValue,
    nisabReached,
    nisabCoveragePct,
    isEligible,
    zakatDue,
  };
}

function isValidCurrency(val: unknown): val is ZakatCurrency {
  return val === 'EUR' || val === 'USD' || val === 'GBP' || val === 'CAD' || val === 'XOF';
}

function isValidKarat(val: unknown): val is GoldKarat {
  return val === 24 || val === 21 || val === 18;
}

function emitUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ZAKAT_STATS_UPDATED_EVENT));
  }
}

export function loadZakatCalculations(): ZakatCalculationRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ZAKAT_STATS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (item): item is ZakatCalculationRecord =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.createdAt === 'string' &&
          isValidCurrency(item.currency) &&
          (item.nisabStandard === 'gold' || item.nisabStandard === 'silver') &&
          typeof item.netWealth === 'number' &&
          typeof item.zakatDue === 'number'
      )
      .map((item) => ({
        ...item,
        label: typeof item.label === 'string' ? item.label : '',
        status: item.status === 'paid' ? 'paid' : 'planned',
        paidAt: typeof item.paidAt === 'string' ? item.paidAt : null,
        assets: {
          savings: Number(item.assets?.savings) || 0,
          goldValue: Number(item.assets?.goldValue) || 0,
          goldGrams: Number(item.assets?.goldGrams) || 0,
          goldKarat: isValidKarat(item.assets?.goldKarat) ? item.assets.goldKarat : 24,
          businessStocks: Number(item.assets?.businessStocks) || 0,
          investments: Number(item.assets?.investments) || 0,
          receivables: Number(item.assets?.receivables) || 0,
        },
        liabilities: {
          immediateDebts: Number(item.liabilities?.immediateDebts) || 0,
          monthlyBills: Number(item.liabilities?.monthlyBills) || 0,
          commercialDebts: Number(item.liabilities?.commercialDebts) || 0,
        },
      }));
  } catch {
    return [];
  }
}

function persistZakatCalculations(records: ZakatCalculationRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      ZAKAT_STATS_STORAGE_KEY,
      JSON.stringify(records.slice(0, MAX_STORED_RECORDS))
    );
    emitUpdate();
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function saveZakatCalculation(
  input: ZakatAssessmentInput,
  label: string
): ZakatCalculationRecord {
  const result = computeZakatAssessment(input);
  const nowIso = new Date().toISOString();
  const record: ZakatCalculationRecord = {
    id: `zakat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: nowIso,
    label: label.trim().slice(0, 80),
    currency: input.currency,
    nisabStandard: input.nisabStandard,
    goldPricePerGram: input.goldPricePerGram,
    silverPricePerGram: input.silverPricePerGram,
    hawlMet: input.hawlMet,
    assets: { ...input.assets },
    liabilities: { ...input.liabilities },
    totalGoldAndSilver: result.totalGoldAndSilver,
    totalAssets: result.totalAssets,
    totalLiabilities: result.totalLiabilities,
    netWealth: result.netWealth,
    nisabValue: result.nisabValue,
    isEligible: result.isEligible,
    zakatDue: result.zakatDue,
    status: 'planned',
    paidAt: null,
  };

  const existing = loadZakatCalculations();
  persistZakatCalculations([record, ...existing]);
  return record;
}

export function toggleZakatCalculationPaid(id: string): ZakatCalculationRecord[] {
  const records = loadZakatCalculations();
  const next = records.map((rec) => {
    if (rec.id !== id) return rec;
    const isNowPaid = rec.status !== 'paid';
    return {
      ...rec,
      status: isNowPaid ? ('paid' as const) : ('planned' as const),
      paidAt: isNowPaid ? new Date().toISOString() : null,
    };
  });
  persistZakatCalculations(next);
  return next;
}

export function deleteZakatCalculation(id: string): ZakatCalculationRecord[] {
  const next = loadZakatCalculations().filter((rec) => rec.id !== id);
  persistZakatCalculations(next);
  return next;
}

export function clearZakatCalculations(): void {
  persistZakatCalculations([]);
}

export interface ZakatStatsSummary {
  totalSaved: number;
  eligibleCount: number;
  paidCount: number;
  latestRecord: ZakatCalculationRecord | null;
}

export function computeZakatStatsSummary(
  records: ZakatCalculationRecord[]
): ZakatStatsSummary {
  return {
    totalSaved: records.length,
    eligibleCount: records.filter((r) => r.isEligible).length,
    paidCount: records.filter((r) => r.status === 'paid').length,
    latestRecord: records[0] ?? null,
  };
}
