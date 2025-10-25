// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../src/Bridge.sol";

contract SetupRelayerScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address relayerAddress = vm.envAddress("RELAYER_ADDRESS");
        address bridgeAddress = vm.envAddress("BRIDGE_ADDRESS");
        
        vm.startBroadcast(deployerPrivateKey);
        
        Bridge bridge = Bridge(bridgeAddress);
        
        bridge.grantRole(bridge.RELAYER_ROLE(), relayerAddress);
        
        vm.stopBroadcast();
        
        console.log("Relayer role granted to:", relayerAddress);
        console.log("Bridge address:", bridgeAddress);
    }
}
