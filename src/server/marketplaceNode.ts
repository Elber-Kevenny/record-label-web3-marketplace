import axios from "axios";
import {
  BlockChainType,
  MarketplaceNodeType,
  TransactionHashType,
} from "../types/types.js";
import { Transaction } from "./transaction.js";

export class MarketplaceNode implements MarketplaceNodeType {
  url: string;
  peers: string[];
  blockchain: BlockChainType;
  balance: number;
  songs: Record<string, any>;

  constructor(url: string, peers: string[] = [], blockchain: BlockChainType) {
    this.url = url;
    this.peers = peers;
    this.blockchain = blockchain;
    this.balance = 5000;
    this.songs = {};
    this.broadcastSelf();
  }

  async broadCast(path: string, data: any) {
    await Promise.all(
      this.peers.map(async (peer) => {
        // compara inicialmente localhost:3000 com a url que veio do initializeNode
        if (peer === this.url) {
          return;
        }
        try {
          //peer é localhost:3000
          await axios.post(`${peer}/api/${path}`, data);
        } catch (e: any) {
          console.error(e.message, "aqui");
        }
      }),
    );
  }

  async broadcastSelf() {
    await this.broadCast("register-node", { url: this.url });
  }

  async registerNode(newNodeUrl: string) {
    this.peers.push(newNodeUrl);
    await this.broadCast("sync-peers", { peers: this.peers });
    await this.broadcastBlockchain();
  }
  async broadcastBlockchain() {
    await this.broadCast("sync-blockchain", {
      chain: this.blockchain.chain,
      songs: this.songs,
    });
  }

  async processTransaction(transactionHash: TransactionHashType) {
    const transaction = new Transaction(transactionHash);
    const id = transactionHash.id || transaction.id;

    if (transaction.type === "BUY") {
      if (this.balance < transaction.price) return "Insuficient balance";
      this.balance -= transaction.price;

      try {
        await axios.post(`${transaction.sender}/api/payment`, {
          price: transaction.price,
        });
      } catch (e: any) {
        console.log(e.message);
      }
      console.log({ bal: this.balance });
    }
    // armazena a istancia da classe transaction com todos os seus métodos
    // this songs armazena a classe transaction
    this.songs[id] = transaction;
    this.blockchain.pendingTransactions.push(transaction);
    if (this.blockchain.pendingTransactions.length > 4) {
      console.log(await this.mine());
    }
    await this.broadcastBlockchain();
    return "Processed transaction";
  }
  async mine() {
    const price = this.blockchain.miningReward;
    const reward = new Transaction({
      sender: this.peers[0],
      recipient: this.url,
      price,
      transactionType: "MINE",
    });

    this.blockchain.pendingTransactions.push(reward);
    await this.blockchain.mineBlock();
    this.balance = price;
    return "Mining complete";
  }
  availableSongs() {
    return Object.values(this.songs)
      .filter((transaction) => {
        const expire = transaction.isExpired();
        if (transaction.type === "SELL" && !expire) {
          return true;
        } else {
          console.log(`musica expirada: ${transaction.songTitle}`);
          return false;
        }
      })
      .map(({ id, songTitle, price }) => [id, songTitle, price]);
  }
}
