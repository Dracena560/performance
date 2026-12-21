import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPdf,jobFilePath,readJobs,sectionsToText,sortJobs,textToSections,upsertJob } from '../lib/jobs';

const file={id:'3f2b8a52-5a0e-4c1e-9a53-0d6a3f0f8a11',name:'contrato.pdf',size:10,uploadedAt:'2026-12-21T10:00:00Z'};
test('contract terms survive the round trip through the editor',()=>{
 const sections=[{title:'Férias',items:[['Por ano','25 dias: 175 horas'],['','Livre']] as [string,string][]},{title:'Aviso prévio',items:[['Até 5 anos','4 semanas']] as [string,string][]}];
 assert.deepEqual(textToSections(sectionsToText(sections)),sections);
 assert.deepEqual(textToSections('Banda: X1'),[{title:'Detalhes',items:[['Banda','X1']]}]);
});
test('saving a job never changes its files, and current jobs come first',()=>{
 let jobs=readJobs([{id:'a',employer:'Empresa A',start:'2020-01-01',end:'2022-01-01',files:[file]}]);
 jobs=upsertJob(jobs,{id:'a',employer:'Empresa A Ltd',start:'2020-01-01',end:'2022-01-01',files:[]});
 assert.equal(jobs[0].files.length,1);assert.equal(jobs[0].employer,'Empresa A Ltd');
 jobs=upsertJob(jobs,{id:'b',employer:'Empresa B',start:'2019-01-01',files:[file]});
 assert.deepEqual(jobs[1].files,[]);assert.deepEqual(sortJobs(jobs).map(j=>j.id),['b','a']);
 assert.throws(()=>upsertJob(jobs,{id:'c',employer:' '}));
});
test('only PDFs are accepted and storage addresses come from valid ids',()=>{
 assert.equal(isPdf(new TextEncoder().encode('%PDF-1.7 x')),true);assert.equal(isPdf(new TextEncoder().encode('<html></html>')),false);
 assert.equal(jobFilePath('u',file.id),`u/trabalho/${file.id}.pdf`);assert.throws(()=>jobFilePath('u','../../x'));
});
