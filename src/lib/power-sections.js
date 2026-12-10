export function powerSections(text=''){
 const words='(?:[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][\\p{L}’–-]*|de|da|do|das|dos|e|em|no|na|nos|nas|com|sem|por|a|à|às|ao|para)';
 const pattern=new RegExp('(?:^|\\n)('+words+'(?:[ \\t]+'+words+'){0,8})\\.[ \\t]+','gu');
 const matches=[...text.matchAll(pattern)].filter(m=>m[1].length<=70);
 if(!matches.length)return {intro:text,sections:[]};
 return {intro:text.slice(0,matches[0].index).trim(),sections:matches.map((m,i)=>({name:m[1],text:text.slice(m.index+m[0].length,matches[i+1]?.index??text.length).trim()}))};
}
