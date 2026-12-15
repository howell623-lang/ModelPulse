import crypto from 'node:crypto';
import type { Scenario } from '../types/status.ts';

export interface SyncPayload {
  subscriptions: string[];
  scene: Scenario;
  activeModelId: string | null;
  updatedAt: number;
}

export type SyncStorageMode = 'kv' | 'memory';

const MEMORY_STORE_KEY = '__modelpulse_sync_memory_store__';

function getMemoryStore(): Map<string, SyncPayload> {
  const g = globalThis as Record<string, unknown>;
  if (!(g[MEMORY_STORE_KEY] instanceof Map)) {
    g[MEMORY_STORE_KEY] = new Map<string, SyncPayload>();
  }
  return g[MEMORY_STORE_KEY] as Map<string, SyncPayload>;
}

function getKvConfig(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  ).trim();
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ''), token };
}

export function hashLicenseKey(licenseKey: string): string {
  const hash = crypto.createHash('sha256').update(licenseKey.trim()).digest('hex');
  return `mp:sync:${hash}`;
}

export async function readSyncConfig(
  storageKey: string,
): Promise<{ storageMode: SyncStorageMode; data: SyncPayload | null }> {
  const kv = getKvConfig();
  if (!kv) {
    return {
      storageMode: 'memory',
      data: getMemoryStore().get(storageKey) ?? null,
    };
  }

  try {
    const res = await fetch(`${kv.url}/get/${encodeURIComponent(storageKey)}`, {
      headers: { Authorization: `Bearer ${kv.token}` },
      cache: 'no-store',
    });
    if (!res.ok) {
      return {
        storageMode: 'memory',
        data: getMemoryStore().get(storageKey) ?? null,
      };
    }
    const json = (await res.json()) as { result?: string | null };
    if (!json.result) {
      return { storageMode: 'kv', data: null };
    }
    const parsed = JSON.parse(json.result) as SyncPayload;
    return { storageMode: 'kv', data: parsed };
  } catch {
    return {
      storageMode: 'memory',
      data: getMemoryStore().get(storageKey) ?? null,
    };
  }
}

export async function writeSyncConfig(
  storageKey: string,
  incoming: SyncPayload,
): Promise<{ storageMode: SyncStorageMode; data: SyncPayload }> {
  const existing = await readSyncConfig(storageKey);
  const toSave =
    existing.data && existing.data.updatedAt > incoming.updatedAt
      ? existing.data
      : incoming;

  const kv = getKvConfig();
  if (!kv) {
    getMemoryStore().set(storageKey, toSave);
    return { storageMode: 'memory', data: toSave };
  }

  try {
    const res = await fetch(`${kv.url}/set/${encodeURIComponent(storageKey)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(toSave)),
    });
    if (res.ok) {
      return { storageMode: 'kv', data: toSave };
    }
  } catch {
    // Fallback to memory store
  }

  getMemoryStore().set(storageKey, toSave);
  return { storageMode: 'memory', data: toSave };
}
