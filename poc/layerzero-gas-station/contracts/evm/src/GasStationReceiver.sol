// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import { OApp, Origin } from "@layerzerolabs/oapp-evm/contracts/oapp/OApp.sol";
import { OAppOptionsType3 } from "@layerzerolabs/oapp-evm/contracts/oapp/libs/OAppOptionsType3.sol";
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";

/// @notice Exact-value destination OApp for the isolated native-value proof.
///         The message is ABI encoded as (recipient, amountWei). The Executor
///         supplies amountWei as msg.value through lzReceive; this contract
///         validates the binding and forwards the value atomically.
contract GasStationReceiver is OApp, OAppOptionsType3 {
    uint16 public constant SEND = 1;
    uint256 public received;
    mapping(bytes32 guid => bool consumed) public consumedGuid;

    error InvalidTrustedSource(uint32 srcEid, bytes32 sender);
    error DuplicateGuid(bytes32 guid);
    error InvalidForwardMessage();
    error NativeValueMismatch(uint256 expected, uint256 actual);
    error NativeForwardFailed(address recipient, uint256 amount);

    event GasStationReceived(
        bytes32 indexed guid,
        uint32 indexed srcEid,
        bytes32 indexed sender,
        bytes message,
        address executor
    );

    constructor(address _endpoint, address _delegate)
        OApp(_endpoint, _delegate)
        Ownable(_delegate)
    {}

    function _lzReceive(
        Origin calldata _origin,
        bytes32 _guid,
        bytes calldata _message,
        address _executor,
        bytes calldata
    ) internal override {
        // OAppReceiver already applies this check at the public entry point;
        // keep it explicit at the value-forwarding boundary as well.
        if (peers[_origin.srcEid] != _origin.sender) {
            revert InvalidTrustedSource(_origin.srcEid, _origin.sender);
        }
        if (consumedGuid[_guid]) revert DuplicateGuid(_guid);

        (address recipient, uint256 amount) = abi.decode(_message, (address, uint256));
        if (recipient == address(0) || amount == 0) revert InvalidForwardMessage();
        if (msg.value != amount) revert NativeValueMismatch(amount, msg.value);

        // State and the forwarding call are in the same Endpoint transaction.
        // A failed recipient call reverts this mark and the entire delivery,
        // leaving the verified message retryable without paying the recipient.
        consumedGuid[_guid] = true;
        received += 1;

        (bool forwarded, ) = payable(recipient).call{ value: msg.value }("");
        if (!forwarded) revert NativeForwardFailed(recipient, msg.value);

        emit GasStationReceived(_guid, _origin.srcEid, _origin.sender, _message, _executor);
    }
}
