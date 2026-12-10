// Valida a edição inteira antes de converter: não transforma expoentes,
// decimais ou uma colagem longa em outro valor de vida/defesa.
export function integerDraft(raw,{digits,min,max}){
 const signed=Number(min)<0;
 if(!new RegExp(`^${signed?'-?':''}[0-9]{0,${digits}}$`).test(raw))return {accepted:false};
 const value=raw===''||raw==='-'?raw:Number(raw);
 let error='';
 if(raw==='-')error='Informe um número inteiro.';
 else if(raw!==''&&min!==undefined&&value<Number(min))error=`O valor mínimo é ${min}.`;
 else if(raw!==''&&max!==undefined&&value>Number(max))error=`O valor máximo é ${max}.`;
 return {accepted:true,value,error};
}
