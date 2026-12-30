import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [gasStation, panel, page, spend, wallet] = await Promise.all([
  read("../src/lib/gasStation.ts"),
  read("../src/components/GasStationPanel.tsx"),
  read("../src/app/page.tsx"),
  read("../src/components/SpendPrivatelyTab.tsx"),
  read("../src/lib/walletPersistence.ts"),
]);

test("pins the browser Gas Station to the verified Testnet route and revised value path", () => {
  assert.match(gasStation, /sourceLabel: "Stellar Testnet"/);
  assert.match(gasStation, /destinationLabel: "Arbitrum Sepolia"/);
  assert.match(gasStation, /sourceEid: 40600/);
  assert.match(gasStation, /destinationEid: 40231/);
  assert.match(gasStation, /sourceOApp: "CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW"/);
  assert.match(gasStation, /destinationReceiver: "0xac83db8225735b98fbaaefe8a4d69c66cab55bbe"/);
  assert.match(gasStation, /quote_gas_drop/);
  assert.match(gasStation, /send_gas_drop/);
  assert.match(gasStation, /new Address\(sourceAccount\)/);
  assert.doesNotMatch(gasStation, /nativeDrop|lzNativeDrop/);
  assert.match(gasStation, /Mainnet gas-station execution is forbidden/);
});

test("requires a customer-controlled Freighter signer and binds authorization to a fresh quote", () => {
  assert.match(gasStation, /getAddress\(\)/);
  assert.match(gasStation, /signWithFreighter\(fresh\.preparedTransactionXdr\)/);
  assert.match(gasStation, /sendTransaction\(TransactionBuilder\.fromXDR/);
  assert.match(gasStation, /const fresh = await quoteGasStation/);
  assert.match(gasStation, /fresh\.fingerprint !== quote\.fingerprint/);
  assert.match(gasStation, /No refill was submitted/);
  assert.match(wallet, /export async function signWithFreighter/);
  assert.match(wallet, /signTransaction\(xdr, \{\s*networkPassphrase: TESTNET_NETWORK_PASSPHRASE/);
  assert.doesNotMatch(gasStation, /privateKey|secretKey|signWithKey|auto-sign/i);
});

test("quotes exact and maximum XLM expenditure with reserve and Soroban state checks", () => {
  assert.match(gasStation, /readHorizonReserve/);
  assert.match(gasStation, /availableAboveReserveStroops/);
  assert.match(gasStation, /inspectSorobanState/);
  assert.match(gasStation, /stateChanges/);
  assert.match(gasStation, /liveUntilLedgerSeq/);
  assert.match(gasStation, /maximumAuthorizedStroops: expectedTotal\.toString\(\)/);
  assert.match(gasStation, /status: reserve\.available >= expectedTotal \? "ready" : "insufficient"/);
  assert.match(panel, /Expected XLM expenditure/);
  assert.match(panel, /Maximum authorized XLM/);
  assert.match(panel, /Emergency/);
  assert.match(panel, /Small reserve/);
  assert.match(panel, /Custom/);
});

test("verifies source GUID, destination event, exact recipient amount, balance delta, and GUID consumption", () => {
  assert.match(gasStation, /gs_sent/);
  assert.match(gasStation, /GasStationReceived\(bytes32,uint32,bytes32,bytes,address\)/);
  assert.match(gasStation, /consumedGuid\(bytes32\)/);
  assert.match(gasStation, /eth_getLogs/);
  assert.match(gasStation, /decoded\.recipient !== receipt\.recipient\.toLowerCase\(\)/);
  assert.match(gasStation, /decoded\.amountWei !== BigInt\(receipt\.amountWei\)/);
  assert.match(gasStation, /!consumed/);
  assert.match(gasStation, /delta === BigInt\(receipt\.amountWei\)/);
  assert.match(gasStation, /Automatic resend is disabled/);
  assert.match(gasStation, /do not resend/);
});

test("keeps refill state recoverable and exact-once across refresh", () => {
  assert.match(gasStation, /GAS_STATION_STORAGE_KEY/);
  assert.match(gasStation, /localStorage\.getItem/);
  assert.match(gasStation, /localStorage\.setItem/);
  assert.match(gasStation, /current\.history\.some\(\(item\) => item\.id === receipt\.id\)/);
  assert.match(gasStation, /active: completed \? null : receipt/);
  assert.match(panel, /loadGasStationState/);
  assert.match(panel, /persistGasStationReceipt/);
  assert.match(panel, /Refresh delivery/);
  assert.match(panel, /Return to Pay/);
});

test("integrates the Gas Station with Arbitrum gas shortfall and the portfolio without bypassing Pay", () => {
  assert.match(spend, /onOpenGasStation\?: \(requiredGasWei\?: string\)/);
  assert.match(spend, /chain\.chain === "arbitrum" && chain\.readiness === "insufficient"/);
  assert.match(spend, /onOpenGasStation\(arbitrumShortfall\.bufferedCostWei\?\.toString\(\)\)/);
  assert.match(page, /onOpenGasStation=\{\(requiredWei\) =>/);
  assert.match(page, /status\.chainId === "arbitrum"/);
  assert.match(page, /<GasStationPanel/);
  assert.match(page, /setActiveTab\("spend"\)/);
  assert.match(page, /VERIFIED_SPP_PRIMARY_ADDRESS/);
  assert.match(panel, /protectedStellarAddress && sourceAddress === protectedStellarAddress/);
  assert.match(panel, /Connect public Stellar signer/);
});
