import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const bootstrap = readFileSync(new URL('../public/theme.js', import.meta.url), 'utf8');
function initialTheme(saved, systemDark, blocked = false) {
  const root = { dataset: {}, style: {} };
  runInNewContext(bootstrap, {
    localStorage: { getItem() { if (blocked) throw new Error('Storage denied'); return saved; } },
    window: { matchMedia: () => ({ matches: systemDark }) },
    document: { documentElement: root },
  });
  assert.equal(root.style.colorScheme, root.dataset.theme);
  return root.dataset.theme;
}

test('tema salvo tem prioridade sobre o sistema antes de montar o app', () => {
  assert.equal(initialTheme('light', true), 'light');
  assert.equal(initialTheme('dark', false), 'dark');
});

test('primeira visita usa o sistema e ignora valores inválidos', () => {
  assert.equal(initialTheme(null, true), 'dark');
  assert.equal(initialTheme(null, false), 'light');
  assert.equal(initialTheme('invalid', true), 'dark');
});

test('tema funciona mesmo se o navegador bloquear o armazenamento', () => {
  assert.equal(initialTheme(null, true, true), 'dark');
});
