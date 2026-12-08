import { FastifyReply, FastifyRequest } from "fastify";
import { BlockChain } from "../blockchain.js";
import { PORT } from "../index.js";
import { MarketplaceNodeType } from "../../types/types.js";
import { MarketplaceNode } from "../marketplaceNode.js";
import { Transaction } from "../transaction.js";

let marketPlaceNode: MarketplaceNodeType;

export const initializeNode = () => {
  const URL = `http://localhost:${PORT}`;
  const initialPeers = [`http://localhost:3000`];
  const blockChain = new BlockChain();
  // roda inicialmente no localhost:3000 envia como url, e como nó inicial(initialpeers)
  marketPlaceNode = new MarketplaceNode(URL, initialPeers, blockChain);
};

export const register = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const { url: newNodeUrl } = request.body as { url: string };
  await marketPlaceNode.registerNode(newNodeUrl);
  reply.status(200).send({ message: "Node registered" });
};

export const synPeers = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const { peers } = request.body as { peers: string[] };
  marketPlaceNode.peers = peers;
  console.log(`${marketPlaceNode.url} synced ${marketPlaceNode.peers}`);
  reply.status(200).send({ message: "Synced Peers" });
};

export const syncBlockchain = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const { chain, songs } = request.body as {
    chain: string | any;
    songs: Record<string, any>;
  };
  marketPlaceNode.blockchain = new BlockChain(
    chain,
    marketPlaceNode.blockchain.pendingTransactions,
  );
  if (songs && typeof songs === "object") {
    const rehydratedSongs: Record<string, Transaction> = {};
    for (const [id, rawTx] of Object.entries(songs)) {
      rehydratedSongs[id] =
        rawTx instanceof Transaction ? rawTx : new Transaction(rawTx);
    }
    marketPlaceNode.songs = { ...marketPlaceNode.songs, ...rehydratedSongs };
  }
  console.log(`Syncing blocks ${JSON.stringify(chain)}`);

  reply
    .status(200)
    .send({ message: "blockchain synced", blockCount: chain.length });
};

export const payment = async (request: FastifyRequest, reply: FastifyReply) => {
  const { price } = request.body as { price: number };
  marketPlaceNode.balance += price;
  reply.send({ message: `New balance ${marketPlaceNode.balance}` });
};

export const sell = async (request: FastifyRequest, reply: FastifyReply) => {
  const { price, songTitle } = request.body as {
    price: number;
    songTitle: string;
  };

  if (!price || typeof price !== "number") {
    return reply
      .status(400)
      .send({ message: "Price deve exister e ser um número" });
  } else if (!songTitle || typeof songTitle !== "string") {
    return reply
      .status(400)
      .send({ message: "songTitle deve exister e ser uma string" });
  }
  // chama process transaction passando os dados que serão
  // usados na instancia
  await marketPlaceNode.processTransaction({
    price,
    songTitle,
    sender: marketPlaceNode.url,
    transactionType: "SELL",
    expiration: Date.now() + 5 * 60 * 1000,
  });
  reply.send({ message: "Song being listed" });
};

export const buy = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id } = request.body as { id: string };
  const transaction = marketPlaceNode.songs[id];
  if (!transaction) {
    return reply.send({ message: "No songs exists by that id" });
  }

  const result = await marketPlaceNode.processTransaction({
    id: transaction.id,
    price: transaction.price,
    songTitle: transaction.songTitle,
    expiration: transaction.expiration,
    recipient: transaction.sender,
    sender: marketPlaceNode.url,
    transactionType: "BUY",
  });
  reply.send({ message: result });
};

export const songs = async (_request: FastifyRequest, reply: FastifyReply) => {
  reply.status(200).send({ songs: marketPlaceNode.availableSongs() });
};
