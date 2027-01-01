import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { Account, Address, Contract, TransactionBuilder, nativeToScVal, xdr } from "@stellar/stellar-sdk";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [gasStationSource, validation, panel, page, spend, wallet, assets] = await Promise.all([
  read("../src/lib/gasStation.ts"),
  read("../src/lib/gasStationValidation.mjs"),
  read("../src/components/GasStationPanel.tsx"),
  read("../src/app/page.tsx"),
  read("../src/components/SpendPrivatelyTab.tsx"),
  read("../src/lib/walletPersistence.ts"),
  read("../src/components/ConnectedWalletAssets.tsx"),
]);
const gasStation = `${gasStationSource}\n${validation}`;

test("pins the browser Gas Station to the verified Testnet route and revised value path", () => {
  assert.match(gasStation, /sourceLabel: "Stellar Testnet"/);
  assert.match(gasStation, /destinationLabel: "Arbitrum Sepolia"/);
  assert.match(gasStation, /sourceEid: 40600/);
  assert.match(gasStation, /destinationEid: 40231/);
  assert.match(gasStation, /sourceOApp: "CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW"/);
  assert.match(gasStation, /destinationReceiver: "0xac83db8225735b98fbaaefe8a4d69c66cab55bbe"/);
  assert.match(gasStation, /quote_gas_drop/);
  assert.match(gasStation, /send_gas_drop/);
  // The current SDK 14 boundary constructs the source account as an explicit
  // ScAddress from validated G-address bytes. Keep the assertion semantic:
  // the reviewed customer source must be bound as an account argument, not
  // merely mentioned in a display-only path.
  assert.match(gasStation, /scvAddress\(xdr\.ScAddress\.scAddressTypeAccount/);
  assert.match(gasStation, /decodeStellarGAddress\(sourceAccount\)/);
  assert.doesNotMatch(gasStation, /nativeDrop|lzNativeDrop/);
  assert.match(gasStation, /Mainnet gas-station execution is forbidden/);
});

test("keeps BNB on its own verified EID, receiver, asset and customer-facing path", () => {
  assert.match(gasStation, /id: "bnb-testnet"/);
  assert.match(gasStation, /destinationLabel: "BNB Chain Testnet"/);
  assert.match(gasStation, /nativeAsset: "tBNB"/);
  assert.match(gasStation, /destinationEid: 40102/);
  assert.match(gasStation, /destinationReceiver: "0x370915a84465069bdC3F9E506dFE3BA95353f407"/);
  assert.match(gasStation, /destinationRpcUrl: "https:\/\/bsc-testnet-rpc\.publicnode\.com"/);
  assert.match(gasStation, /"bnb-testnet": Object\.freeze/);
  assert.match(gasStation, /emergency: 5_000_000_000_000n,\s*smallReserve: 10_000_000_000_000n/);
  assert.match(panel, /getGasStationPresets\(selectedRouteId as GasStationExecutionRouteId\)/);
  assert.match(panel, /Customer-funded XLM → native \{selectedRoute\.nativeAsset\}/);
  assert.doesNotMatch(panel, /stablecoin.*BNB|BNB.*stablecoin/i);
});

test("requires a customer-controlled Freighter signer and binds authorization to the reviewed envelope", () => {
  assert.match(gasStation, /getAddress\(\)/);
  assert.match(gasStation, /validateReviewedGasStationEnvelope/);
  assert.match(gasStation, /signWithFreighter\(quote\.preparedTransactionXdr\)/);
  assert.match(gasStation, /sendTransaction\(signedTransaction/);
  assert.match(gasStation, /transaction\.sequence/);
  assert.match(gasStation, /transaction\.timeBounds/);
  assert.match(gasStation, /send_gas_drop/);
  assert.match(gasStation, /maximumAuthorizedStroops/);
  assert.doesNotMatch(gasStation, /const fresh = await quoteGasStation/);
  assert.match(gasStation, /No refill was submitted/);
  assert.match(wallet, /export async function signWithFreighter/);
  assert.match(wallet, /signTransaction\(xdr, \{\s*networkPassphrase: TESTNET_NETWORK_PASSPHRASE/);
  assert.doesNotMatch(gasStation, /privateKey|secretKey|signWithKey|auto-sign/i);
});

test("compares the reviewed contract address as ScAddress, not as an address ScVal", () => {
  const source = "GBYKY6SZVDJGNTJ7P6UVY3JI3AE3S7QMH6L5PK36RDQ3RLXFY2HBLJWM";
  const oapp = "CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW";
  const operation = new Contract(oapp).call(
    "send_gas_drop",
    new Address(source).toScVal(),
    nativeToScVal(40231, { type: "u32" }),
    nativeToScVal(new Uint8Array([1]), { type: "bytes" }),
    nativeToScVal(new Uint8Array([2]), { type: "bytes" }),
    xdr.ScVal.scvMap([]),
  );
  const transaction = new TransactionBuilder(new Account(source, "1"), {
    fee: "100",
    networkPassphrase: "Test SDF Network ; September 2015",
  }).addOperation(operation).setTimeout(180).build();
  const invoke = transaction.toEnvelope().v1().tx().operations()[0].body().value().hostFunction().invokeContract();
  assert.equal(invoke.contractAddress().toXDR("base64"), new Address(oapp).toScAddress().toXDR("base64"));
  assert.notEqual(invoke.contractAddress().toXDR("base64"), new Address(oapp).toScVal().toXDR("base64"));
  assert.match(gasStation, /sameScAddress\(invoke\.contractAddress\(\), new Address\(route\.sourceOApp\)\.toScAddress\(\)\)/);
  assert.doesNotMatch(gasStation, /invoke\.contractAddress\(\)\.toXDR\("base64"\) !== new Address\(route\.sourceOApp\)\.toScVal\(\)/);
});

test("keeps contract arguments exact while allowing only an explicit maximum for fee variation", () => {
  assert.match(gasStation, /quote\.payloadHex !== message\.payloadHex/);
  assert.match(gasStation, /quote\.optionsHex !== message\.optionsHex/);
  assert.match(gasStation, /args\.some\(\(arg, index\) => !sameScVal\(arg, expectedArgs\[index\]\)\)/);
  assert.match(gasStation, /validateGasStationFeeBinding/);
  assert.match(gasStation, /maximumAuthorizedStroops < expectedTotalStroops/);
  assert.match(gasStation, /actual\.totalStroops > maximumAuthorizedStroops/);
  assert.match(gasStation, /actualTransactionFeeStroops !== actualResourceFeeStroops \+ inclusionFeeStroops/);
  assert.match(gasStation, /maximumAuthorizedStroops: expenditure\.totalStroops\.toString\(\)/);
});

test("rejects security-field drift and expenditure above the displayed maximum", () => {
  assert.match(gasStation, /transaction\.source !== quote\.sourceAccount/);
  assert.match(gasStation, /invoke\.functionName\(\)\.toString\(\) !== "send_gas_drop"/);
  assert.match(gasStation, /The reviewed Gas Station message changed/);
  assert.match(gasStation, /The reviewed Gas Station contract call changed/);
  assert.match(gasStation, /The reviewed Gas Station expenditure exceeds the displayed maximum/);
  assert.match(gasStation, /The reviewed Soroban transaction fee changed/);
});

test("encodes the deployed MessagingFee fields with the Soroban contract types", () => {
  assert.match(gasStation, /native_fee[\s\S]*?nativeToScVal\(nativeFee, \{ type: "i128" \}\)/);
  assert.match(gasStation, /zro_fee[\s\S]*?nativeToScVal\(zroFee, \{ type: "i128" \}\)/);
  assert.match(gasStation, /formatSorobanDiagnostics/);
});

test("quotes exact and maximum XLM expenditure with reserve and Soroban state checks", () => {
  assert.match(gasStation, /readHorizonReserve/);
  assert.match(gasStation, /\/ledgers\?order=desc&limit=1/);
  assert.match(gasStation, /_embedded\?\.records\?\./);
  assert.match(gasStation, /base_reserve_in_stroops/);
  assert.doesNotMatch(gasStation, /fetch\(`\$\{GAS_STATION_ROUTE\.horizonUrl\}\/`, \{ cache: "no-store" \}\)/);
  assert.match(gasStation, /availableAboveReserveStroops/);
  assert.match(gasStation, /inspectSorobanState/);
  assert.match(gasStation, /stateChanges/);
  assert.match(gasStation, /liveUntilLedgerSeq/);
  assert.match(gasStation, /maximumAuthorizedStroops: expenditure\.totalStroops\.toString\(\)/);
  assert.match(gasStation, /status: reserve\.available >= expenditure\.totalStroops \? "ready" : "insufficient"/);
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
  assert.match(assets, /group\.id === "arbitrum"/);
  assert.match(assets, /onRefuel/);
  assert.match(page, /<GasStationPanel/);
  assert.match(page, /setActiveTab\("pay"\)/);
  assert.match(page, /VERIFIED_SPP_PRIMARY_ADDRESS/);
  assert.match(panel, /protectedStellarAddress && sourceAddress === protectedStellarAddress/);
  assert.match(panel, /Connect public Stellar signer/);
});

test("clears only stale pre-refill gas eligibility before returning to Pay", () => {
  assert.match(spend, /gasStationReturnRequest\?: number/);
  assert.match(spend, /setGasEligibility\(\{\}\)/);
  assert.match(spend, /next Review payment action must perform a fresh read-only gas check/i);
  assert.match(spend, /preserve the payment draft and wallet bindings/i);
  assert.match(page, /setGasStationReturnRequest\(\(current\) => current \+ 1\)/);
  assert.match(page, /gasStationReturnRequest=\{gasStationReturnRequest\}/);
});
