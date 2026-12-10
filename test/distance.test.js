import test from 'node:test';
import assert from 'node:assert/strict';
import {toSquares,distanceLabel} from '../src/lib/distance.js';
test('distâncias usam 1 quadrado para cada 1,5 metro sem arredondar o movimento',()=>{
 assert.equal(toSquares(9),6);assert.equal(toSquares(10.5),7);assert.equal(toSquares(36),24);assert.equal(toSquares(0),0);assert.equal(toSquares(null),null);assert.equal(toSquares(1),2/3);assert.equal(distanceLabel(10.5),'7 q · 10,5 m');assert.equal(distanceLabel(null),'Não definido');
});
