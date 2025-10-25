# Crosschain Bridge

Кроссчейн мост для перемещения токенов между EVM-совместимыми сетями с сохранением общего предложения токенов.

## Архитектура

### Компоненты системы

1. **Token Contract** (`src/Token.sol`)
   - ERC20 токен с возможностью минтинга и сжигания
   - Контроль доступа через роли (MINTER_ROLE, BURNER_ROLE)
   - Только доверенные контракты могут минтить и сжигать токены

2. **Bridge Contract** (`src/Bridge.sol`)
   - Обеспечивает сжигание токенов в одной сети
   - Выпуск токенов в другой сети через релейер
   - Защита от повторной обработки через depositId
   - События для отслеживания операций

3. **Relayer Server** (`relayer/`)
   - Node.js сервер для взаимодействия между сетями
   - Отслеживает события Deposited в одной сети
   - Автоматически вызывает mint в целевой сети
   - Логирование всех операций
   - См. `relayer/README.md` для подробной документации

### Принцип работы

1. Пользователь вызывает `deposit()` в мосте исходной сети
2. Токены сжигаются в исходной сети
3. Генерируется событие `Deposited` с уникальным `depositId`
4. Релейер отслеживает события и вызывает `mint()` в целевой сети
5. Токены выпускаются в целевой сети

### Защита от повторной обработки

- Каждый депозит имеет уникальный `depositId`
- `depositId` генерируется как `keccak256(from, to, amount, toChainId, nonce, block.chainid)`
- Контракт отслеживает обработанные `depositId` и предотвращает повторную обработку

## Установка и настройка

### Требования

- Node.js 16+
- Foundry
- Git

### Установка зависимостей

```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup

npm install
```

### Настройка окружения

1. Для контрактов: настройте переменные окружения для скриптов деплоя
2. Для релейера: перейдите в папку `relayer/` и настройте согласно `relayer/README.md`

```bash
SEPOLIA_RPC=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
SEPOLIA_PRIVATE_KEY=your_private_key_here
BNB_TESTNET_RPC=https://data-seed-prebsc-1-s1.binance.org:8545
BNB_TESTNET_PRIVATE_KEY=your_private_key_here
```

## Деплой контрактов

### Локальная сеть (Anvil)

```bash
anvil

forge script script/Deploy.s.sol --rpc-url http://localhost:8545 --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 --broadcast
```

### Тестовые сети

```bash
# Sepolia
forge script script/Deploy.s.sol --rpc-url $SEPOLIA_RPC --private-key $SEPOLIA_PRIVATE_KEY --broadcast --verify

# BNB Testnet
forge script script/Deploy.s.sol --rpc-url $BNB_TESTNET_RPC --private-key $BNB_TESTNET_PRIVATE_KEY --broadcast --verify
```

### Настройка релейера

После деплоя контрактов настройте роль релейера:

```bash
# Sepolia
forge script script/SetupRelayer.s.sol --rpc-url $SEPOLIA_RPC --private-key $SEPOLIA_PRIVATE_KEY --broadcast

# BNB Testnet
forge script script/SetupRelayer.s.sol --rpc-url $BNB_TESTNET_RPC --private-key $BNB_TESTNET_PRIVATE_KEY --broadcast
```

## Тестирование

### Юнит-тесты

```bash
forge test

forge test -vvv

forge test --match-test testDepositAndMintFlow
```

### Тестирование в локальной сети

1. Запустите локальную сеть:
```bash
anvil
```

2. Деплойте контракты (см. раздел "Деплой")

3. Запустите релейер:
```bash
npm start
```

4. Выполните тестовый депозит:
```bash
forge script script/TestDeposit.s.sol --rpc-url http://localhost:8545 --private-key $USER_PRIVATE_KEY --broadcast
```

## Использование

### Депозит токенов

1. Пользователь должен иметь токены в исходной сети
2. Вызвать `approve()` для моста
3. Вызвать `deposit(to, amount, toChainId, nonce)`

### Автоматический минтинг

Релейер автоматически:
1. Отслеживает события `Deposited`
2. Вызывает `mint()` в целевой сети
3. Логирует все операции

#### Запуск релейера

```bash
cd relayer

npm install

cp env.example .env

npm start
```

## Адреса контрактов

### Sepolia Testnet
- Token: `0x...`
- Bridge: `0x...`

### BNB Testnet
- Token: `0x...`
- Bridge: `0x...`