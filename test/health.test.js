import test from 'node:test';
import assert from 'node:assert/strict';
import {healthStatus,damagePreview} from '../src/lib/health.js';
test('barra de vida respeita proporção e limiares de cor',()=>{
 assert.deepEqual(healthStatus(40,40),{ratio:1,percent:100,tone:'healthy',label:'Vida alta'});
 assert.equal(healthStatus(21,40).tone,'healthy');assert.equal(healthStatus(20,40).tone,'wounded');assert.equal(healthStatus(10,40).tone,'critical');assert.equal(healthStatus(1,40).percent,3);assert.equal(healthStatus(0,40).label,'Sem pontos de vida');
});
test('barra limita preenchimento sem perder os valores negativos do jogo',()=>{
 assert.equal(healthStatus(-4,40).ratio,0);assert.equal(healthStatus(60,40).ratio,1);assert.equal(healthStatus(null,null).tone,'empty');assert.equal(healthStatus(1,0).percent,0);
});

test('prévia de dano desconta temporários antes dos PV restantes',()=>{assert.deepEqual(damagePreview(20,5,8),{currentHp:17,temporaryHp:0});assert.deepEqual(damagePreview(20,10,4),{currentHp:20,temporaryHp:6});assert.deepEqual(damagePreview(20,5,25),{currentHp:0,temporaryHp:0});assert.equal(damagePreview(20,0,0),null);assert.equal(damagePreview(20,0,-5),null);assert.equal(damagePreview(20,0,1.5),null);});
