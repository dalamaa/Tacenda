// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import { GasStationReceiver } from "../src/GasStationReceiver.sol";
import { Origin } from "@layerzerolabs/lz-evm-protocol-v2/contracts/interfaces/ILayerZeroEndpointV2.sol";

interface Vm {
    function deal(address account, uint256 newBalance) external;
    function expectRevert() external;
}

interface ReceiverLike {
    function lzReceive(
        Origin calldata origin,
        bytes32 guid,
        bytes calldata message,
        address executor,
        bytes calldata extraData
    ) external payable;
}

contract MockEndpoint {
    function setDelegate(address) external {}

    function deliver(
        address receiver,
        Origin calldata origin,
        bytes32 guid,
        bytes calldata message
    ) external payable {
        (bool ok, bytes memory reason) = receiver.call{ value: msg.value }(
            abi.encodeWithSelector(ReceiverLike.lzReceive.selector, origin, guid, message, address(this), bytes(""))
        );
        if (!ok) assembly {
            revert(add(reason, 32), mload(reason))
        }
    }
}

contract RejectingRecipient {
    receive() external payable {
        revert("reject");
    }
}

contract GasStationReceiverTest {
    Vm internal constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    uint32 internal constant SRC_EID = 40600;
    bytes32 internal constant PEER = bytes32(uint256(0x1234));
    uint256 internal constant AMOUNT = 5_000_000_000_000;

    MockEndpoint internal endpoint;
    GasStationReceiver internal receiver;

    function setUp() public {
        endpoint = new MockEndpoint();
        receiver = new GasStationReceiver(address(endpoint), address(this));
        receiver.setPeer(SRC_EID, PEER);
        vm.deal(address(endpoint), AMOUNT * 10);
    }

    function origin(bytes32 sender) internal pure returns (Origin memory) {
        return Origin({ srcEid: SRC_EID, sender: sender, nonce: 1 });
    }

    function message(address recipient, uint256 amount) internal pure returns (bytes memory) {
        return abi.encode(recipient, amount);
    }

    function testExactValueForwarding() public {
        setUp();
        address recipient = address(0xBEEF);
        bytes32 guid = bytes32(uint256(1));
        uint256 beforeBalance = recipient.balance;

        endpoint.deliver{ value: AMOUNT }(address(receiver), origin(PEER), guid, message(recipient, AMOUNT));

        assert(recipient.balance == beforeBalance + AMOUNT);
        assert(receiver.received() == 1);
        assert(receiver.consumedGuid(guid));
    }

    function testTrustedSourceRequired() public {
        setUp();
        vm.expectRevert();
        endpoint.deliver{ value: AMOUNT }(
            address(receiver), origin(bytes32(uint256(0x9999))), bytes32(uint256(2)), message(address(0xBEEF), AMOUNT)
        );
    }

    function testDuplicateGuidRejected() public {
        setUp();
        bytes32 guid = bytes32(uint256(3));
        endpoint.deliver{ value: AMOUNT }(address(receiver), origin(PEER), guid, message(address(0xBEEF), AMOUNT));

        vm.expectRevert();
        endpoint.deliver{ value: AMOUNT }(address(receiver), origin(PEER), guid, message(address(0xBEEF), AMOUNT));
        assert(receiver.received() == 1);
    }

    function testIncorrectRecipientRejected() public {
        setUp();
        vm.expectRevert();
        endpoint.deliver{ value: AMOUNT }(address(receiver), origin(PEER), bytes32(uint256(4)), message(address(0), AMOUNT));
    }

    function testInsufficientAndExcessValueRejected() public {
        setUp();
        vm.expectRevert();
        endpoint.deliver{ value: AMOUNT - 1 }(
            address(receiver), origin(PEER), bytes32(uint256(5)), message(address(0xBEEF), AMOUNT)
        );

        vm.expectRevert();
        endpoint.deliver{ value: AMOUNT + 1 }(
            address(receiver), origin(PEER), bytes32(uint256(6)), message(address(0xBEEF), AMOUNT)
        );
    }

    function testForwardingFailureIsAtomic() public {
        setUp();
        RejectingRecipient recipient = new RejectingRecipient();
        bytes32 guid = bytes32(uint256(7));

        vm.expectRevert();
        endpoint.deliver{ value: AMOUNT }(address(receiver), origin(PEER), guid, message(address(recipient), AMOUNT));

        assert(receiver.received() == 0);
        assert(!receiver.consumedGuid(guid));
        assert(address(recipient).balance == 0);
    }

    function testUnauthorizedCallerRejected() public {
        setUp();
        vm.expectRevert();
        receiver.lzReceive(origin(PEER), bytes32(uint256(8)), message(address(0xBEEF), AMOUNT), address(this), bytes(""));
    }
}
