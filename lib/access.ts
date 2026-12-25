import { defaultSettings,readSettings,type Settings } from './settings';

/**
 * Who may see and change what. The owner has everything; a guest only the modules the owner ticked, with one list for
 * the site and another for the guest's own AI (MCP). A module gives reading and writing. Anything not mapped here is denied.
 */
export const modules=[
 ['saude','Saúde','Alimentação, água, sono, exercícios, exames, registros, metas e perfil de saúde'],
 ['financeiro','Financeiro','Orçamento, contas, cartão, contas bancárias, investimentos e bens'],
 ['tenis','Tênis','Partidas, perfil, agenda de jogos e liga'],
 ['caju','Caju','Ficha, comida, passeios e cuidados'],
 ['agenda','Agenda','O calendário da tela Hoje'],
 ['carro','Carro','Documentos, financiamento e manutenção'],
 ['viagens','Viagens','Lugares visitados e notas'],
 ['documentos','Documentos e preferências','Vencimentos de documentos e preferências pessoais'],
 ['trabalho','Trabalho','Contratos, salário e PDFs'],
 ['configuracoes','Configurações','Opções do painel, só das áreas liberadas'],
 ['diario','Diário','O diário de vida'],
] as const;
export type ModuleId=(typeof modules)[number][0];
export const moduleIds=modules.map(([id])=>id) as ModuleId[];
export type Channel='site'|'mcp';
/** What the owner stored for a guest, in the login's app_metadata (only the server can write it). */
export type Grant={name:string;site:ModuleId[];mcp:ModuleId[]};
export type Access={owner:boolean;name:string;modules:ModuleId[]};
export const ownerAccess:Access={owner:true,name:'',modules:moduleIds};
/** Suggested for a new person: everything except the journal. */
export const suggestedModules=moduleIds.filter(id=>id!=='diario');

const cleanModules=(value:unknown)=>Array.isArray(value)?moduleIds.filter(id=>value.includes(id)):[];
export function readGrant(metadata:unknown):Grant|null{
 const raw=(metadata as {panel?:unknown}|null|undefined)?.panel as {name?:unknown;site?:unknown;mcp?:unknown}|undefined;
 if(!raw||typeof raw!=='object')return null;
 return {name:typeof raw.name==='string'?raw.name.slice(0,60):'',site:cleanModules(raw.site),mcp:cleanModules(raw.mcp)};
}
/** Access of a login in one channel. A login the owner never authorised gets nothing. */
export function userAccess(user:{id:string;app_metadata?:unknown},ownerId:string|undefined,channel:Channel):Access{
 if(!ownerId||user.id===ownerId)return ownerAccess;
 const grant=readGrant(user.app_metadata);
 return {owner:false,name:grant?.name??'',modules:grant?.[channel]??[]};
}
export const can=(access:Access,...any:ModuleId[])=>access.owner||any.some(id=>access.modules.includes(id));
export const denied='Você não tem acesso a esta área. Peça ao dono do painel para liberar.';

/** Profile section → module. */
export const sectionModule:Record<string,ModuleId>={
 personal_tennis:'tenis',personal_tennis_league:'tenis',
 personal_finance:'financeiro',personal_credit_card:'financeiro',personal_investments:'financeiro',personal_holdings:'financeiro',personal_assets:'financeiro',personal_bank_accounts:'financeiro',personal_bills:'financeiro',
 personal_exams:'saude',personal_health_display:'saude',personal_food_units:'saude',personal_health_initialized:'saude',
 personal_dog:'caju',personal_calendar:'agenda',personal_car:'carro',personal_trips:'viagens',personal_dates:'documentos',personal_preferences:'documentos',personal_jobs:'trabalho',personal_settings:'configuracoes',
};
/** Free health fields have no prefix; day and day-type limits (sodium, sugar, caffeine) belong to the targets. */
const moduleOfKey=(key:string):ModuleId|undefined=>!key.startsWith('personal_')||/^personal_[a-z_]+_(date|type)_/.test(key)?'saude':sectionModule[key];

/** Generic MCP resource → module. */
export const resourceModule:Record<string,ModuleId>={
 perfil_tenis:'tenis',liga_tenis:'tenis',carteira:'financeiro',financeiro:'financeiro',cartao_credito:'financeiro',investimentos:'financeiro',contas:'financeiro',contas_bancarias:'financeiro',bens:'financeiro',
 configuracoes:'configuracoes',caju:'caju',carro:'carro',viagens:'viagens',calendario:'agenda',documentos_datas:'documentos',preferencias:'documentos',trabalho:'trabalho',diario:'diario',
 exames:'saude',perfil_saude:'saude',resumo_perfil:'saude',eventos:'saude',registros:'saude',dias_metas:'saude',modelos_metas:'saude',agenda:'saude',alimentos:'saude',refeicoes_salvas:'saude',medidas_alimentos:'saude',rascunho_checkin:'saude',
};
/** MCP tool → module; 'any' tools check each resource or inner tool themselves. */
export const toolModule:Record<string,ModuleId|'any'>={
 estrutura_do_site:'any',consultar_dados_site:'any',adicionar_dados_site:'any',editar_dados_site:'any',excluir_dados_site:'any',registrar_varios:'any',
 registrar_diario:'saude',registrar_agua:'saude',registrar_checkin:'saude',registrar_refeicao:'saude',registrar_sono:'saude',registrar_exercicio:'saude',registrar_fezes:'saude',registrar_suplementos:'saude',consultar_resumo_diario:'saude',meu_dia:'saude',planejar_semana:'saude',consultar_itens:'saude',editar_item:'saude',excluir_item:'saude',registrar_exame:'saude',consultar_exames:'saude',
 registrar_saldo_conta:'financeiro',registrar_cartao_credito:'financeiro',previsao_financeira:'financeiro',registrar_compra_ativo:'financeiro',consultar_carteira:'financeiro',consultar_investimentos:'financeiro',registrar_investimentos:'financeiro',
 consultar_calendario:'agenda',salvar_eventos_calendario:'agenda',excluir_eventos_calendario:'agenda',
 registrar_tenis:'tenis',registrar_resultado_liga:'tenis',salvar_jogador_liga:'tenis',remover_jogador_tenis:'tenis',consultar_programacao_tenis:'tenis',salvar_partida_agendada:'tenis',remover_partida_agendada:'tenis',criar_temporada_liga:'tenis',adicionar_imagem_liga:'tenis',consultar_liga:'tenis',
 registrar_caju:'caju',consultar_caju:'caju',registrar_comida_caju:'caju',registrar_atividade_caju:'caju',salvar_racao_caju:'caju',
 escrever_diario:'diario',consultar_diario:'diario',apagar_entrada_diario:'diario',
};
const own=<T,>(map:Record<string,T>,key:string)=>Object.hasOwn(map,key)?map[key]:undefined;
export function canUseTool(access:Access,name:string){if(access.owner)return true;const module=own(toolModule,name);return module==='any'?access.modules.length>0:!!module&&can(access,module);}
export function canUseResource(access:Access,name:unknown){if(access.owner)return true;const module=typeof name==='string'?own(resourceModule,name):undefined;return !!module&&can(access,module);}

/** Part of the settings → module. The calendar part holds secret links, so only the owner sees or changes it. */
const settingsModule:Record<keyof Settings,ModuleId|'owner'>={profile:'configuracoes',menu:'configuracoes',reminders:'configuracoes',diary:'saude',routines:'saude',medicines:'saude',water:'saude',day:'saude',training:'saude',finance:'financeiro',dog:'caju',journal:'diario',calendar:'owner'};
const settingsAllowed=(access:Access,part:keyof Settings)=>{const module=settingsModule[part];return access.owner||(!!module&&module!=='owner'&&can(access,module));};
/** Name, menu and reminder rules are needed to draw any screen, so everyone reads them. */
const settingsReadable=(access:Access,part:keyof Settings)=>settingsModule[part]==='configuracoes'||settingsAllowed(access,part);
export function scopeSettings(settings:Settings,access:Access):Settings{
 if(access.owner)return settings;
 return Object.fromEntries((Object.keys(settings) as (keyof Settings)[]).map(part=>[part,settingsReadable(access,part)?settings[part]:part==='journal'?{topics:[]}:defaultSettings[part]])) as Settings;
}
/** Settings to store after a guest saved: parts they may not change keep the stored value. */
export function mergeSettings(stored:unknown,next:Settings,access:Access):Settings{
 if(access.owner)return next;const current=readSettings(stored);
 return Object.fromEntries((Object.keys(next) as (keyof Settings)[]).map(part=>[part,settingsAllowed(access,part)?next[part]:current[part]])) as Settings;
}

/** The profile without the sections this person may not see. Sections with built-in starting values become explicitly empty. */
export function scopeProfile(profile:Record<string,any>,access:Access):Record<string,any>{
 if(access.owner)return profile;
 const out:Record<string,any>={};
 for(const [key,value] of Object.entries(profile)){const module=moduleOfKey(key);if(module&&key!=='personal_settings'&&can(access,module))out[key]=value;}
 out.personal_settings=scopeSettings(readSettings(profile.personal_settings),access);
 if(!can(access,'financeiro'))Object.assign(out,{personal_finance:{rows:[],incomeFelipe:0,incomeSara:0},personal_credit_card:{history:[]},personal_bills:[]});
 if(!can(access,'caju'))out.personal_dog={name:'Caju'};
 if(!can(access,'tenis'))out.personal_tennis_league={players:[],seasons:[]};
 if(!can(access,'saude'))out.personal_health_initialized=true;
 return out;
}

/** Added to the instructions a guest's AI receives. */
export function accessNote(access:Access){
 if(access.owner)return '';
 const names=(list:readonly (typeof modules)[number][])=>list.map(([,label])=>label).join(', ');
 return `\nQuem está usando é ${access.name||'uma pessoa convidada'}, convidada do painel do Felipe: os dados são do Felipe, salvo quando disser o contrário. Áreas liberadas, para ler e gravar: ${names(modules.filter(([id])=>access.modules.includes(id)))}. As outras áreas estão bloqueadas: se pedirem algo delas, diga que o acesso não foi liberado.`;
}
