// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../src/Token.sol";
import "../src/Bridge.sol";

contract DeployScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        
        vm.startBroadcast(deployerPrivateKey);
        
        uint256 chainId = block.chainid;

        Token token = new Token("CrosschainToken", "CCT");

        Bridge bridge = new Bridge(address(token), chainId);
        
        token.grantRole(token.MINTER_ROLE(), address(bridge));
        token.grantRole(token.BURNER_ROLE(), address(bridge));
        
        token.mint(deployer, 1000000 * 10**18);
        
        vm.stopBroadcast();
        
        console.log("Chain ID:", chainId);
        console.log("Token address:", address(token));
        console.log("Bridge address:", address(bridge));
        console.log("Deployer address:", deployer);
    }
}
