import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createMetrics } from '../src/core/metrics';
import { DEFAULT_SETTINGS } from '../src/core/settings';
import { applySample, createStore } from '../src/core/store';
import type { NgramSample, ProfileStore } from '../src/core/types';
import { type Message, type Response, STORAGE_KEYS } from '../src/shared/messages';

const OPTS = { recentWindow: 40, maxGrams: 12000 };

let stored: Record<string, unknown>;
let writes: string[];
let failNextWrite: boolean;
let send: (message: Message) => Promise<Response>;

function sample(gram: string, total: number): NgramSample {
  const n = gram.length as 2 | 3 | 4;
  return { n, gram, total, transitions: new Array(n - 1).fill(total / (n - 1)) };
}

function ingest(gram: string): Message {
  return {
    type: 'ingest',
    batch: {
      samples: [sample(gram, 100)],
      keystrokes: gram.length,
      runs: 1,
      timerResolutionMs: 1,
      metrics: createMetrics(),
    },
  };
}

function savedStore(): ProfileStore {
  return stored[STORAGE_KEYS.store] as ProfileStore;
}

/** Starts a fresh event page, the way Firefox does after suspending one. */
async function wake(): Promise<void> {
  vi.resetModules();
  (globalThis as Record<string, unknown>).browser = {
    storage: {
      local: {
        get: async (key: string) => (key in stored ? { [key]: structuredClone(stored[key]) } : {}),
        set: async (patch: Record<string, unknown>) => {
          if (failNextWrite) {
            failNextWrite = false;
            throw new Error('write failed');
          }
          writes.push(...Object.keys(patch));
          Object.assign(stored, structuredClone(patch));
        },
      },
    },
    runtime: {
      onMessage: {
        addListener: (listener: typeof send) => {
          send = listener;
        },
      },
      getManifest: () => ({ version: '0.0.0' }),
    },
  };
  await import('../src/background/index');
}

beforeEach(async () => {
  stored = {};
  writes = [];
  failNextWrite = false;
  await wake();
});

describe('background page', () => {
  test('messages that arrive together while it wakes share one profile', async () => {
    // Opening the dashboard right after typing sends both at once.
    await Promise.all([send(ingest('pa')), send({ type: 'getSnapshot' }), send(ingest('ra'))]);
    await send({ type: 'getSnapshot' });
    expect(Object.keys(savedStore().grams).sort()).toEqual(['2:pa', '2:ra']);
    expect(savedStore().totals.keystrokes).toBe(4);
  });

  test('a snapshot with nothing new to save does not write', async () => {
    // Firefox fires `storage.onChanged` for every write, changed or not, and the
    // dashboard asks for a snapshot on every change: writing here would loop.
    await send(ingest('pa'));
    await send({ type: 'getSnapshot' });
    writes = [];
    await send({ type: 'getSnapshot' });
    expect(writes).toEqual([]);
  });

  test('a failed write is retried instead of blocking every later one', async () => {
    await send(ingest('pa'));
    failNextWrite = true;
    expect((await send({ type: 'getSnapshot' })).ok).toBe(false);
    expect((await send({ type: 'getSnapshot' })).ok).toBe(true);
    expect(savedStore().grams['2:pa']?.count).toBe(1);
  });

  test('a profile saved by version 0.1 keeps growing after the update', async () => {
    const old = createStore(0);
    applySample(old, sample('pa', 200), OPTS, 1);
    const { metrics: _metrics, ...v1 } = old;
    const { ewmaFast: _fast, ewmaSlow: _slow, ...record } = old.grams['2:pa']!;
    stored[STORAGE_KEYS.store] = { ...v1, version: 1, grams: { '2:pa': record } };
    await wake();

    expect(await send(ingest('pa'))).toEqual({ ok: true, type: 'ingest' });
    await send({ type: 'getSnapshot' });
    expect(savedStore().version).toBe(2);
    expect(savedStore().metrics).toEqual(createMetrics());
    expect(savedStore().grams['2:pa']).toMatchObject({ count: 2, ewmaFast: 100, ewmaSlow: 100 });
  });

  test('reset and import are saved right away', async () => {
    await send(ingest('pa'));
    await send({ type: 'reset' });
    expect(Object.keys(savedStore().grams)).toEqual([]);

    const incoming = createStore(0);
    applySample(incoming, sample('ra', 100), OPTS, 1);
    const text = JSON.stringify({
      format: 'tetratype-profile',
      version: 2,
      settings: DEFAULT_SETTINGS,
      store: incoming,
    });
    expect(await send({ type: 'import', text, mode: 'replace' })).toMatchObject({ grams: 1 });
    expect(Object.keys(savedStore().grams)).toEqual(['2:ra']);
  });
});
