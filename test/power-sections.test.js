import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {powerSections} from '../src/lib/power-sections.js';
test('talento ritualista mantém o texto e destaca seus três benefícios',()=>{
 const feat=JSON.parse(readFileSync(new URL('./fixtures/ritual-feat.json',import.meta.url)));
 const parsed=powerSections(feat.description);assert.deepEqual(parsed.sections.map(s=>s.name),['Aumento no Valor de Atributo','Magias Rituais','Ritual Rápido']);
 assert.equal([parsed.intro,...parsed.sections.map(s=>s.name+'. '+s.text)].join('\n'),feat.description);
});
test('texto sem tópicos permanece integral e marcadores não interpretam HTML',()=>{for(const text of ['Você recebe um bônus de +2 nas jogadas de ataque.','<script>exemplo</script>'])assert.deepEqual(powerSections(text),{intro:text,sections:[]});});
