export function healthStatus(current,total) {
 if (!Number.isFinite(current)||!Number.isFinite(total)||total<=0) return {ratio:0,percent:0,tone:'empty',label:'Vida não configurada'};
 const ratio=Math.max(0,Math.min(1,current/total));
 return {ratio,percent:Math.round(ratio*100),tone:ratio>0.5?'healthy':ratio>0.25?'wounded':'critical',label:current<=0?'Sem pontos de vida':ratio>0.5?'Vida alta':ratio>0.25?'Vida reduzida':'Vida crítica'};
}

export function damagePreview(current,temporary,damage){if(!Number.isInteger(damage)||damage<1||damage>9999)return null;return {currentHp:Math.max(-9999,current-Math.max(0,damage-temporary)),temporaryHp:Math.max(0,temporary-damage)};}
