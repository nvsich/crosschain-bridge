# Crosschain Bridge Relayer

Сервер для автоматического взаимодействия между кроссчейн мостами.

## Описание

Relayer отслеживает события `Deposited` в одной сети и автоматически вызывает функцию `mint()` в целевой сети, обеспечивая бесшовный перевод токенов между блокчейнами.

## Установка

```bash
npm install

cp env.example .env
```

## Конфигурация

```bash
SEPOLIA_RPC=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
SEPOLIA_PRIVATE_KEY=your_private_key_here
SEPOLIA_BRIDGE_ADDRESS=0x...
SEPOLIA_TOKEN_ADDRESS=0x...

BNB_TESTNET_RPC=https://data-seed-prebsc-1-s1.binance.org:8545
BNB_TESTNET_PRIVATE_KEY=your_private_key_here
BNB_TESTNET_BRIDGE_ADDRESS=0x...
BNB_TESTNET_TOKEN_ADDRESS=0x...
```

## Запуск

```bash
npm start

npm run dev
```
