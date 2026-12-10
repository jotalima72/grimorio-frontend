import test from 'node:test';
import assert from 'node:assert/strict';
import {characterFeatures,filterFeatures,featureSelections} from '../src/lib/character-features.js';
const character={class:'Guerreiro',subclassName:'Campeão'};
test('uma lista preserva origens, IDs e repetições por nível sem alterar os dados',()=>{
 const data={character,classData:{classFeatures:[{id:1,name:'Aumento no Valor de Atributo',level:4,description:'Texto intacto.',unlocked:true},{id:2,name:'Aumento no Valor de Atributo',level:8,unlocked:false},{id:3,name:'Opções de Invocações Místicas',level:1}],subclass:{name:'Campeão',source:'Livro'},features:[{id:1,name:'Crítico Aprimorado',level:3,unlocked:true}]},speciesData:{species:{name:'Humano',source:'Livro'},features:[{id:1,name:'Hábil',minLevel:1,unlocked:true}]},feats:[{id:1,name:'Conjurador Ritualista',description:'Ritual Rápido. Texto do talento.',acquiredLevel:4,active:true}],choices:{items:[]}};
 const before=JSON.stringify(data),rows=characterFeatures(data);assert.equal(rows.length,5);assert.equal(new Set(rows.map(r=>r.key)).size,5);assert.equal(rows.filter(r=>r.name==='Aumento no Valor de Atributo').length,2);assert.ok(rows.find(r=>r.kind==='species').origin.includes('Humano'));assert.ok(rows.find(r=>r.kind==='subclass').origin.includes('Campeão'));assert.equal(filterFeatures(rows).length,4);assert.equal(filterFeatures(rows,{showFuture:true}).length,5);assert.equal(filterFeatures(rows,{name:'ritual rapido',kind:'feat'}).length,1);assert.equal(JSON.stringify(data),before);
});
test('escolhas dependentes, textos abertos e magias ficam vinculados à característica',()=>{
 const selection={groups:[{id:'order',label:'Ordem',type:'select',options:[{id:'x',name:'Xamã'}]},{id:'magic',label:'Truque',type:'spells',when:{group:'order',includes:'x'},options:[{id:'7',name:'Luz'}]},{id:'details',label:'Detalhes',type:'text'}],values:{order:['x'],magic:['7'],details:'Escolha aberta, sem alterar texto.'}};
 assert.equal(featureSelections(selection)[1].values[0].spellId,7);assert.equal(featureSelections(selection)[2].values[0].name,selection.values.details);assert.equal(featureSelections({...selection,values:{...selection.values,order:[]}}).some(g=>g.id==='magic'),false);
 const data={character,choices:{items:[{id:100001,kind:'class',name:'Traços básicos',description:'Fonte',level:1,...selection}]}};const rows=characterFeatures(data);assert.equal(rows.length,1);assert.equal(rows[0].selections.length,3);
});
test('manobras e estilos selecionados continuam disponíveis na mesma linha do poder',()=>{
 const choice={type:'fighting-style',optionIds:['defensive'],options:[{id:'defensive',name:'Defensivo',description:'Bônus.'},{id:'archery',name:'Arquearia'}]};const rows=characterFeatures({character,classData:{classFeatures:[{id:1,name:'Estilo de Luta',level:1,choice}]}});assert.deepEqual(rows[0].chosen.map(o=>o.name),['Defensivo']);assert.equal(filterFeatures(rows,{name:'defensivo'}).length,1);assert.equal(filterFeatures(rows,{kind:'species'}).length,0);
});
