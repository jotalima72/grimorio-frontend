import test from 'node:test';
import assert from 'node:assert/strict';
import { magicPreview } from '../src/lib/character-magic.js';

test('prévia aplica talentos por atributo e nível sem alterar o valor base', () => {
  const form = { level: 5, spellcastingAbility: 'int', spellcastingScore: 17, featBonuses: [
    { ability: 'int', requiredLevel: 4, max: 20, amount: 1 },
    { ability: 'wis', requiredLevel: 4, max: 20, amount: 1 },
    { ability: 'int', requiredLevel: 19, max: 30, amount: 1 },
  ] };
  const result = magicPreview(form);
  assert.equal(result.effectiveSpellcastingScore, 18);
  assert.equal(result.spellSaveDc, 15);
  assert.equal(result.spellAttackBonus, 7);
  assert.equal(form.spellcastingScore, 17);
  assert.deepEqual(magicPreview(form), result);
  assert.equal(magicPreview({ ...form, spellcastingScore: '' }), null);
});

test('prévia respeita limites dos talentos e permite aumento épico', () => {
  const form = { level: 19, spellcastingAbility: 'int', spellcastingScore: 20, featBonuses: [
    { ability: 'int', requiredLevel: 4, max: 20, amount: 2 },
    { ability: 'int', requiredLevel: 19, max: 30, amount: 1 },
  ] };
  assert.equal(magicPreview(form).effectiveSpellcastingScore, 21);
  assert.equal(magicPreview({ ...form, spellcastingScore: 30 }).effectiveSpellcastingScore, 30);
});
