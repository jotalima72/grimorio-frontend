const normalize=value=>(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const featureKinds=[{id:'class',name:'Classe'},{id:'subclass',name:'Subclasse'},{id:'species',name:'Espécie'},{id:'feat',name:'Talento'}];
export function featureSelections(selection){
 if(!selection)return [];
 return selection.groups.flatMap(group=>{
  if(group.when&&!(selection.values[group.when.group]||[]).some(v=>(typeof v==='object'?v?.id:v)===group.when.includes))return [];
  const raw=selection.values[group.id];let values=[];
  if(group.type==='text')values=raw?.trim()?[{id:group.id,name:raw}]:[];
  else if(group.type==='text-list')values=(raw||[]).map((name,index)=>({id:String(index),name}));
  else values=(raw||[]).map(value=>{const id=group.type==='repeat'?value.id:value,option=group.options?.find(o=>o.id===id);return option?{...option,detail:group.type==='repeat'?value.detail:null,spellId:group.type==='spells'?Number(id):null}:null;}).filter(Boolean);
  return values.length?[{id:group.id,name:group.label,values}]:[];
 });
}
export function characterFeatures({character,classData={},speciesData={},feats=[],choices={items:[]}}){
 const selections=new Map((choices.items||[]).map(item=>[`${item.kind}:${item.id}`,item]));
 const origin=kind=>kind==='class'?`Classe · ${character.class}`:kind==='subclass'?`Subclasse · ${classData.subclass?.name||character.subclassName||character.class}`:kind==='species'?`Espécie · ${speciesData.species?.name||'Personagem'}`:'Talento';
 const feature=(row,kind)=>({...row,key:`${kind}:${row.id}`,kind,level:row.level??row.minLevel??1,unlocked:row.unlocked!==false,origin:origin(kind),selection:selections.get(`${kind}:${row.id}`)});
 const rows=[...(classData.classFeatures||[]).filter(f=>!f.name.startsWith('Opções de ')).map(f=>feature(f,'class')),...(classData.features||[]).map(f=>({...feature(f,'subclass'),source:classData.subclass?.source,spells:/Magias|Conjuração/iu.test(f.name)?(classData.spells||[]).filter(s=>s.unlocked!==false):[]})),...(speciesData.features||[]).map(f=>({...feature(f,'species'),source:speciesData.species?.source})),...feats.map(f=>({...feature({...f,level:Math.max(f.acquiredLevel,f.minLevel||0),unlocked:f.active!==false},'feat'),feat:f}))];
 const keys=new Set(rows.map(row=>row.key));
 for(const item of choices.items||[])if(!keys.has(`${item.kind}:${item.id}`)&&featureSelections(item).length)rows.push(feature(item,item.kind));
 return rows.map(row=>({...row,selections:featureSelections(row.selection),chosen:row.choice?row.choice.options.filter(o=>row.choice.optionIds.includes(o.id)):[],searchText:normalize([row.name,row.origin,row.description,...(row.choice?.options.filter(o=>row.choice.optionIds.includes(o.id)).map(o=>o.name)||[]),...featureSelections(row.selection).flatMap(g=>g.values.map(v=>v.name))].join(' '))})).sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name,'pt-BR')||a.key.localeCompare(b.key));
}
export function filterFeatures(items,{name='',kind='',showFuture=false}={}){const query=normalize(name.trim());return items.filter(item=>(showFuture||item.unlocked)&&(!kind||item.kind===kind)&&(!query||item.searchText.includes(query)));}
