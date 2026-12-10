import test from 'node:test';
import assert from 'node:assert/strict';
import {createHealthQueue} from '../src/lib/health-queue.js';
const initial={currentHp:30,maxHp:40,revision:0};
function clock(){let id=0;const tasks=new Map();return {schedule:fn=>{tasks.set(++id,fn);return id;},cancel:i=>tasks.delete(i),run:()=>{const all=[...tasks.values()];tasks.clear();all.forEach(f=>f());},count:()=>tasks.size};}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('cliques atualizam imediatamente e enviam uma única soma após debounce',async()=>{
 const time=clock(),calls=[];const q=createHealthQueue({initial,...time,onChange:()=>{},reload:async()=>initial,send:async b=>{calls.push(b);return {...initial,currentHp:b.currentHp,revision:1};}});
 q.step(-5);q.step(-1);q.step(1);assert.equal(q.state().currentHp,25);assert.equal(calls.length,0);assert.equal(time.count(),1);time.run();await q.flush();assert.deepEqual(calls,[{revision:0,currentHp:25,temporaryHp:0}]);assert.equal(q.state().pending,false);q.dispose();
});
test('cliques opostos se anulam e os limites não produzem deltas inválidos',async()=>{
 const time=clock(),calls=[];const q=createHealthQueue({initial,...time,onChange:()=>{},reload:async()=>initial,send:async b=>{calls.push(b);return {...initial,currentHp:40,revision:1};}});
 q.step(-5);q.step(5);await q.flush();assert.equal(calls.length,0);q.step(100);assert.equal(q.state().currentHp,40);q.step(5);await q.flush();assert.equal(calls[0].currentHp,40);q.dispose();
});
test('cliques durante uma requisição lenta são preservados no próximo lote',async()=>{
 const time=clock(),calls=[],resolvers=[],states=[];const q=createHealthQueue({initial,...time,onChange:s=>states.push(s.currentHp),reload:async()=>initial,send:b=>{calls.push(b);return new Promise(resolve=>resolvers.push(resolve));}});
 q.step(-5);const flushed=q.flush();await tick();q.step(-1);q.step(-5);assert.equal(q.state().currentHp,19);const mark=states.length;resolvers[0]({...initial,currentHp:25,revision:1});await tick();assert.deepEqual(calls,[{revision:0,currentHp:25,temporaryHp:0},{revision:1,currentHp:19,temporaryHp:0}]);assert.equal(q.state().currentHp,19);resolvers[1]({...initial,currentHp:19,revision:2});assert.equal(await flushed,true);assert.ok(states.slice(mark).every(n=>n===19));assert.equal(q.state().pending,false);q.dispose();
});
test('falha incerta não reenvia dano e recarrega o valor real do servidor',async()=>{
 const time=clock();let calls=0;const q=createHealthQueue({initial,...time,onChange:()=>{},reload:async()=>({...initial,currentHp:25,revision:1}),send:async()=>{calls++;throw new Error('Conexão perdida');}});
 q.step(-5);assert.equal(await q.flush(),false);assert.equal(calls,1);assert.equal(q.state().currentHp,25);assert.equal(q.state().pending,false);assert.match(q.state().error,/confirmar/);assert.equal(await q.recover(),true);assert.equal(await q.flush(),true);q.dispose();
});
test('falha ao conferir o estado bloqueia novos ajustes até recuperação explícita',async()=>{
 const time=clock();let canReload=false;const q=createHealthQueue({initial,...time,onChange:()=>{},reload:async()=>{if(!canReload)throw new Error('Offline');return initial;},send:async()=>{throw new Error('Offline');}});
 q.step(-5);assert.equal(await q.flush(),false);assert.equal(q.state().blocked,true);assert.equal(q.step(-1),false);canReload=true;await q.recover();assert.equal(q.state().blocked,false);assert.equal(q.state().currentHp,30);q.dispose();
});

test('botões de dano esgotam o escudo antes dos PV e enviam um estado final',async()=>{
 const time=clock(),calls=[];const q=createHealthQueue({initial:{...initial,temporaryHp:6},...time,onChange:()=>{},reload:async()=>initial,send:async b=>{calls.push(b);return {...initial,...b,revision:1};}});
 q.step(-5);assert.equal(q.state().currentHp,30);assert.equal(q.state().temporaryHp,1);q.step(-5);assert.equal(q.state().currentHp,26);assert.equal(q.state().temporaryHp,0);await q.flush();assert.deepEqual(calls,[{revision:0,currentHp:26,temporaryHp:0}]);q.dispose();
});
test('dano absorvido e cura não se anulam porque temporários não são regenerados',async()=>{
 const time=clock(),calls=[];const q=createHealthQueue({initial:{...initial,temporaryHp:5},...time,onChange:()=>{},reload:async()=>initial,send:async b=>{calls.push(b);return {...initial,...b,revision:1};}});
 q.step(-5);q.step(5);assert.equal(q.state().currentHp,35);assert.equal(q.state().temporaryHp,0);await q.flush();assert.deepEqual(calls,[{revision:0,currentHp:35,temporaryHp:0}]);q.dispose();
});
