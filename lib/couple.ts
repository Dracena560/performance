import { z } from 'zod';
import { dateArea,datesSchema,type Deadline } from './life';
import { readDog } from './dog';
import { readPerson } from './person';
import { readSettings } from './settings';
import { defaultHealthProfile } from './health-profile-defaults';

/** Casal: what each one needs to know about the other, above all in an emergency. Both read and write everything here. */
const text=(max:number)=>z.string().trim().max(max).default('');
export const bloodTypes=['A+','A-','B+','B-','AB+','AB-','O+','O-'] as const;
const birth=z.string().refine(v=>v===''||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))),'Data inválida.').default('');
export const couplePersonSchema=z.object({
 fullName:text(200),birth,phone:text(60),blood:z.enum(['',...bloodTypes]).default(''),nhs:text(40),gp:text(300),insurance:text(500),
 emergency:text(5000),allergies:text(3000),conditions:text(5000),medicines:text(5000),surgeries:text(5000),family:text(5000),food:text(3000),donor:text(500),
 comfort:text(3000),sizes:text(1000),likes:text(3000),notes:text(5000),
});
export const coupleContactSchema=z.object({id:z.string().min(1).max(100),name:z.string().trim().min(1).max(200),relation:text(100),phone:text(60),notes:text(1000)});
export const coupleSharedSchema=z.object({contacts:z.array(coupleContactSchema).max(60).default([]),address:text(500),documents:text(3000),keys:text(2000),home:text(3000),money:text(3000),plan:text(5000),notes:text(5000)});
export const coupleSchema=z.object({felipe:couplePersonSchema.default({}),sara:couplePersonSchema.default({}),shared:coupleSharedSchema.default({})});
export type Couple=z.infer<typeof coupleSchema>;
export type CouplePerson=z.infer<typeof couplePersonSchema>;
export type CoupleShared=z.infer<typeof coupleSharedSchema>;
export type CoupleContact=z.infer<typeof coupleContactSchema>;
export type PartnerId='felipe'|'sara';
export const partners:[PartnerId,string][]=[['felipe','Felipe'],['sara','Sara']];

/** Short facts, then the longer texts in the order they matter in an emergency. */
export const factFields:[keyof CouplePerson,string,string][]=[['fullName','Nome completo','text'],['birth','Nascimento','date'],['phone','Telefone','tel'],['blood','Tipo sanguíneo','select'],['nhs','Número do NHS','text'],['gp','GP / médico','text'],['insurance','Plano ou seguro de saúde','text']];
export const careFields:[keyof CouplePerson,string,string][]=[
 ['emergency','O que fazer em uma emergência','Ex.: avisar o médico sobre…, levar o remédio…'],
 ['allergies','Alergias','Remédios, alimentos, picadas. Se não tiver, escreva “nenhuma conhecida”.'],
 ['conditions','Condições de saúde','Diagnósticos, crises, o que limita'],
 ['medicines','Remédios em uso','Nome, dose e horário'],
 ['surgeries','Cirurgias e internações','O que foi e quando'],
 ['family','Histórico familiar','Doenças de pais, avós e irmãos'],
 ['food','Alimentos que fazem mal',''],
 ['donor','Doação de órgãos e desejos médicos',''],
];
export const lifeFields:[keyof CouplePerson,string,string][]=[['comfort','O que ajuda quando não está bem','Ex.: silêncio, chá, ligar para alguém'],['sizes','Tamanhos','Roupa, calçado, anel'],['likes','Gostos e presentes',''],['notes','Outras informações','']];
export const sharedFields:[Exclude<keyof CoupleShared,'contacts'>,string,string][]=[['plan','Combinados para emergências','Quem avisar primeiro, para onde ir, quem fica com o Caju'],['address','Endereço de casa','Para informar à ambulância'],['documents','Onde estão os documentos','Passaportes, certidões, testamento'],['keys','Chaves e acessos','Quem tem cópia da chave. Não escreva senhas aqui.'],['home','Casa','Registro da água, quadro de luz, gás, alarme'],['money','Dinheiro e seguros','Seguro de vida, onde estão as contas. Não escreva senhas aqui.'],['notes','Outras informações do casal','Datas especiais, igreja, vizinhos']];
/** The essentials someone would be asked for; the page says which are still empty. */
export const essentials:(keyof CouplePerson)[]=['birth','phone','blood','allergies','conditions','medicines','gp'];

export function readCouple(value:unknown):Couple{const parsed=coupleSchema.safeParse(value??{});return parsed.success?parsed.data:coupleSchema.parse({});}
/** Saves one card only, so what the other person saved meanwhile stays. */
export function writeCouplePart(stored:unknown,part:unknown,value:unknown):Couple{
 const key=z.enum(['felipe','sara','shared']).parse(part);
 return coupleSchema.parse({...coupleSchema.parse(stored??{}),[key]:key==='shared'?coupleSharedSchema.parse(value):couplePersonSchema.parse(value)});
}

const healthOrder=['Condição e histórico','Medicamentos','Sensibilidades digestivas','Identificação de saúde','Suplementos','Histórico familiar relevante'];
const rank=(title:string)=>{const i=healthOrder.indexOf(title);return i<0?healthOrder.length:i;};
/** Everything Casal shows: what was written there plus what the site already knows (health profile, own details, Caju, car). Takes the full stored profile. */
export function coupleInfo(profile:Record<string,any>){
 const couple=readCouple(profile.personal_couple),me=readPerson(profile.personal_me),settings=readSettings(profile.personal_settings);
 const base:Record<string,unknown>=profile.personal_health_initialized?{}:defaultHealthProfile;
 const health=Object.entries({...base,...Object.fromEntries(Object.entries(profile).filter(([key])=>!key.startsWith('personal_')))}).filter((row):row is [string,string]=>typeof row[1]==='string'&&!!row[1].trim()).sort((a,b)=>rank(a[0])-rank(b[0]));
 const cards:unknown[]=Array.isArray(profile.personal_health_display?.cards)?profile.personal_health_display.cards:[];
 const card=cards.find(c=>Array.isArray(c)&&/tipo sangu/i.test(String(c[0]))) as string[]|undefined;
 const found=/\b(AB|A|B|O)\s?([+−-])/.exec(String(card?.[1]??''))??/sangu[ií]neo:?\s+(AB|A|B|O)\s?([+−-])/i.exec(health.map(([,v])=>v).join('\n'));
 const known:Partial<CouplePerson>={fullName:me.fullName,birth:me.birth,phone:me.phone,blood:found?`${found[1].toUpperCase()}${found[2]==='+'?'+':'-'}` as CouplePerson['blood']:''};
 const has=(title:string)=>health.some(([t])=>t===title);
 const routine=settings.routines.filter(r=>r.items.length).map(r=>[r.name,r.items.join(', ')] as [string,string]);
 const parsed=datesSchema.safeParse(profile.personal_dates??[]);
 const documents=(parsed.success?parsed.data:[]).filter(d=>dateArea(d)==='pessoal').map(({id,name,number,date}:Deadline)=>({id,name,number,date}));
 const felipe={known,health,routines:routine,medicines:settings.medicines.map(m=>[m.name,m.composition] as [string,string]),documents,
  // Already answered by the health profile, so not reported as missing.
  covered:[...Object.entries(known).filter(([,v])=>v).map(([k])=>k),...(has('Condição e histórico')?['conditions']:[]),...(has('Medicamentos')?['medicines']:[])]};
 const contacts=[...couple.shared.contacts,...(me.emergencyName||me.emergencyPhone?[{id:'cadastro',name:me.emergencyName||'Contato de emergência',relation:'Contato de emergência do Felipe',phone:me.emergencyPhone,notes:''}]:[])];
 const dog=readDog(profile.personal_dog),car=profile.personal_car??{},cover=car.extra?.insurance??{};
 const line=(...parts:unknown[])=>parts.filter(Boolean).join(' · ');
 const useful=([
  [`Veterinário do ${dog.name}`,line(dog.vet.name,dog.vet.address),dog.vet.phone],
  [`Emergência do ${dog.name}`,dog.vet.emergency,''],
  [`Seguro do ${dog.name}`,line(dog.insurance.provider,dog.insurance.policy),dog.insurance.phone],
  [`Microchip do ${dog.name}`,dog.microchip,''],
  ['Carro',line(car.model,car.registration),''],
  ['Seguro do carro',line(cover.provider,cover.policy),''],
  ['Socorro na estrada',String(cover.breakdown??''),''],
 ] as [string,string,string][]).filter(([,detail,phone])=>detail||phone);
 return {couple,felipe,contacts,address:couple.shared.address||me.address,useful};
}
export type CoupleInfo=ReturnType<typeof coupleInfo>;
/** Card values with the site's own data filling what is still empty. */
export const partnerFacts=(info:CoupleInfo,id:PartnerId):CouplePerson=>{const own=info.couple[id];return id==='sara'?own:{...own,...Object.fromEntries(Object.entries(info.felipe.known).filter(([key,value])=>value&&!own[key as keyof CouplePerson]))};};
export const missingFacts=(info:CoupleInfo,id:PartnerId)=>{const facts=partnerFacts(info,id),covered:string[]=id==='felipe'?info.felipe.covered:[];return essentials.filter(key=>!facts[key]&&!covered.includes(key));};
export function ageOn(birth:string,today:string){if(!birth)return null;const age=Number(today.slice(0,4))-Number(birth.slice(0,4))-(today.slice(5)<birth.slice(5)?1:0);return age>=0&&age<130?age:null;}
