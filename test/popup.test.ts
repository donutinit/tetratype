import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { applySample, createStore } from '../src/core/store';
import { STORAGE_KEYS } from '../src/shared/messages';

test('the popup opens on a profile saved by version 0.1', async () => {
  const html = readFileSync(join(import.meta.dirname, '../src/popup/index.html'), 'utf8');
  const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
  document.body.innerHTML = body.replace(/<script[\s\S]*?<\/script>/g, '');

  const current = createStore(0);
  applySample(
    current,
    { n: 2, gram: 'pa', total: 100, transitions: [100] },
    { recentWindow: 40, maxGrams: 12000 },
    1,
  );
  // Version 1 had no accuracy block.
  const { metrics: _metrics, ...v1 } = current;
  const stored: Record<string, unknown> = { [STORAGE_KEYS.store]: { ...v1, version: 1 } };
  (globalThis as Record<string, unknown>).browser = {
    storage: {
      local: { get: async (key: string) => (key in stored ? { [key]: stored[key] } : {}) },
    },
    runtime: {},
  };

  await import('../src/popup/main');
  await vi.waitFor(() => expect(document.getElementById('status')?.textContent).toBe('capturing'));
  expect(document.getElementById('stats')?.textContent).toContain('N-grams1');
});
