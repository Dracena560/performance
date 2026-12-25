import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,readdirSync,statSync } from 'node:fs';
import { join } from 'node:path';
import { canUseResource,canUseTool,moduleIds,ownerAccess,resourceModule,sectionModule,suggestedModules,toolModule,userAccess,type Access,type ModuleId } from '../lib/access';
import { isPersonalSection,mergeSettings,readDates,readMe,scopeProfile,writeDates,writeDatesIn,writeSection } from '../lib/scope';
import { datesOfArea } from '../lib/life';
import { readDog } from '../lib/dog';
import { homeDashboard,upcomingDates } from '../lib/home';
import { issueAccessToken } from '../lib/mcp-oauth';
import { callTool,toolList,toolsFor } from '../lib/mcp-tools';
import { createProblem,peopleFrom } from '../lib/people';
import { readSettings,defaultSettings } from '../lib/settings';
import { resources } from '../lib/site-crud';

const OWNER='11111111-1111-4111-8111-111111111111',GUEST='22222222-2222-4222-8222-222222222222',STRANGER='33333333-3333-4333-8333-333333333333';
const guest=(...modules:ModuleId[]):Access=>({owner:false,id:GUEST,name:'Ana',modules});

test('every resource, section and tool belongs to a module',()=>{
 for(const [name,config] of Object.entries(resources) as [string,{key?:string}][]){assert.ok(resourceModule[name],name);if(config.key&&isPersonalSection(config.key))assert.equal(resourceModule[name],'any',name);else if(config.key?.startsWith('personal_'))assert.equal(sectionModule[config.key],resourceModule[name],name);}
 for(const tool of toolList)assert.ok(toolModule[tool.name],tool.name);
});
test('a login the owner did not authorise gets nothing',()=>{
 assert.equal(userAccess({id:OWNER},OWNER,'site').owner,true);
 for(const app_metadata of [undefined,{},{panel:null},{panel:'x'},{panel:{site:'diario'}},{panel:{site:['nope']}}])assert.deepEqual(userAccess({id:STRANGER,app_metadata},OWNER,'site').modules,[]);
 const user={id:GUEST,app_metadata:{panel:{name:'Ana',site:['tenis','caju'],mcp:['caju'],version:4}}};
 assert.deepEqual(userAccess(user,OWNER,'site').modules,['tenis','caju']);assert.deepEqual(userAccess(user,OWNER,'mcp').modules,['caju']);
 assert.equal(canUseTool(guest(),'estrutura_do_site'),false);assert.equal(canUseTool(guest(...moduleIds),'ferramenta_nova'),false);assert.equal(canUseResource(guest(...moduleIds),'constructor'),false);
});
test('grants saved before the areas were split keep working',()=>{
 const old=(modules:string[],version?:number)=>userAccess({id:GUEST,app_metadata:{panel:{name:'Ana',site:modules,mcp:[],version}}},OWNER,'site').modules;
 assert.deepEqual(old(['saude','agenda','documentos','trabalho','configuracoes']),['saude','casal','receitas','trabalho','trabalho_sara']);
 assert.deepEqual(old(['agenda','caju'],2),['caju','casal','receitas','agenda']);assert.deepEqual(old(['agenda','caju'],3),['caju','receitas','agenda'],'Casal switched off stays off');assert.deepEqual(old(['agenda','caju'],4),['caju','agenda'],'switched off stays off');assert.deepEqual(old([]),[]);
});
test('everything except the journal and the agenda is suggested for a new person',()=>{
 assert.deepEqual(moduleIds.filter(id=>!(suggestedModules as ModuleId[]).includes(id)).sort(),['agenda','diario']);
 const names=toolsFor(guest(...suggestedModules)).map(t=>t.name);
 assert.deepEqual(toolList.map(t=>t.name).filter(n=>!names.includes(n)).sort(),['apagar_entrada_diario','consultar_calendario','consultar_diario','escrever_diario','excluir_eventos_calendario','salvar_eventos_calendario']);
});
const profile={peso:'80',personal_finance:{rows:[{id:'r',item:'Aluguel',value:999,type:'Fixo',day:1}]},personal_jobs:[{id:'j'}],personal_dog:{name:'Rex'},personal_car:{model:'Fusca',insuranceExpiry:'2027-01-02'},personal_dates:[{id:'d',name:'Passaporte',kind:'Documento',date:'2027-01-03'}],personal_new_thing:1,personal_sodium_date_2026_01_01:1,personal_settings:{journal:{topics:['Segredo']},calendar:{feedToken:'token-secreto'},finance:{emergencyMonths:9}}};
test('the profile keeps only the allowed sections',()=>{
 assert.equal(scopeProfile(profile,ownerAccess),profile);
 const some=scopeProfile(profile,guest('caju','agenda'));
 assert.equal(some.personal_dog.name,'Rex');assert.deepEqual(some.personal_finance.rows,[]);
 for(const key of ['peso','personal_jobs','personal_car','personal_new_thing','personal_sodium_date_2026_01_01'])assert.equal(key in some,false,key);
 assert.deepEqual(some.personal_dates,[]);
 const text=JSON.stringify(scopeProfile(profile,guest(...suggestedModules)));assert.doesNotMatch(text,/Segredo|token-secreto|personal_new_thing/);
 assert.equal(readDog(scopeProfile(profile,guest('tenis')).personal_dog).microchip,'');
 const home=homeDashboard(some,'2026-12-25');assert.equal(home.car.model,'');assert.equal(home.agenda.some(a=>/Seguro|Passaporte/.test(a.title)),false);assert.equal(home.finance.debits.length,0);
});
test('a guest saving settings cannot touch the other parts',()=>{
 const next={...readSettings(undefined),journal:{topics:[]},finance:{...defaultSettings.finance,emergencyMonths:1},dog:{careWindowDays:60,lowStock:1}};
 const saved=mergeSettings(profile.personal_settings,next,guest('caju'));
 assert.deepEqual(saved.journal.topics,['Segredo']);assert.equal(saved.calendar.feedToken,'token-secreto');assert.equal(saved.finance.emergencyMonths,9);assert.equal(saved.dog.careWindowDays,60);
});
test('documents and own details stay with whom they belong to',()=>{
 const doc=(id:string,name:string,extra={})=>({id,name,kind:'Outro' as const,number:'',issued:'',date:'2027-01-03',url:'',notes:'',...extra});
 const base:Record<string,any>={personal_dates:[doc('p','Passaporte Felipe'),doc('m','MOT Eclipse'),doc('v','Visto',{area:'pessoal'})],personal_me:{fullName:'Dono'}},ana=guest('carro'),bia:Access={...guest('carro'),id:STRANGER};
 assert.deepEqual(readDates(base,ana).map(d=>d.id),['m'],'only the allowed areas');
 let next=writeDates(base,ana,[...readDates(base,ana),doc('a','Passaporte Ana',{area:'pessoal'})]);
 assert.deepEqual(readDates(next,ownerAccess).map(d=>d.id).sort(),['m','p','v'],'the owner keeps everything and does not receive hers');
 assert.deepEqual(readDates(next,ana).map(d=>d.id).sort(),['a','m']);assert.deepEqual(readDates(next,bia).map(d=>d.id),['m']);
 assert.throws(()=>writeDates(next,ana,[doc('x','Garantia',{area:'financeiro'})]),/não tem acesso/);assert.throws(()=>writeDates(next,ana,[doc('p','Troca',{area:'carro'})]),/Já existe/);
 next=writeDatesIn(next,ana,'carro',[]);assert.deepEqual(readDates(next,ownerAccess).map(d=>d.id).sort(),['p','v']);assert.deepEqual(readDates(next,ana).map(d=>d.id),['a']);
 next=writeSection(next,'personal_me',{fullName:'Ana'},ana);assert.equal(readMe(next,ana).fullName,'Ana');assert.equal(readMe(next,ownerAccess).fullName,'Dono');assert.equal(readMe(next,bia).fullName,'');
 assert.equal('personal_people' in scopeProfile(next,ownerAccess),false);const seen=scopeProfile(next,ana);assert.equal(seen.personal_me.fullName,'Ana');assert.deepEqual(datesOfArea(seen.personal_dates,'pessoal').map(d=>d.id),['a']);
 assert.deepEqual(upcomingDates(seen,'2026-12-25').dates.map(d=>[d.name,d.area]),[['Passaporte Ana','pessoal']]);
});
test('only authorised logins are listed as people',()=>{
 assert.deepEqual(peopleFrom([{id:OWNER,app_metadata:{panel:{name:'Dono',site:[],mcp:[]}}},{id:STRANGER,email:'x@example.com'},{id:GUEST,email:'ana@example.com',app_metadata:{panel:{name:'Ana',site:['caju'],mcp:[]}}}],OWNER).map(p=>p.id),[GUEST]);
});
test('a refused login says why',()=>{
 assert.match(createProblem({code:'email_exists',status:422}),/Já existe/);
 assert.match(createProblem({code:'unexpected_failure',status:500,message:'Database error creating new user'}),/banco de dados.*Database error creating new user.*unexpected_failure/);
 assert.match(createProblem({status:403,message:'User not allowed'}),/User not allowed · 403/);
});

const files=(dir:string):string[]=>readdirSync(dir).flatMap(f=>{const p=join(dir,f);return statSync(p).isDirectory()?files(p):[p];});
test('every private page and server action checks access on the server',()=>{
 for(const file of files('app/(private)').filter(f=>f.endsWith('page.tsx'))){const code=readFileSync(file,'utf8');assert.match(code,/require(Module|Viewer)\(|await loadData\(|Page\(\)\{redirect\(/,file);}
 const code=readFileSync('app/actions.ts','utf8');
 for(const part of code.split(/^(?=export async function )/m).slice(1)){const name=/function (\w+)/.exec(part)![1];if(['login','logout'].includes(name))continue;assert.match(part,/context\('|allowOwner\(\)|allowAny\(\)|mergeProfileSection\(/,name);}
 assert.doesNotMatch(code,/context\(\)/);
 for(const part of readFileSync('app/people-actions.ts','utf8').split(/^(?=export async function )/m).slice(1))assert.match(part,/return run\(/);
});

// The real MCP route against a stubbed Supabase.
async function mcp(sub:string,method:string,params?:unknown){
 const {POST}=await import('../app/api/mcp/route');
 const response=await POST(new Request('https://panel.test/api/mcp',{method:'POST',headers:{authorization:`Bearer ${issueAccessToken(sub).accessToken}`},body:JSON.stringify({id:1,method,params})}));
 return {status:response.status,body:response.status===200?await response.json():null};
}
test('the MCP route answers each person with their own permissions',async()=>{
 Object.assign(process.env,{HEALTH_GPT_USER_ID:OWNER,HEALTH_GPT_ACTION_KEY:'test-key',SUPABASE_SERVICE_ROLE_KEY:'test',NEXT_PUBLIC_SUPABASE_URL:'https://db.test',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'test'});
 const original=globalThis.fetch,seen:string[]=[];let modules:ModuleId[]=['caju','agenda'];
 globalThis.fetch=(async(input:any)=>{const url=String(input?.url??input);seen.push(url);const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
  if(url.includes('/auth/v1/admin/users/'))return url.includes(GUEST)?json({id:GUEST,app_metadata:{panel:{name:'Ana',site:[],mcp:modules,version:4}}}):json({id:STRANGER,app_metadata:{}});
  if(url.includes('/rest/v1/health_profiles'))return json([{profile}]);
  return json([]);}) as typeof fetch;
 const call=(sub:string,name:string,args={})=>mcp(sub,'tools/call',{name,arguments:args});
 try{
  assert.equal((await mcp(STRANGER,'tools/list')).status,401);
  assert.equal((await mcp(OWNER,'tools/list')).body.result.tools.length,toolList.length);
  const tools=(await mcp(GUEST,'tools/list')).body.result.tools.map((t:any)=>t.name);assert.ok(tools.includes('consultar_caju'));assert.ok(!tools.includes('consultar_diario'));assert.ok(!tools.includes('previsao_financeira'));
  assert.match((await mcp(GUEST,'initialize')).body.result.instructions,/Ana[^]*Caju/);
  seen.length=0;
  for(const [name,args] of [['consultar_diario',{}],['consultar_dados_site',{resource:'diario'}],['consultar_dados_site',{resource:'trabalho'}],['excluir_dados_site',{resource:'diario',id:GUEST}],['editar_item',{collection:'registro',id:GUEST}]] as const){const r=await call(GUEST,name,args);assert.equal(r.body.result.isError,true,name);assert.match(r.body.result.content[0].text,/não tem acesso/);}
  const batch=(await callTool('registrar_varios',{operations:[{tool:'escrever_diario',arguments:{title:'x'}}]},guest('caju')) as any).structuredContent;assert.equal(batch.done,0);assert.match(batch.results[0].error,/não tem acesso/);
  assert.equal(seen.some(url=>url.includes('/rest/')),false,'a denied call never reaches the data');
  assert.equal((await call(GUEST,'consultar_caju')).body.result.structuredContent.dog.name,'Rex');
  const calendar=(await call(GUEST,'consultar_calendario',{date_from:'2027-01-01',date_to:'2027-01-31'})).body.result.structuredContent;assert.deepEqual(calendar.site_dates.filter((e:any)=>/Seguro|Passaporte/.test(e.title)),[]);
  assert.doesNotMatch(JSON.stringify((await call(GUEST,'consultar_dados_site',{resource:'configuracoes'})).body),/Segredo|token-secreto/);
  const structure=(await call(GUEST,'estrutura_do_site')).body.result.structuredContent.resources.map((r:any)=>r.resource);assert.deepEqual(structure.sort(),['caju','calendario','configuracoes','documentos_datas','meu_cadastro','preferencias']);
  modules=[];assert.equal((await mcp(GUEST,'tools/list')).status,401,'taking access away is immediate');
 }finally{globalThis.fetch=original;}
});
