import test from 'node:test';
import assert from 'node:assert/strict';
import { ageOn,coupleInfo,missingFacts,partnerFacts,readCouple,writeCouplePart } from '../lib/couple';
import { canUseResource,canUseTool,type Access } from '../lib/access';
import { scopeProfile } from '../lib/scope';

const profile={personal_health_initialized:true,'Objetivo':'Correr','Condição e histórico':'Asma','Identificação de saúde':'Tipo sanguíneo AB−. Altura 1,70 m.',personal_me:{fullName:'Pessoa Teste',phone:'+44 1',address:'Rua 1',emergencyName:'Mãe',emergencyPhone:'+55 2'},
 personal_dates:[{id:'p',name:'Passaporte',kind:'Passaporte',number:'X1',issued:'',date:'2030-01-01',url:'',notes:''},{id:'m',name:'MOT',kind:'Outro',number:'',issued:'',date:'2027-01-01',url:'',notes:''}]};
test('Casal gathers what the site already knows, without copies',()=>{
 const info=coupleInfo(profile),felipe=partnerFacts(info,'felipe');
 assert.deepEqual(info.felipe.health.map(([t])=>t),['Condição e histórico','Identificação de saúde','Objetivo'],'most relevant first, nothing left out');
 assert.equal(felipe.blood,'AB-');assert.equal(felipe.fullName,'Pessoa Teste');assert.equal(info.address,'Rua 1');assert.equal(info.contacts[0].phone,'+55 2');
 assert.deepEqual(info.felipe.documents.map(d=>d.id),['p']);
 assert.deepEqual(missingFacts(info,'felipe'),['birth','allergies','medicines','gp']);assert.equal(missingFacts(info,'sara').length,7);
 const own=coupleInfo({...profile,personal_couple:{felipe:{blood:'O+'}}});assert.equal(partnerFacts(own,'felipe').blood,'O+','what is written in Casal wins');
});
test('saving one card keeps the others and refuses bad data',()=>{
 let couple=writeCouplePart(undefined,'sara',{allergies:'Penicilina'});couple=writeCouplePart(couple,'felipe',{gp:'GP'});
 assert.equal(couple.sara.allergies,'Penicilina');assert.equal(couple.felipe.gp,'GP');
 assert.throws(()=>writeCouplePart(couple,'outro',{}));assert.throws(()=>writeCouplePart(couple,'sara',{birth:'2026-99-99'}));assert.throws(()=>writeCouplePart({sara:{blood:'Z'}},'felipe',{}),'never overwrites what it cannot read');
 assert.equal(readCouple('x').sara.allergies,'');assert.equal(ageOn('1990-12-26','2026-12-25'),35);
});
test('only who has Casal reads it',()=>{
 const guest=(...modules:Access['modules']):Access=>({owner:false,id:'g',name:'Ana',modules}),stored={...profile,personal_couple:{sara:{notes:'x'}}};
 assert.ok('personal_couple' in scopeProfile(stored,guest('casal')));assert.equal('personal_couple' in scopeProfile(stored,guest('caju')),false);
 assert.ok(canUseTool(guest('casal'),'consultar_casal')&&canUseResource(guest('casal'),'casal'));assert.equal(canUseTool(guest('caju'),'consultar_casal'),false);
});
