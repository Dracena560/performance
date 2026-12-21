import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passwordProblem } from '../lib/password';
test('a new password must be long enough, different and confirmed',()=>{
 assert.match(passwordProblem('','abcdefghij','abcdefghij'),/atual/);
 assert.match(passwordProblem('velha-senha','curta','curta'),/pelo menos 10/);
 assert.match(passwordProblem('velha-senha','é'.repeat(40),'é'.repeat(40)),/longa/);
 assert.match(passwordProblem('velha-senha','velha-senha','velha-senha'),/diferente/);
 assert.match(passwordProblem('velha-senha','nova-senha-1','nova-senha-2'),/confirmação/);
 assert.equal(passwordProblem('velha-senha','nova-senha-1','nova-senha-1'),'');
});
