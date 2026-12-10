import test from 'node:test';
import assert from 'node:assert/strict';
import {resetTokenFromHash,confirmationError} from '../src/lib/password-reset.js';
test('link aceita apenas um token completo e confirmação exige senhas iguais',()=>{const token='a'.repeat(64);assert.equal(resetTokenFromHash('#token='+token),token);for(const hash of ['', '#token=bad','#token='+token+'&token='+token])assert.equal(resetTokenFromHash(hash),'');assert.equal(confirmationError('Senha123','Senha456',true),'As senhas não coincidem.');assert.equal(confirmationError('Senha123','Senha123',true),'');assert.equal(confirmationError('a','b',false),'');});
