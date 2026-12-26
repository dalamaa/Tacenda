export type DustSweepPriority = "smallest" | "largest";

export interface DustSweepSource {
  id: string;
  chainId: string | number;
  balanceUsdc: number;
}

export interface DustSweepPlanRow<T extends DustSweepSource = DustSweepSource>
  extends DustSweepSource {
  source: T;
  amountUsdc: number;
  netAmountUsdc: number;
  feeUsdc: number;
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
  return BigInt(Math.max(0, Math.floor(value * 1_000_000)));
}

export interface BuildDustSweepPlanParams<T extends DustSweepSource> {
  sources: T[];
  requiredUnits: bigint | null;
  sourceFeesBps: Record<string, number>;
  priority: DustSweepPriority;
  utilizationPercent: number;
}

export function buildDustSweepPlan<T extends DustSweepSource>({
  sources,
  requiredUnits,
  sourceFeesBps,
  priority,
  utilizationPercent,
}: BuildDustSweepPlanParams<T>): DustSweepPlanRow<T>[] {
  if (requiredUnits === null || requiredUnits <= 0n) return [];
  const percent = BigInt(clampPercent(utilizationPercent));
  const sorted = [...sources].sort((left, right) =>
    priority === "smallest"
      ? left.balanceUsdc - right.balanceUsdc
      : right.balanceUsdc - left.balanceUsdc,
  );
  let remaining = requiredUnits;
  const plan: DustSweepPlanRow<T>[] = [];

  for (const source of sorted) {
    if (remaining <= 0n) break;
    const chain = String(source.chainId);
    const sourceBps = chain === "stellar" ? 0 : sourceFeesBps[chain];
    if (sourceBps === undefined) continue;

    const availableUnits = (usdcUnits(source.balanceUsdc) * percent) / 100n;
    const sourceNeed =
      chain === "stellar"
        ? remaining
        : (remaining * 10_000n + BigInt(10_000 - sourceBps) - 1n) /
          BigInt(10_000 - sourceBps);
    const take = sourceNeed < availableUnits ? sourceNeed : availableUnits;
    if (take <= 0n) continue;
    const netUnits =
      chain === "stellar"
        ? take
        : take - (take * BigInt(sourceBps)) / 10_000n;
    const feeUnits = take - netUnits;
    plan.push({
      ...source,
      source,
      amountUsdc: Number(take) / 1_000_000,
      netAmountUsdc: Number(netUnits) / 1_000_000,
      feeUsdc: Number(feeUnits) / 1_000_000,
    });
    remaining -= netUnits;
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
