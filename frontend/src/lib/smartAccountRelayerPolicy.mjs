/**
 * Pure request-boundary checks shared by the smart-account relayer and its
 * regression tests. Soroban still verifies the authorization signature,
 * nonce, and expiration during simulation/submission; this module prevents an
 * unbound or source-account authorization from reaching that sponsor path.
 */

function xdrString(value) {
  if (!value) return null;
  if (typeof value.toXDR === "function") return value.toXDR("base64");
  if (typeof value.toXdr === "function") return value.toXdr("base64");
  return null;
}

export function isAddressAuthorization(entry) {
  const type = entry?.credentials?.type;
  return type === "sorobanCredentialsAddress" || type === "sorobanCredentialsAddressV2";
}

export function authorizationBindsToHostFunction(entry, func) {
  if (!isAddressAuthorization(entry)) return false;
  const rootFunction = entry?.rootInvocation?.function;
  if (!rootFunction) return false;

  if (func?.type === "hostFunctionTypeInvokeContract") {
    return rootFunction.type === "sorobanAuthorizedFunctionTypeContractFn" &&
      xdrString(rootFunction.contractFn) === xdrString(func.invokeContract);
  }

  if (func?.type === "hostFunctionTypeCreateContractV2") {
    return rootFunction.type === "sorobanAuthorizedFunctionTypeCreateContractV2HostFn" &&
      xdrString(rootFunction.createContractV2HostFn) === xdrString(func.createContractV2);
  }

  return false;
}

export function hasBoundAuthorization(func, auth) {
  return Array.isArray(auth) && auth.length > 0 &&
    auth.every((entry) => authorizationBindsToHostFunction(entry, func));
}

export function isPublicCctpForwardInvocation(call, forwarderAddress, normalizedAddress) {
  if (!call || call.functionName?.toString() !== "mint_and_forward") return false;
  if (call.args?.length !== 2) return false;
  if (typeof forwarderAddress === "string") {
    const address = normalizedAddress ?? call.contractAddress?.toString?.() ?? "";
    if (address !== forwarderAddress) return false;
  }
  return call.args.every((arg) => {
    if (arg?.type !== "scvBytes" || !arg.bytes || typeof arg.bytes.toBytes !== "function") return false;
    const length = arg.bytes.toBytes().length;
    return length > 0 && length <= 64 * 1024;
  });
}
