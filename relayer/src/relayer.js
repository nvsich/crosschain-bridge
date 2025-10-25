const { ethers } = require('ethers');
const winston = require('winston');
require('dotenv').config();

const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    transports: [
        new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
        new winston.transports.File({ filename: 'logs/combined.log' }),
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.simple()
            )
        })
    ]
});

const networks = {
    sepolia: {
        rpc: process.env.SEPOLIA_RPC || 'https://sepolia.infura.io/v3/YOUR_PROJECT_ID',
        chainId: 11155111,
        bridgeAddress: process.env.SEPOLIA_BRIDGE_ADDRESS,
        tokenAddress: process.env.SEPOLIA_TOKEN_ADDRESS
    },
    bnbTestnet: {
        rpc: process.env.BNB_TESTNET_RPC || 'https://data-seed-prebsc-1-s1.binance.org:8545',
        chainId: 97,
        bridgeAddress: process.env.BNB_TESTNET_BRIDGE_ADDRESS,
        tokenAddress: process.env.BNB_TESTNET_TOKEN_ADDRESS
    }
};

const bridgeABI = [
    "event Deposited(address indexed from, address indexed to, uint256 amount, uint256 toChainId, bytes32 depositId)",
    "function mint(address to, uint256 amount, bytes32 depositId) external",
    "function RELAYER_ROLE() view returns (bytes32)"
];

class CrosschainRelayer {
    constructor() {
        this.providers = {};
        this.bridges = {};
        this.wallets = {};
        this.setupNetworks();
    }

    setupNetworks() {
        for (const [networkName, config] of Object.entries(networks)) {
            try {
                this.providers[networkName] = new ethers.JsonRpcProvider(config.rpc);
                
                const privateKey = process.env[`${networkName.toUpperCase()}_PRIVATE_KEY`];
                if (!privateKey) {
                    logger.warn(`Private key not found for ${networkName}`);
                    continue;
                }
                
                this.wallets[networkName] = new ethers.Wallet(privateKey, this.providers[networkName]);
                
                if (config.bridgeAddress) {
                    this.bridges[networkName] = new ethers.Contract(
                        config.bridgeAddress,
                        bridgeABI,
                        this.wallets[networkName]
                    );
                }
                
                logger.info(`Network ${networkName} configured successfully`);
            } catch (error) {
                logger.error(`Failed to setup network ${networkName}:`, error);
            }
        }
    }

    async startListening() {
        logger.info('Starting crosschain relayer...');
        
        for (const [networkName, bridge] of Object.entries(this.bridges)) {
            if (bridge) {
                this.listenToDeposits(networkName, bridge);
            }
        }
    }

    listenToDeposits(networkName, bridge) {
        logger.info(`Listening to deposits on ${networkName}...`);
        
        bridge.on('Deposited', async (from, to, amount, toChainId, depositId, event) => {
            logger.info(`Deposit detected on ${networkName}:`, {
                from,
                to,
                amount: amount.toString(),
                toChainId: toChainId.toString(),
                depositId,
                txHash: event.transactionHash,
                blockNumber: event.blockNumber
            });

            const targetNetwork = this.getTargetNetwork(networkName, toChainId);
            if (!targetNetwork) {
                logger.error(`Unknown target network for chainId: ${toChainId}`);
                return;
            }

            await this.mintInTargetNetwork(targetNetwork, to, amount, depositId);
        });
    }

    getTargetNetwork(sourceNetwork, toChainId) {
        const chainIdToNetwork = {
            [networks.sepolia.chainId]: 'sepolia',
            [networks.bnbTestnet.chainId]: 'bnbTestnet'
        };
        
        const targetNetworkName = chainIdToNetwork[Number(toChainId)];
        return targetNetworkName;
    }

    async mintInTargetNetwork(targetNetwork, to, amount, depositId) {
        try {
            const targetBridge = this.bridges[targetNetwork];
            if (!targetBridge) {
                logger.error(`Bridge not found for network: ${targetNetwork}`);
                return;
            }

            logger.info(`Minting ${amount.toString()} tokens to ${to} on ${targetNetwork}...`);
            
            const tx = await targetBridge.mint(to, amount, depositId);
            await tx.wait();
            
            logger.info(`Successfully minted tokens on ${targetNetwork}:`, {
                txHash: tx.hash,
                to,
                amount: amount.toString(),
                depositId
            });
        } catch (error) {
            logger.error(`Failed to mint tokens on ${targetNetwork}:`, error);
        }
    }

    async getNetworkInfo() {
        const info = {};
        
        for (const [networkName, provider] of Object.entries(this.providers)) {
            try {
                const network = await provider.getNetwork();
                const blockNumber = await provider.getBlockNumber();
                
                info[networkName] = {
                    chainId: network.chainId,
                    name: network.name,
                    blockNumber
                };
            } catch (error) {
                logger.error(`Failed to get info for ${networkName}:`, error);
            }
        }
        
        return info;
    }
}

const relayer = new CrosschainRelayer();

process.on('SIGINT', () => {
    logger.info('Shutting down relayer...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    logger.info('Shutting down relayer...');
    process.exit(0);
});

relayer.startListening().catch(error => {
    logger.error('Failed to start relayer:', error);
    process.exit(1);
});

module.exports = CrosschainRelayer;
