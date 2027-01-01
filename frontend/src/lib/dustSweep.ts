import { feeUnitsForBps, grossUpForBps } from "./cctp.mjs";

export type DustSweepPriority = "smallest" | "largest";

export interface DustSweepSource {
  id: string;
  chainId: string | number;
  balanceUsdc: number;
  /** Raw six-decimal token balance from the live source, when available. */
  balanceUnits6?: bigint;
}

export interface FundingGasEligibility {
  status: "ready" | "insufficient" | "unknown";
  reason?: string;
}

/**
 * Keep unreviewed sources visible and usable, but once a live gas check marks a
 * chain insufficient or unknown, remove that chain from executable allocation.
 * This lets the existing integer allocator recalculate from eligible pockets
 * without changing a customer's utilization ceiling or source debit.
 */
export function filterGasEligibleSources<T extends { id: string; chainId?: string | number }>(
  sources: readonly T[],
  eligibility: Readonly<Record<string, FundingGasEligibility | undefined>>,
): T[] {
  return sources.filter((source) => {
    const state = eligibility[String(source.chainId)];
    return !state || state.status === "ready";
  });
}

export interface DustSweepPlanRow<T extends DustSweepSource = DustSweepSource>
  extends DustSweepSource {
  source: T;
  amountUsdc: number;
  netAmountUsdc: number;
  feeUsdc: number;
  amountUnits6: bigint;
  netAmountUnits6: bigint;
  feeUnits6: bigint;
  balanceUnits6: bigint;
  utilizationCapUnits6: bigint;
  feeBps: number;
}

export interface DustSweepPreferences {
  fundingPriority: DustSweepPriority;
  utilizationPercent: number;
  adaptiveIncrease: boolean;
}

export const DUST_SWEEP_PREFERENCES_STORAGE_KEY =
  "tacenda_dust_sweep_preferences_v1";

const DEFAULT_PREFERENCES: DustSweepPreferences = {
  fundingPriority: "smallest",
  utilizationPercent: 100,
  adaptiveIncrease: false,
};

function clampPercent(value: unknown): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return DEFAULT_PREFERENCES.utilizationPercent;
  return Math.min(100, Math.max(5, Math.round(numeric / 5) * 5));
}

export function normalizeDustSweepPreferences(
  value: unknown,
): DustSweepPreferences {
  if (!value || typeof value !== "object") return { ...DEFAULT_PREFERENCES };
  const raw = value as Partial<DustSweepPreferences>;
  return {
    fundingPriority: raw.fundingPriority === "largest" ? "largest" : "smallest",
    utilizationPercent: clampPercent(raw.utilizationPercent),
    adaptiveIncrease: raw.adaptiveIncrease === true,
  };
}

export function loadDustSweepPreferences(): DustSweepPreferences {
  if (typeof localStorage === "undefined") return { ...DEFAULT_PREFERENCES };
  try {
    const raw = localStorage.getItem(DUST_SWEEP_PREFERENCES_STORAGE_KEY);
    return raw
      ? normalizeDustSweepPreferences(JSON.parse(raw))
      : { ...DEFAULT_PREFERENCES };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function saveDustSweepPreferences(
  preferences: DustSweepPreferences,
): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(
      DUST_SWEEP_PREFERENCES_STORAGE_KEY,
      JSON.stringify(normalizeDustSweepPreferences(preferences)),
    );
  } catch {
    // Preference persistence is optional and must not affect payment planning.
  }
}

function usdcUnits(value: number): bigint {
  if (!Number.isFinite(value) || value <= 0) return 0n;
  // The display number is only a compatibility fallback. Canonicalize it to
  // six decimals before converting so binary floating-point multiplication
  // never enforces a cap in non-token units.
  const [whole, fraction = ""] = value.toFixed(6).split(".");
  return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0"));
}

function sourceBalanceUnits(source: DustSweepSource): bigint {
  return source.balanceUnits6 ?? usdcUnits(source.balanceUsdc);
}

export interface BuildDustSweepPlanParams<T extends DustSweepSource> {
  sources: T[];
  requiredUnits: bigint | null;
  sourceFeesBps: Record<string, number>;
  fixedFeesByChain?: Record<string, bigint>;
  priority: DustSweepPriority;
  utilizationPercent: number;
}

export function buildDustSweepPlan<T extends DustSweepSource>({
  sources,
  requiredUnits,
  sourceFeesBps,
  fixedFeesByChain = {},
  priority,
  utilizationPercent,
}: BuildDustSweepPlanParams<T>): DustSweepPlanRow<T>[] {
  if (requiredUnits === null || requiredUnits <= 0n) return [];
  const percent = BigInt(clampPercent(utilizationPercent));
  const sorted = [...sources].sort((left, right) =>
    priority === "smallest"
      ? sourceBalanceUnits(left) < sourceBalanceUnits(right) ? -1 : sourceBalanceUnits(left) > sourceBalanceUnits(right) ? 1 : 0
      : sourceBalanceUnits(right) < sourceBalanceUnits(left) ? -1 : sourceBalanceUnits(right) > sourceBalanceUnits(left) ? 1 : 0,
  );
  let remaining = requiredUnits;
  const plan: DustSweepPlanRow<T>[] = [];

  for (const source of sorted) {
    if (remaining <= 0n) break;
    const chain = String(source.chainId);
    const sourceBps = chain === "stellar" ? 0 : sourceFeesBps[chain];
    if (sourceBps === undefined) continue;
    const fixedFeeUnits = chain === "stellar" ? 0n : fixedFeesByChain[chain] ?? 0n;

    const balanceUnits6 = sourceBalanceUnits(source);
    const availableUnits = (balanceUnits6 * percent) / 100n;
    const sourceNeed =
      chain === "stellar"
        ? remaining
        : grossUpForBps(remaining + fixedFeeUnits, sourceBps);
    const take = sourceNeed < availableUnits ? sourceNeed : availableUnits;
    if (take <= 0n) continue;
    // The CCTP executor receives the net target and performs its own exact
    // gross-up. When this source can cover the complete remaining amount,
    // preserve that target instead of deriving it from a rounded fee again;
    // otherwise the executor would gross up one base unit twice and the UI
    // debit would differ from the submitted burn.
    const netUnits = chain === "stellar" ? take : take - feeUnitsForBps(take, sourceBps);
    const noteUnits = netUnits - fixedFeeUnits;
    if (noteUnits <= 0n) continue;
    const feeUnits = take - netUnits;
    plan.push({
      ...source,
      source,
      amountUsdc: Number(take) / 1_000_000,
      netAmountUsdc: Number(netUnits) / 1_000_000,
      feeUsdc: Number(feeUnits) / 1_000_000,
      amountUnits6: take,
      netAmountUnits6: netUnits,
      feeUnits6: feeUnits,
      balanceUnits6,
      utilizationCapUnits6: availableUnits,
      feeBps: sourceBps,
    });
    remaining -= noteUnits;
  }

  return remaining <= 0n ? plan : [];
}

export function buildAdaptiveDustSweepPlan<T extends DustSweepSource>(
  params: Omit<BuildDustSweepPlanParams<T>, "utilizationPercent"> & {
    utilizationPercent: number;
    adaptiveIncrease: boolean;
  },
): { plan: DustSweepPlanRow<T>[]; effectiveUtilizationPercent: number } {
  const startingPercent = clampPercent(params.utilizationPercent);
  const candidates = params.adaptiveIncrease
    ? Array.from(
        { length: Math.floor((100 - startingPercent) / 5) + 1 },
        (_, index) => startingPercent + index * 5,
      )
    : [startingPercent];

  for (const percent of candidates) {
    const plan = buildDustSweepPlan({ ...params, utilizationPercent: percent });
    if (plan.length > 0) {
      return { plan, effectiveUtilizationPercent: percent };
    }
  }

  return { plan: [], effectiveUtilizationPercent: candidates.at(-1) ?? startingPercent };
}
