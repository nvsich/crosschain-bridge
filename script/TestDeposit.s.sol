// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../src/Token.sol";
import "../src/Bridge.sol";

contract TestDepositScript is Script {
    function run() external {
        uint256 userPrivateKey = vm.envUint("USER_PRIVATE_KEY");
        address user = vm.addr(userPrivateKey);
        
        address tokenAddress = vm.envAddress("TOKEN_ADDRESS");
        address bridgeAddress = vm.envAddress("BRIDGE_ADDRESS");
        uint256 toChainId = vm.envUint("TO_CHAIN_ID");
        uint256 amount = vm.envUint("AMOUNT");
        
        vm.startBroadcast(userPrivateKey);
        
        Token token = Token(tokenAddress);
        Bridge bridge = Bridge(bridgeAddress);

        uint256 balance = token.balanceOf(user);
        console.log("User balance:", balance);
        
        if (balance < amount) {
            console.log("Insufficient balance for deposit");
            vm.stopBroadcast();
            return;
        }
        
        bridge.deposit(user, amount, toChainId, 1);
        
        vm.stopBroadcast();
        
        console.log("Deposit completed:");
        console.log("User:", user);
        console.log("Amount:", amount);
        console.log("To Chain ID:", toChainId);
        console.log("New balance:", token.balanceOf(user));
    }
}
