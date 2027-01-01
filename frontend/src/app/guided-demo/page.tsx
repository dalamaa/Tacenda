"use client";

import {
  ArrowDown,
  ArrowDownLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ExternalLink,
  Fuel,
  Info,
  Layers3,
  LockKeyhole,
  Network,
  RotateCcw,
  Route,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { useMemo, useState } from "react";
import styles from "./guided-demo.module.css";

type MissionId = "spend" | "receive" | "gas";
type View = "overview" | MissionId;
type GasRoute = "xlm" | "usdc";

const PRIVATE_PAY_MINT =
  "https://sepolia.basescan.org/tx/0x1d16ba7a3462b351dd42a7d2d948ba14b6bef9f2b0d02847def4511d67567a98";
const PRIVATE_PAY_RECONCILIATION =
  "https://github.com/dalamaa/Tacenda/blob/main/docs/FRAGMENTED_PRIVATE_1_RECONCILIATION_2026-12-31.md";
const RECEIVE_BURN =
  "https://sepolia.basescan.org/tx/0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f";
const RECEIVE_STELLAR_ARRIVAL =
  "https://stellar.expert/explorer/testnet/tx/2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117";
const RECEIVE_SHIELD =
  "https://stellar.expert/explorer/testnet/tx/137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86";
const GAS_STELLAR_SOURCE =
  "https://stellar.expert/explorer/testnet/tx/b0c81188236624c1cc3ad965f1c1cf74afae6ccfbf1d32a9756ff713a7408cc2";
const GAS_ARBITRUM_DELIVERY =
  "https://sepolia.arbiscan.io/tx/0x19050b255dc7e2d769afc176c12a1649fc83a8b253d16cbfec695bee82996b96";
const GAS_USDC_ACCEPTANCE =
  "https://github.com/dalamaa/Tacenda/blob/main/docs/GASLESS_USDC_IMPLEMENTATION_2026-12-30.md";

const SOURCES = [
  { id: "base", name: "Base Sepolia", balance: 0.42, color: "sky" },
  { id: "arbitrum", name: "Arbitrum Sepolia", balance: 0.27, color: "mint" },
  { id: "ethereum", name: "Ethereum Sepolia", balance: 0.85, color: "amber" },
] as const;

const MISSION_META: Record<
  MissionId,
  { number: string; title: string; description: string; short: string }
> = {
  spend: {
    number: "01",
    title: "Spend fragmented balances",
    description:
      "Allocate a single payment across supported USDC balances and trace the private route into Stellar",
    short: "One payment from several networks",
  },
  receive: {
    number: "02",
    title: "Receive and protect money",
    description:
      "Create a request-bound receiving flow, verify the arrival and shield it into the protected Vault",
    short: "A protected receiving boundary",
  },
  gas: {
    number: "03",
    title: "Obtain cross-chain gas",
    description:
      "Compare XLM-funded and USDC-funded delivery when a destination wallet lacks native gas",
    short: "Stellar-powered gas delivery",
  },
};

const STEP_LABELS: Record<MissionId, string[]> = {
  spend: ["Choose sources", "Review route", "Sample result"],
  receive: ["Create request", "Payer checkout", "Verify arrival", "Shield funds"],
  gas: ["Choose funding", "Trace delivery", "Gas received"],
};

const formatUsdc = (value: number, decimals = 6) => value.toFixed(decimals);

function EvidenceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <ExternalLink aria-hidden="true" size={12} strokeWidth={1.75} />
    </a>
  );
}

function ProgressSegments({ progress, total }: { progress: number; total: number }) {
  return (
    <div className={styles.progressTrack} aria-label={`${progress} of ${total} steps complete`}>
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={`${styles.progressSegment} ${
            index < progress
              ? styles.progressSegmentDone
              : index === progress
                ? styles.progressSegmentActive
                : ""
          }`}
        />
      ))}
    </div>
  );
}

function Stepper({ mission, progress }: { mission: MissionId; progress: number }) {
  const labels = STEP_LABELS[mission];
  return (
    <div className={styles.stepper} aria-label={`${MISSION_META[mission].title} progress`}>
      {labels.map((label, index) => {
        const done = progress > index;
        const active = progress === index;
        return (
          <div
            key={label}
            className={`${styles.stepItem} ${active ? styles.stepItemActive : ""} ${done ? styles.stepItemDone : ""}`}
          >
            <span className={styles.stepIndex}>{done ? <Check size={12} /> : index + 1}</span>
            <span>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function MissionIcon({ mission }: { mission: MissionId }) {
  if (mission === "spend") return <ArrowUpRight size={17} strokeWidth={1.7} />;
  if (mission === "receive") return <ArrowDownLeft size={17} strokeWidth={1.7} />;
  return <Fuel size={17} strokeWidth={1.7} />;
}

function BeforeAfter({ mission }: { mission: MissionId }) {
  const copy = {
    spend: [
      ["Before", "USDC is split across networks", "Manual consolidation hides the payment path"],
      ["Tacenda did", "Built one reviewed allocation", "Sources, priorities and route stay visible"],
      ["Stellar made possible", "Protected settlement", "Private Pay uses Stellar Private Payments"],
      ["After", "Merchant receives the exact amount", "The guided result is simulated; evidence is real"],
    ],
    receive: [
      ["Before", "A payer needs an address", "The primary wallet relationship is too revealing"],
      ["Tacenda did", "Created a request boundary", "The receiving identity is separate from the Vault"],
      ["Stellar made possible", "Protected note settlement", "SPP shields the verified arrival"],
      ["After", "Funds sit in a protected balance", "The guided result never touches a wallet"],
    ],
    gas: [
      ["Before", "USDC is available but gas is not", "The destination transaction cannot start"],
      ["Tacenda did", "Offered two explicit funding routes", "The customer chooses XLM or bounded USDC"],
      ["Stellar made possible", "XLM-funded delivery", "Soroban and LayerZero move native gas outward"],
      ["After", "Native gas reaches the destination", "The historical route is Testnet evidence"],
    ],
  } as const;

  return (
    <div className={styles.beforeAfter}>
      {copy[mission].map(([label, title, description]) => (
        <div className={styles.beforeAfterItem} key={label}>
          <div className={styles.beforeAfterLabel}>{label}</div>
          <h4>{title}</h4>
          <p>{description}</p>
        </div>
      ))}
    </div>
  );
}

function HistoricalNote({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.historicalNote}>
      <Info aria-hidden="true" size={14} strokeWidth={1.75} />
      <span>{children}</span>
    </div>
  );
}

export default function GuidedDemoPage() {
  const [view, setView] = useState<View>("overview");
  const [progress, setProgress] = useState<Record<MissionId, number>>({
    spend: 0,
    receive: 0,
    gas: 0,
  });
  const [amount, setAmount] = useState("0.750000");
  const [selectedSources, setSelectedSources] = useState<string[]>([
    "base",
    "arbitrum",
    "ethereum",
  ]);
  const [percentages, setPercentages] = useState<Record<string, number>>({
    base: 50,
    arbitrum: 30,
    ethereum: 20,
  });
  const [priority, setPriority] = useState<string[]>(["base", "arbitrum", "ethereum"]);
  const [privateRoute, setPrivateRoute] = useState(true);
  const [gasRoute, setGasRoute] = useState<GasRoute>("xlm");

  const selectedSourceData = useMemo(
    () => SOURCES.filter((source) => selectedSources.includes(source.id)),
    [selectedSources]
  );
  const paymentAmount = Number(amount);
  const selectedPercentTotal = selectedSourceData.reduce(
    (total, source) => total + (percentages[source.id] || 0),
    0
  );
  const allocations = selectedSourceData.map((source) => ({
    ...source,
    amount: paymentAmount * ((percentages[source.id] || 0) / 100),
  }));
  const allocationFits = allocations.every((allocation) => allocation.amount <= allocation.balance + 0.0000001);
  const canReviewSpend =
    Number.isFinite(paymentAmount) &&
    paymentAmount > 0 &&
    selectedSourceData.length > 0 &&
    selectedPercentTotal === 100 &&
    allocationFits;
  const totalCompleted = Object.values(progress).filter((value, index) => value >= [2, 4, 2][index]).length;

  const setMissionProgress = (mission: MissionId, next: number) => {
    setProgress((current) => ({ ...current, [mission]: next }));
  };

  const resetMission = (mission: MissionId) => {
    setMissionProgress(mission, 0);
    if (mission === "spend") {
      setAmount("0.750000");
      setSelectedSources(["base", "arbitrum", "ethereum"]);
      setPercentages({ base: 50, arbitrum: 30, ethereum: 20 });
      setPriority(["base", "arbitrum", "ethereum"]);
      setPrivateRoute(true);
    }
    if (mission === "gas") setGasRoute("xlm");
  };

  const openMission = (mission: MissionId) => setView(mission);

  const toggleSource = (id: string) => {
    setSelectedSources((current) =>
      current.includes(id) ? current.filter((sourceId) => sourceId !== id) : [...current, id]
    );
    setPriority((current) =>
      current.includes(id) ? current.filter((sourceId) => sourceId !== id) : [...current, id]
    );
  };

  const equalizeSelected = () => {
    if (selectedSources.length === 0) return;
    const baseShare = Math.floor(100 / selectedSources.length);
    const remainder = 100 - baseShare * selectedSources.length;
    setPercentages((current) => {
      const next = { ...current };
      selectedSources.forEach((id, index) => {
        next[id] = baseShare + (index === selectedSources.length - 1 ? remainder : 0);
      });
      return next;
    });
  };

  const movePriority = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= priority.length) return;
    setPriority((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const renderSpendStep = () => {
    const spendProgress = progress.spend;
    if (spendProgress === 0) {
      return (
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>Build a sample payment</h2>
              <p className={styles.panelCopy}>Everything on this screen is fictional demo data</p>
            </div>
            <span className={styles.sampleTag}>Sample state</span>
          </div>
          <div className={styles.panelBody}>
            <div className={styles.problemLine}>
              <Network aria-hidden="true" size={16} strokeWidth={1.75} />
              <span>You have USDC on three supported networks. Pick the amount, sources and order Tacenda should use</span>
            </div>

            <div className={styles.controlGroup}>
              <div className={styles.controlLabel}>Payment amount</div>
              <div className={styles.choiceGrid}>
                {["0.500000", "0.750000", "0.900000"].map((option) => (
                  <label className={styles.amountChoice} key={option}>
                    <input
                      type="radio"
                      name="guided-payment-amount"
                      value={option}
                      checked={amount === option}
                      onChange={(event) => setAmount(event.target.value)}
                    />
                    <span>{option} USDC</span>
                  </label>
                ))}
              </div>
              <div className={styles.controlHint}>Choose a sample amount to allocate. No balance is read from your browser</div>
            </div>

            <div className={styles.controlGroup}>
              <div className={styles.controlLabel}>Funding sources and utilization</div>
              <div className={styles.sourceList}>
                {SOURCES.map((source) => (
                  <label className={styles.sourceRow} key={source.id}>
                    <input
                      type="checkbox"
                      checked={selectedSources.includes(source.id)}
                      onChange={() => toggleSource(source.id)}
                      aria-label={`Use ${source.name}`}
                    />
                    <span>
                      <span className={styles.sourceName}>{source.name}</span>
                      <span className={styles.sourceBalance}>Sample balance {formatUsdc(source.balance)} USDC</span>
                    </span>
                    <span className={styles.percentField}>
                      <input
                        aria-label={`${source.name} utilization percentage`}
                        type="number"
                        min="0"
                        max="100"
                        step="5"
                        value={percentages[source.id] ?? 0}
                        onChange={(event) =>
                          setPercentages((current) => ({
                            ...current,
                            [source.id]: Number(event.target.value),
                          }))
                        }
                      />
                      <span className={styles.fieldSuffix}>%</span>
                    </span>
                  </label>
                ))}
              </div>
              <div className={styles.inlineActions}>
                <button type="button" className={`${styles.textButton}`} onClick={equalizeSelected}>
                  Equalize selected sources
                </button>
                <span className={styles.controlHint}>{selectedPercentTotal}% allocated across selected sources</span>
              </div>
              <div className={`${styles.validationNote} ${selectedPercentTotal === 100 && allocationFits ? styles.validationGood : styles.validationBad}`}>
                {selectedPercentTotal === 100 && allocationFits ? <CheckCircle2 size={14} /> : <Info size={14} />}
                <span>
                  {selectedPercentTotal !== 100
                    ? "Selected percentages must add to 100% before review"
                    : allocationFits
                      ? "Each source stays within its fictional sample balance"
                      : "One source would be overdrawn at this allocation"}
                </span>
              </div>
            </div>

            <div className={styles.controlGroup}>
              <div className={styles.controlLabel}>Funding priority</div>
              <div className={styles.controlHint}>Reorder the selected route to show how a customer can express a preference</div>
              <div className={styles.priorityList}>
                {priority.map((id, index) => {
                  const source = SOURCES.find((candidate) => candidate.id === id);
                  if (!source) return null;
                  return (
                    <div className={styles.priorityRow} key={id}>
                      <span className={styles.priorityIndex}>{String(index + 1).padStart(2, "0")}</span>
                      <span className={styles.priorityName}>{source.name}</span>
                      <span className={styles.priorityControls}>
                        <button
                          type="button"
                          className={styles.priorityButton}
                          disabled={index === 0}
                          onClick={() => movePriority(index, -1)}
                          aria-label={`Move ${source.name} earlier`}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className={styles.priorityButton}
                          disabled={index === priority.length - 1}
                          onClick={() => movePriority(index, 1)}
                          aria-label={`Move ${source.name} later`}
                        >
                          <ArrowDown size={13} />
                        </button>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`${styles.inlineActions} ${styles.actionRow}`}>
              <button type="button" className={styles.button} disabled={!canReviewSpend} onClick={() => setMissionProgress("spend", 1)}>
                Review allocation <ChevronRight size={14} />
              </button>
              <button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => resetMission("spend")}>
                Reset mission
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (spendProgress === 1) {
      return (
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>Review the settlement route</h2>
              <p className={styles.panelCopy}>The reviewed amount and source plan stay visible before a live authorization</p>
            </div>
            <span className={styles.statusTag}>Review boundary</span>
          </div>
          <div className={styles.panelBody}>
            <div className={styles.controlGroup}>
              <div className={styles.controlLabel}>Choose the educational route</div>
              <div className={styles.routeChoices}>
                <label className={styles.routeOption}>
                  <input type="radio" name="guided-settlement-route" checked={privateRoute} onChange={() => setPrivateRoute(true)} />
                  <span className={styles.routeOptionInner}>
                    <span className={styles.routeOptionTitle}><LockKeyhole size={14} />Private Pay</span>
                    <span className={styles.routeOptionCopy}>Selected value settles through Stellar Private Payments before a merchant-facing exit</span>
                  </span>
                </label>
                <label className={styles.routeOption}>
                  <input type="radio" name="guided-settlement-route" checked={!privateRoute} onChange={() => setPrivateRoute(false)} />
                  <span className={styles.routeOptionInner}>
                    <span className={styles.routeOptionTitle}><ArrowUpRight size={14} />Standard Pay</span>
                    <span className={styles.routeOptionCopy}>Public CCTP settlement to the destination without the protected Vault route</span>
                  </span>
                </label>
              </div>
            </div>

            <div className={styles.metricRow}>
              <div className={styles.metric}><div className={styles.metricLabel}>Merchant amount</div><div className={styles.metricValue}>{formatUsdc(paymentAmount)} USDC</div></div>
              <div className={styles.metric}><div className={styles.metricLabel}>Sources</div><div className={styles.metricValue}>{selectedSourceData.length}</div></div>
              <div className={styles.metric}><div className={styles.metricLabel}>Demo fee note</div><div className={styles.metricValue}>Quote in live app</div></div>
            </div>

            <div className={styles.controlGroup}>
              <div className={styles.controlLabel}>Selected allocation</div>
              <div className={styles.allocationList}>
                {allocations.map((allocation) => (
                  <div className={styles.allocationRow} key={allocation.id}>
                    <span><span className={styles.allocationLabel}>{allocation.name}</span><span className={styles.allocationMeta}>{percentages[allocation.id]}% of the sample payment</span></span>
                    <span className={styles.allocationValue}>{formatUsdc(allocation.amount)} USDC</span>
                  </div>
                ))}
              </div>
              <div className={styles.validationNote}>
                <Info size={14} />
                <span>This is a deterministic walkthrough. The live product re-quotes network and protocol fees before any customer authorization</span>
              </div>
            </div>

            <div className={styles.routeDiagram} aria-label={privateRoute ? "Private Pay route" : "Standard Pay route"}>
              <div className={styles.routeNode}><strong>Selected USDC</strong><span>sample sources</span></div>
              <div className={styles.routeNode}><strong>Circle CCTP</strong><span>cross-chain transport</span></div>
              <div className={styles.routeNode}><strong>{privateRoute ? "Stellar SPP" : "Destination"}</strong><span>{privateRoute ? "protected settlement" : "public settlement"}</span></div>
              <div className={styles.routeNode}><strong>Merchant</strong><span>exact amount</span></div>
            </div>

            <div className={styles.inlineActions}>
              <button type="button" className={styles.button} onClick={() => setMissionProgress("spend", 2)}>
                Complete guided payment <Check size={14} />
              </button>
              <button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => setMissionProgress("spend", 0)}>
                <ChevronLeft size={14} /> Edit sources
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <div><h2 className={styles.panelTitle}>Sample payment complete</h2><p className={styles.panelCopy}>The guided result is repeatable and contains no blockchain execution</p></div>
          <span className={styles.statusTag}><CheckCircle2 size={13} />Complete</span>
        </div>
        <div className={styles.panelBody}>
          <div className={styles.outcome}>
            <div className={styles.outcomeHeader}><CheckCircle2 size={16} />Merchant payment recorded in the walkthrough</div>
            <div className={styles.outcomeBody}>Tacenda assembled <strong>{formatUsdc(paymentAmount)} USDC</strong> from the selected sample balances and traced the {privateRoute ? "Stellar-centered Private" : "public Standard"} route to the merchant</div>
          </div>
          <div className={styles.metricRow}>
            {allocations.map((allocation) => (
              <div className={styles.metric} key={allocation.id}><div className={styles.metricLabel}>{allocation.name.replace(" Sepolia", "")}</div><div className={styles.metricValue}>{formatUsdc(allocation.balance - allocation.amount)}</div><div className={styles.metricLabel}>USDC remaining</div></div>
            ))}
          </div>
          <HistoricalNote>Sample balances are isolated from the live app. The evidence links below are genuine historical Testnet outcomes, not receipts from this walkthrough</HistoricalNote>
          <div className={styles.evidenceBlock}>
            <div className={styles.evidenceBlockHead}><h3 className={styles.evidenceBlockTitle}>Historical Private Pay evidence</h3><span className={styles.miniTag}>Real Testnet evidence</span></div>
            <div className={styles.evidenceList}>
              <div className={styles.evidenceRow}><span><span className={styles.evidenceLabel}>Corrected fragmented Private Pay</span><span className={styles.evidenceMeta}>1.200000 USDC merchant mint on Base Sepolia</span><EvidenceLink href={PRIVATE_PAY_MINT}>Open destination mint</EvidenceLink></span><span className={styles.evidenceValue}>verified</span></div>
              <div className={styles.evidenceRow}><span><span className={styles.evidenceLabel}>Reconciliation record</span><span className={styles.evidenceMeta}>Full source, Circle and Stellar graph</span><EvidenceLink href={PRIVATE_PAY_RECONCILIATION}>Read evidence</EvidenceLink></span><span className={styles.evidenceValue}>linked</span></div>
            </div>
          </div>
          <BeforeAfter mission="spend" />
          <div className={`${styles.inlineActions} ${styles.actionRow}`}>
            <button type="button" className={styles.button} onClick={() => setView("overview")}>Return to mission board</button>
            <button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => resetMission("spend")}><RotateCcw size={14} />Restart mission</button>
          </div>
        </div>
      </div>
    );
  };

  const renderReceiveStep = () => {
    const receiveProgress = progress.receive;
    if (receiveProgress === 0) {
      return (
        <div className={styles.panel}>
          <div className={styles.panelHeader}><div><h2 className={styles.panelTitle}>Create a sample receiving request</h2><p className={styles.panelCopy}>A request-bound identity can receive without exposing your primary wallet relationship</p></div><span className={styles.sampleTag}>Simulated</span></div>
          <div className={styles.panelBody}>
            <div className={styles.problemLine}><WalletCards aria-hidden="true" size={16} strokeWidth={1.75} /><span>A client needs to pay you 0.0500000 USDC. In the live product, this request is created for the exact amount and supported sender route</span></div>
            <div className={styles.metricRow}>
              <div className={styles.metric}><div className={styles.metricLabel}>Requested amount</div><div className={styles.metricValue}>0.0500000</div></div>
              <div className={styles.metric}><div className={styles.metricLabel}>Sender network</div><div className={styles.metricValue}>Base</div></div>
              <div className={styles.metric}><div className={styles.metricLabel}>Receiving identity</div><div className={styles.metricValue}>Separate</div></div>
            </div>
            <div className={styles.controlGroup}>
              <div className={styles.controlLabel}>What this request contains</div>
              <div className={styles.pathList}>
                <div className={styles.pathRow}><span><span className={styles.pathLabel}>Exact amount</span><span className={styles.pathMeta}>The payer reviews the requested USDC amount</span></span><CheckCircle2 size={15} color="var(--demo-mint)" /></div>
                <div className={styles.pathRow}><span><span className={styles.pathLabel}>Supported source</span><span className={styles.pathMeta}>The payer uses Base Sepolia in this example</span></span><CheckCircle2 size={15} color="var(--demo-mint)" /></div>
                <div className={styles.pathRow}><span><span className={styles.pathLabel}>No Vault secret</span><span className={styles.pathMeta}>The request does not include passphrases or protected identity material</span></span><LockKeyhole size={15} color="var(--demo-accent)" /></div>
              </div>
            </div>
            <div className={`${styles.inlineActions} ${styles.actionRow}`}><button type="button" className={styles.button} onClick={() => setMissionProgress("receive", 1)}>Create sample request <ChevronRight size={14} /></button><button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => resetMission("receive")}>Reset mission</button></div>
          </div>
        </div>
      );
    }

    if (receiveProgress === 1) {
      return (
        <div className={styles.panel}>
          <div className={styles.panelHeader}><div><h2 className={styles.panelTitle}>See the independent payer checkout</h2><p className={styles.panelCopy}>The payer confirms the amount and source chain from their own browser</p></div><span className={styles.statusTag}>Request ready</span></div>
          <div className={styles.panelBody}>
            <div className={styles.routeDiagram}><div className={styles.routeNode}><strong>Receiver</strong><span>creates request</span></div><div className={styles.routeNode}><strong>Share link</strong><span>request-bound</span></div><div className={styles.routeNode}><strong>Payer</strong><span>Base checkout</span></div><div className={styles.routeNode}><strong>Stellar</strong><span>arrival target</span></div></div>
            <div className={styles.outcome}><div className={styles.outcomeHeader}><ArrowDownLeft size={16} />The payer sees a narrow payment request</div><div className={styles.outcomeBody}>They can review <strong>0.0500000 USDC</strong> and the supported source chain. The receiving identity is independent from your protected Vault identity</div></div>
            <HistoricalNote>This interaction is simulated. No request is written to browser storage and no payer wallet provider is discovered</HistoricalNote>
            <div className={`${styles.inlineActions} ${styles.actionRow}`}><button type="button" className={styles.button} onClick={() => setMissionProgress("receive", 2)}>Open payer checkout <ChevronRight size={14} /></button><button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => setMissionProgress("receive", 0)}><ChevronLeft size={14} />Edit request</button></div>
          </div>
        </div>
      );
    }

    if (receiveProgress === 2) {
      return (
        <div className={styles.panel}>
          <div className={styles.panelHeader}><div><h2 className={styles.panelTitle}>Verify the historical arrival</h2><p className={styles.panelCopy}>Follow the same stages as Receive #1, with real evidence separated from the guided action</p></div><span className={styles.miniTag}>Historical evidence</span></div>
          <div className={styles.panelBody}>
            <div className={styles.evidenceList}>
              <div className={styles.evidenceRow}><span><span className={styles.evidenceLabel}>1 · Base Sepolia burn</span><span className={styles.evidenceMeta}>The payer-side USDC burn was reconciled to the request</span><EvidenceLink href={RECEIVE_BURN}>Open burn transaction</EvidenceLink></span><span className={styles.evidenceValue}>0.0500000</span></div>
              <div className={styles.evidenceRow}><span><span className={styles.evidenceLabel}>2 · Stellar arrival</span><span className={styles.evidenceMeta}>Circle-delivered USDC arrived at the receiving identity</span><EvidenceLink href={RECEIVE_STELLAR_ARRIVAL}>Open Stellar arrival</EvidenceLink></span><span className={styles.evidenceValue}>arrived</span></div>
            </div>
            <HistoricalNote>The links above are the genuine Receive #1 transactions. Selecting the action below only advances this deterministic walkthrough</HistoricalNote>
            <div className={`${styles.inlineActions} ${styles.actionRow}`}><button type="button" className={styles.button} onClick={() => setMissionProgress("receive", 3)}>Show verified arrival <Check size={14} /></button><button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => setMissionProgress("receive", 1)}><ChevronLeft size={14} />Back to checkout</button></div>
          </div>
        </div>
      );
    }

    if (receiveProgress === 3) {
      return (
        <div className={styles.panel}>
          <div className={styles.panelHeader}><div><h2 className={styles.panelTitle}>Shield the verified payment</h2><p className={styles.panelCopy}>The live sequence unlocks the Vault first, then shields the existing arrival</p></div><span className={styles.statusTag}>Arrival verified</span></div>
          <div className={styles.panelBody}>
            <div className={styles.outcome}><div className={styles.outcomeHeader}><ShieldCheck size={16} />Ready for protected credit</div><div className={styles.outcomeBody}>Stellar Private Payments applies the <strong>0.0001000 USDC</strong> pool fee and shields <strong>0.0499000 USDC</strong> into the protected note balance</div></div>
            <div className={`${styles.pathList} ${styles.pathListSpaced}`}><div className={styles.pathRow}><span><span className={styles.pathLabel}>Public arrival</span><span className={styles.pathMeta}>Base burn → Stellar arrival</span></span><span className={styles.pathValue}>0.0500000 USDC</span></div><div className={styles.pathRow}><span><span className={styles.pathLabel}>Protected credit</span><span className={styles.pathMeta}>SPP shielding fee deducted</span></span><span className={styles.pathValue}>0.0499000 USDC</span></div></div>
            <HistoricalNote>The guided shield is simulated. It does not open the Vault, create a note or submit a Soroban transaction</HistoricalNote>
            <div className={`${styles.inlineActions} ${styles.actionRow}`}><button type="button" className={`${styles.button} ${styles.buttonMint}`} onClick={() => setMissionProgress("receive", 4)}>Shield into sample Vault <ShieldCheck size={14} /></button><button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => setMissionProgress("receive", 2)}><ChevronLeft size={14} />Back to verification</button></div>
          </div>
        </div>
      );
    }

    return (
      <div className={styles.panel}>
        <div className={styles.panelHeader}><div><h2 className={styles.panelTitle}>Protected balance shown</h2><p className={styles.panelCopy}>The guided outcome mirrors the completed Receive #1 amounts</p></div><span className={styles.statusTag}><CheckCircle2 size={13} />Complete</span></div>
        <div className={styles.panelBody}>
          <div className={styles.metricRow}><div className={styles.metric}><div className={styles.metricLabel}>Received</div><div className={styles.metricValue}>0.0500000</div><div className={styles.metricLabel}>USDC public arrival</div></div><div className={styles.metric}><div className={styles.metricLabel}>SPP fee</div><div className={styles.metricValue}>0.0001000</div><div className={styles.metricLabel}>USDC</div></div><div className={styles.metric}><div className={styles.metricLabel}>Protected credit</div><div className={styles.metricValue}>0.0499000</div><div className={styles.metricLabel}>USDC in sample Vault</div></div></div>
          <div className={styles.outcome}><div className={styles.outcomeHeader}><CheckCircle2 size={16} />The funds are represented as protected Vault balance</div><div className={styles.outcomeBody}>Circle brought the USDC into Stellar, and Stellar Private Payments provided the protected settlement infrastructure. The live journey kept the receiving identity separate from the primary note owner</div></div>
          <HistoricalNote>The protected balance above is simulated for this walkthrough. It does not open the Vault, create a note or submit a Soroban transaction</HistoricalNote>
          <div className={styles.evidenceBlock}><div className={styles.evidenceBlockHead}><h3 className={styles.evidenceBlockTitle}>Receive #1 evidence</h3><span className={styles.miniTag}>Real Testnet evidence</span></div><div className={styles.evidenceList}><div className={styles.evidenceRow}><span><span className={styles.evidenceLabel}>Base burn</span><EvidenceLink href={RECEIVE_BURN}>Open transaction</EvidenceLink></span><span className={styles.evidenceValue}>source</span></div><div className={styles.evidenceRow}><span><span className={styles.evidenceLabel}>Stellar arrival</span><EvidenceLink href={RECEIVE_STELLAR_ARRIVAL}>Open transaction</EvidenceLink></span><span className={styles.evidenceValue}>arrival</span></div><div className={styles.evidenceRow}><span><span className={styles.evidenceLabel}>Vault shielding</span><EvidenceLink href={RECEIVE_SHIELD}>Open transaction</EvidenceLink></span><span className={styles.evidenceValue}>shielded</span></div></div></div>
          <BeforeAfter mission="receive" />
          <div className={`${styles.inlineActions} ${styles.actionRow}`}><button type="button" className={styles.button} onClick={() => setView("overview")}>Return to mission board</button><button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => resetMission("receive")}><RotateCcw size={14} />Restart mission</button></div>
        </div>
      </div>
    );
  };

  const renderGasStep = () => {
    const gasProgress = progress.gas;
    if (gasProgress === 0) {
      return (
        <div className={styles.panel}>
          <div className={styles.panelHeader}><div><h2 className={styles.panelTitle}>Choose how to fund the refill</h2><p className={styles.panelCopy}>The destination wallet has USDC but not enough native gas to transact</p></div><span className={styles.sampleTag}>Simulated</span></div>
          <div className={styles.panelBody}>
            <div className={styles.problemLine}><Fuel aria-hidden="true" size={16} strokeWidth={1.75} /><span>Native gas is the small network token used to submit a transaction. Tacenda demonstrates two explicit ways to fund delivery to a supported external network</span></div>
            <div className={styles.routeChoices}>
              <label className={styles.routeOption}><input type="radio" name="guided-gas-route" checked={gasRoute === "xlm"} onChange={() => setGasRoute("xlm")} /><span className={styles.routeOptionInner}><span className={styles.routeOptionTitle}><CircleDollarSign size={14} />Route A · Customer XLM</span><span className={styles.routeOptionCopy}>The customer authorizes XLM from a Stellar wallet. Stellar funds the delivery operation</span></span></label>
              <label className={styles.routeOption}><input type="radio" name="guided-gas-route" checked={gasRoute === "usdc"} onChange={() => setGasRoute("usdc")} /><span className={styles.routeOptionInner}><span className={styles.routeOptionTitle}><WalletCards size={14} />Route B · Customer USDC</span><span className={styles.routeOptionCopy}>The customer authorizes a bounded USDC collection while Tacenda supplies XLM from its treasury</span></span></label>
            </div>
            <HistoricalNote>The USDC-funded route is custodial, non-atomic and Testnet-only in the accepted evidence. Neither route claims automated conversion or commercial pricing</HistoricalNote>
            <div className={`${styles.inlineActions} ${styles.actionRow}`}><button type="button" className={styles.button} onClick={() => setMissionProgress("gas", 1)}>Trace this route <ChevronRight size={14} /></button><button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => resetMission("gas")}>Reset mission</button></div>
          </div>
        </div>
      );
    }

    if (gasProgress === 1) {
      return (
        <div className={styles.panel}>
          <div className={styles.panelHeader}><div><h2 className={styles.panelTitle}>Trace Stellar's role</h2><p className={styles.panelCopy}>Both customer choices converge on XLM-funded Soroban execution</p></div><span className={styles.statusTag}>Route mapped</span></div>
          <div className={styles.panelBody}>
            <div className={styles.routeDiagram}><div className={styles.routeNode}><strong>{gasRoute === "xlm" ? "Customer XLM" : "Customer USDC"}</strong><span>explicit authorization</span></div><div className={styles.routeNode}><strong>{gasRoute === "xlm" ? "Stellar wallet" : "Tacenda treasury"}</strong><span>XLM source</span></div><div className={styles.routeNode}><strong>Soroban</strong><span>send_gas_drop</span></div><div className={styles.routeNode}><strong>LayerZero</strong><span>native gas delivery</span></div></div>
            <div className={styles.pathList}><div className={styles.pathRow}><span><span className={styles.pathLabel}>Destination</span><span className={styles.pathMeta}>Arbitrum Sepolia in this guided example</span></span><span className={styles.pathValue}>0.000005 ETH</span></div><div className={styles.pathRow}><span><span className={styles.pathLabel}>Customer boundary</span><span className={styles.pathMeta}>{gasRoute === "xlm" ? "Customer signs XLM from a separate Stellar wallet" : "Customer authorizes a bounded USDC charge"}</span></span><Route size={15} color="var(--demo-accent)" /></div></div>
            <HistoricalNote>Stellar is the economic and execution core for the delivery. LayerZero is the transport used by the existing Gas Station route</HistoricalNote>
            <div className={`${styles.inlineActions} ${styles.actionRow}`}><button type="button" className={styles.button} onClick={() => setMissionProgress("gas", 2)}>Deliver sample gas <Fuel size={14} /></button><button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => setMissionProgress("gas", 0)}><ChevronLeft size={14} />Change funding route</button></div>
          </div>
        </div>
      );
    }

    return (
      <div className={styles.panel}>
        <div className={styles.panelHeader}><div><h2 className={styles.panelTitle}>Native gas received</h2><p className={styles.panelCopy}>The walkthrough ends at the destination balance, where the customer can continue</p></div><span className={styles.statusTag}><CheckCircle2 size={13} />Complete</span></div>
        <div className={styles.panelBody}>
          <div className={styles.outcome}><div className={styles.outcomeHeader}><CheckCircle2 size={16} />Destination gas delivered in the walkthrough</div><div className={styles.outcomeBody}>The sample destination receives <strong>0.000005 ETH</strong> on Arbitrum Sepolia. The customer can now submit a network transaction using the native gas token</div></div>
          <div className={styles.metricRow}><div className={styles.metric}><div className={styles.metricLabel}>Verified demonstrations</div><div className={styles.metricValue}>3</div></div><div className={styles.metric}><div className={styles.metricLabel}>Measured XLM total</div><div className={styles.metricValue}>2.8549188</div><div className={styles.metricLabel}>XLM across three runs</div></div><div className={styles.metric}><div className={styles.metricLabel}>Selected funding</div><div className={styles.metricValue}>{gasRoute === "xlm" ? "XLM" : "USDC"}</div></div></div>
          <HistoricalNote>The delivery result is simulated. The links below point to genuine Testnet evidence, including the measured XLM expenditure</HistoricalNote>
          <div className={styles.evidenceBlock}><div className={styles.evidenceBlockHead}><h3 className={styles.evidenceBlockTitle}>Gas Station evidence</h3><span className={styles.miniTag}>Real Testnet evidence</span></div><div className={styles.evidenceList}><div className={styles.evidenceRow}><span><span className={styles.evidenceLabel}>Stellar source operation</span><span className={styles.evidenceMeta}>XLM-funded Soroban execution</span><EvidenceLink href={GAS_STELLAR_SOURCE}>Open Stellar source</EvidenceLink></span><span className={styles.evidenceValue}>0.9942448 XLM</span></div><div className={styles.evidenceRow}><span><span className={styles.evidenceLabel}>Arbitrum delivery</span><span className={styles.evidenceMeta}>Native gas received on the destination chain</span><EvidenceLink href={GAS_ARBITRUM_DELIVERY}>Open delivery</EvidenceLink></span><span className={styles.evidenceValue}>0.000005 ETH</span></div><div className={styles.evidenceRow}><span><span className={styles.evidenceLabel}>USDC-funded acceptance</span><span className={styles.evidenceMeta}>Bounded USDC collection and treasury-funded delivery</span><EvidenceLink href={GAS_USDC_ACCEPTANCE}>Read acceptance</EvidenceLink></span><span className={styles.evidenceValue}>linked</span></div></div></div>
          <BeforeAfter mission="gas" />
          <div className={`${styles.inlineActions} ${styles.actionRow}`}><button type="button" className={styles.button} onClick={() => setView("overview")}>Return to mission board</button><button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => resetMission("gas")}><RotateCcw size={14} />Restart mission</button></div>
        </div>
      </div>
    );
  };

  const renderWorkspace = (mission: MissionId) => {
    const meta = MISSION_META[mission];
    return (
      <section className={styles.workspace} aria-labelledby={`${mission}-heading`}>
        <a className={styles.navBack} href="#mission-board" onClick={(event) => { event.preventDefault(); setView("overview"); }}><ChevronLeft size={14} />Mission board</a>
        <div className={styles.workspaceHeader}>
          <div>
            <div className={styles.workspaceTitle}><span className={styles.missionIcon}><MissionIcon mission={mission} /></span><h1 id={`${mission}-heading`}>{meta.title}</h1></div>
            <p className={styles.workspaceLead}>{meta.description}</p>
          </div>
          <div className={styles.workspaceActions}><button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => resetMission(mission)}><RotateCcw size={14} />Restart</button></div>
        </div>
        <Stepper mission={mission} progress={progress[mission]} />
        <div className={styles.workGrid}>{mission === "spend" ? renderSpendStep() : mission === "receive" ? renderReceiveStep() : renderGasStep()}<aside className={styles.panel}><div className={styles.panelHeader}><div><h2 className={styles.panelTitle}>What this mission teaches</h2><p className={styles.panelCopy}>A product idea in four checkpoints</p></div><BookOpen size={16} color="var(--demo-accent)" /></div><div className={styles.panelBody}><BeforeAfter mission={mission} /><div className={styles.evidenceBlock}><div className={styles.evidenceBlockHead}><h3 className={styles.evidenceBlockTitle}>Scope boundary</h3><span className={styles.miniTag}>Read first</span></div><p className={styles.controlHint}>{mission === "spend" ? "The Standard route remains public. Stellar is essential to the Private route, where confidential settlement protects the note-owner and payout boundary" : mission === "receive" ? "The request and shielding actions in this demo are simulated. The linked Receive #1 transactions are genuine and independently inspectable" : "Gas Station evidence is bounded Testnet proof. It does not claim automated conversion, sustainable pricing or commercial adoption"}</p></div></div></aside></div>
      </section>
    );
  };

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <div className={`${styles.shell} ${styles.topbarInner}`}>
          <a className={styles.brand} href="/">
            <span className={styles.brandMark}><ShieldCheck size={16} strokeWidth={1.75} /></span>
            <span className={styles.brandCopy}><span className={styles.brandName}>Tacenda</span><span className={styles.brandSub}>Guided product demo</span></span>
          </a>
          <div className={styles.topbarActions}><span className={styles.sampleTag}>No wallet required</span><span className={styles.safeTag}><ShieldCheck size={13} /><span>Isolated walkthrough</span></span></div>
        </div>
      </header>

      <main className={styles.shell}>
        {view === "overview" ? (
          <>
            <section className={styles.intro} aria-labelledby="guided-demo-heading">
              <div>
                <div className={styles.eyebrow}><span className={styles.eyebrowDot} />A deterministic product tour</div>
                <h1 id="guided-demo-heading">See how Stellar helps money move with more privacy and reach</h1>
                <p className={styles.introLead}>Follow three customer problems from the first constraint to the final result. Every action is simulated, every result is repeatable and every linked transaction is genuine Testnet evidence</p>
                <div className={styles.introNote}><ShieldCheck size={15} /><span>This route has no access to wallets, balances, Vault credentials, activity records, payment records or financial APIs</span></div>
              </div>
              <div className={styles.overviewSummary} aria-label="Guided demo progress">
                <div className={styles.overviewSummaryHead}><div><p className={styles.summaryLabel}>Mission board</p><p className={styles.summaryValue}>{totalCompleted} / 3 complete</p></div><p className={styles.summaryCopy}>Start anywhere<br />Restart anytime</p></div>
                <div className={styles.summarySteps}>
                  {(Object.keys(MISSION_META) as MissionId[]).map((mission) => {
                    const done = progress[mission] >= [2, 4, 2][["spend", "receive", "gas"].indexOf(mission)];
                    return <div key={mission} className={`${styles.summaryStep} ${done ? styles.summaryStepDone : ""}`}><span className={styles.summaryStepIndex}>{done ? <Check size={13} /> : MISSION_META[mission].number}</span><span><span className={styles.summaryStepName}>{MISSION_META[mission].title}</span><span className={styles.summaryStepDesc}>{MISSION_META[mission].short}</span></span><span className={styles.summaryStepStatus}>{done ? "Complete" : "Ready"}</span></div>;
                  })}
                </div>
              </div>
            </section>

            <section id="mission-board" aria-labelledby="mission-board-heading">
              <div className={styles.boardHeader}><div><h2 className={styles.sectionTitle} id="mission-board-heading">Choose a mission</h2><p className={styles.sectionCopy}>Each mission takes about two minutes and ends with a clear customer outcome</p></div><span className={styles.sampleTag}>Sample state only</span></div>
              <div className={styles.missionGrid}>
                {(Object.keys(MISSION_META) as MissionId[]).map((mission) => {
                  const done = progress[mission] >= [2, 4, 2][["spend", "receive", "gas"].indexOf(mission)];
                  const total = STEP_LABELS[mission].length;
                  return <button type="button" className={styles.missionCard} key={mission} onClick={() => openMission(mission)}><div><div className={styles.missionCardTop}><span className={styles.missionNumber}>Mission {MISSION_META[mission].number}</span><span className={styles.missionIcon}><MissionIcon mission={mission} /></span></div><h3>{MISSION_META[mission].title}</h3><p>{MISSION_META[mission].description}</p></div><div className={styles.missionCardFooter}><span className={styles.missionProgress}><ProgressSegments progress={Math.min(progress[mission], total)} total={total} /><span className={styles.progressText}>{done ? "Completed" : `${progress[mission]} of ${total} steps complete`}</span></span><ChevronRight className={styles.cardArrow} size={16} /></div></button>;
                })}
              </div>
            </section>
          </>
        ) : renderWorkspace(view)}
      </main>
    </div>
  );
}
