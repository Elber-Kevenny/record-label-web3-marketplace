export interface TransactionHashType {
  id?: string;
  price: number;
  songTitle?: string;
  expiration?: number;
  recipient?: string;
  sender: string;
  transactionType: string;
}

export interface MarketplaceNodeType {
  url: string;
  peers: string[];
  blockchain: BlockChainType;
  balance: number;
  songs: Record<string, any>;
  broadcastSelf: () => void;
  processTransaction: (transactionHash: TransactionHashType) => Promise<string>;
  registerNode: (newNodeUrl: string) => Promise<void>;
  availableSongs: () => any[];
}

export interface BlockType {
  timestemp: number;
  transactions: string[] | [];
  previousHash: string | null;
  nextHash: null;
  hash: string;
}

export interface BlockChainType {
  chain: string | any;
  difficult: number;
  pendingTransactions: string[];
  miningReward: number;
  mineBlock: () => Promise<void>;
}

export interface TransactionInput {
  id?: string;
  sender?: string;
  recipient?: string;
  price?: number;
  type?: string;
  transactionType?: string;
  songTitle?: string;
  [key: string]: any;
}
