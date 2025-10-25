// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import {AccessControl} from "openzeppelin-contracts/contracts/access/AccessControl.sol";
import {Token} from "./Token.sol";

contract Bridge is AccessControl {
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");

    Token public token;
    uint256 public chainIdLocal;

    mapping(bytes32 => bool) public processed;

    event Deposited(address indexed from, address indexed to, uint256 amount, uint256 toChainId, bytes32 depositId);
    event Minted(address indexed to, uint256 amount, bytes32 depositId);

    constructor(address tokenAddress, uint256 _chainId) {
        token = Token(tokenAddress);
        chainIdLocal = _chainId;
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    function deposit(address to, uint256 amount, uint256 toChainId, uint256 nonce) external {
        bytes32 depositId = keccak256(
            abi.encodePacked(msg.sender, to, amount, toChainId, nonce, block.chainid)
        );
        require(!processed[depositId], "Already processed");
        processed[depositId] = true;

        token.burnFrom(msg.sender, amount);
        emit Deposited(msg.sender, to, amount, toChainId, depositId);
    }

    function mint(address to, uint256 amount, bytes32 depositId) external onlyRole(RELAYER_ROLE) {
        require(!processed[depositId], "Already minted");
        processed[depositId] = true;
        token.mint(to, amount);
        emit Minted(to, amount, depositId);
    }
}
