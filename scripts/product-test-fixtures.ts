import { randomUUID } from "node:crypto";
import type { Database } from "../lib/server/database";

export function memoryDatabase(): Database {
  const images = new Map<string, string>();
  const locks = new Map<string, string>();
  const limits = new Map<string, number>();
  return {
    async acquire(key) {
      if (locks.has(key)) return null;
      const token = randomUUID();
      locks.set(key, token);
      return token;
    },
    async release(key, token) {
      if (locks.get(key) === token) locks.delete(key);
    },
    async rateLimit(key, limit) {
      const count = (limits.get(key) ?? 0) + 1;
      limits.set(key, count);
      return count <= limit;
    },
    async getImage(key) {
      return images.get(key) ?? null;
    },
    async saveImage(key) {
      const url = `https://images.example/${key}.png`;
      images.set(key, url);
      return url;
    },
  };
}
