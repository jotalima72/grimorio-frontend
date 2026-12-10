export function resetTokenFromHash(hash=''){const query=new URLSearchParams(hash.replace(/^#/,''));const values=query.getAll('token');return values.length===1&&/^[a-f0-9]{64}$/.test(values[0])?values[0]:'';}
export function confirmationError(password,confirmation,touched){return touched&&password!==confirmation?'As senhas não coincidem.':'';}
