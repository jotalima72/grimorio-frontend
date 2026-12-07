export const featCategories=[{id:'origin',name:'Origem'},{id:'general',name:'Geral'},{id:'fighting',name:'Estilo de Luta'},{id:'epic',name:'Dádiva Épica'}];
export const featCategory=id=>featCategories.find(c=>c.id===id)?.name||id;
