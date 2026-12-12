# 🎵 Record Label Web3 Marketplace

Um marketplace descentralizado de músicas construído com **Node.js**, **TypeScript** e **Fastify**, implementando uma **blockchain própria** e comunicação **Peer-to-Peer (P2P)** entre múltiplos nós rodando em portas dinâmicas.

Cada instância do servidor atua como um nó independente da rede, capaz de listar músicas à venda, realizar compras, processar pagamentos entre nós, minerar blocos automaticamente e sincronizar o estado da blockchain e do catálogo com todos os pares conectados.

---

## 🚀 Tecnologias Utilizadas

- **Node.js** — Runtime JavaScript/TypeScript
- **TypeScript** — Tipagem estática e contratos entre nós, transações e blocos
- **Fastify** — Framework web de alta performance para a API REST de cada nó
- **Axios** — Comunicação HTTP para broadcast e sincronização entre nós (P2P)

---

## 🏗️ Arquitetura e Funcionamento

### 1. Rede P2P e Registro Dinâmico de Nós

- O nó inicial sobe em `http://localhost:3000`.
- Novos nós podem ser iniciados em portas dinâmicas (`PORT`). Ao inicializar (`initializeNode`), o nó chama `broadcastSelf()`, enviando sua URL para `POST /api/register-node` nos pares conhecidos.
- O nó receptor adiciona a nova URL à lista de `peers` e dispara:
  - `POST /api/sync-peers`: sincroniza a lista atualizada de nós com toda a rede.
  - `POST /api/sync-blockchain`: envia a cadeia de blocos (`chain`) e o catálogo de transações (`songs`), reidratando cada item como uma instância da classe `Transaction`.

### 2. Ciclo de Vida das Transações e Mineração

- **Saldo inicial:** cada nó começa com `5000` unidades de saldo.
- **Listagem (`SELL`):** cria uma transação do tipo `SELL` com validade de **5 minutos** (`Date.now() + 5 * 60 * 1000`).
- **Compra (`BUY`):** valida se o comprador possui saldo suficiente, debita o valor localmente, notifica o pagamento via HTTP (`POST /api/payment`) e registra a transação `BUY`.
- **Mineração automática (`MINE`):** toda transação entra em `blockchain.pendingTransactions`. Quando a fila ultrapassa **4 transações pendentes** (na 5ª transação), o nó executa `mine()`, cria a transação de recompensa (`miningReward`), minera o bloco e faz broadcast da nova cadeia para os demais pares.

---

## 📡 Endpoints da API

Base URL (exemplo): `http://localhost:<PORT>/api`

| Método | Rota               | Descrição                                          | Payload (JSON)                                                    |
| :----- | :----------------- | :------------------------------------------------- | :---------------------------------------------------------------- |
| `GET`  | `/`                | Verifica se o nó está ativo                        | —                                                                 |
| `GET`  | `/songs`           | Lista músicas disponíveis (`SELL` e não expiradas) | —                                                                 |
| `POST` | `/sell`            | Lista uma nova música para venda                   | `{ "songTitle": "Track 01", "price": 150 }`                       |
| `POST` | `/buy`             | Compra uma música listada pelo ID                  | `{ "id": "<transaction_id>" }`                                    |
| `POST` | `/payment`         | Credita um valor no saldo do nó                    | `{ "price": 150 }`                                                |
| `POST` | `/register-node`   | Registra um novo nó na rede e sincroniza os pares  | `{ "url": "http://localhost:3001" }`                              |
| `POST` | `/sync-peers`      | Atualiza a lista de nós conectados                 | `{ "peers": ["http://localhost:3000", "http://localhost:3001"] }` |
| `POST` | `/sync-blockchain` | Sincroniza a blockchain e reidrata as músicas      | `{ "chain": [...], "songs": { ... } }`                            |

---

## 🧪 Como Testar Localmente

### 1. Instalar dependências

```bash
npm install
```

### 2. Subir o nó principal (porta 3000)

```bash
PORT=3000 npm run dev
```

### 3. Subir nós secundários em portas dinâmicas

Em novos terminais:

```bash
npm run dev:starter
```

Os novos nós se registrarão automaticamente no nó `3000` e receberão a lista de pares e a blockchain sincronizada.

### 4. Exemplo de fluxo via cURL

**Listar uma música no nó 3000:**

```bash
curl -X POST http://localhost:3000/api/sell \
  -H "Content-Type: application/json" \
  -d '{"songTitle": "Midnight Beats", "price": 250}'
```

**Consultar músicas disponíveis no nó 3001 (sincronizado):**

```bash
curl http://localhost:3001/api/songs
```

**Comprar a música a partir do nó 3001:**

```bash
curl -X POST http://localhost:3001/api/buy \
  -H "Content-Type: application/json" \
  -d '{"id": "ID_DA_MUSICA"}'
```

---

## 📂 Estrutura Principal

- `routes/` — Definição das rotas Fastify (`userRoutes`)
- `controllers/nodeController.ts` — Handlers HTTP, inicialização do nó e reidratação de `Transaction`
- `marketplaceNode.ts` — Classe `MarketplaceNode` (broadcast P2P, transações, mineração e filtro de músicas)
- `blockchain.ts` & `transaction.ts` — Lógica da cadeia de blocos, mineração e expiração de transações
- `types/types.ts` — Interfaces TypeScript do domínio
