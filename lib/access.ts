/**
 * Who may see and change what. The owner has everything; a guest only the modules the owner ticked, with one list for
 * the site and another for the guest's own AI (MCP). A module gives reading and writing. Anything not mapped here is denied.
 */
export const modules=[
 ['saude','Saúde','Alimentação, água, sono, exercícios, exames, registros, metas e perfil de saúde'],
 ['financeiro','Financeiro','Orçamento, contas, cartão, contas bancárias, investimentos e bens'],
 ['tenis','Tênis','Partidas, perfil, agenda de jogos e liga'],
 ['caju','Caju','Ficha, comida, passeios e cuidados'],
 ['casal','Casal','Saúde, documentos pessoais, contatos e combinados dos dois para emergências; mostra o perfil de saúde do Felipe'],
 ['receitas','Receitas','Ingredientes, modo de preparo, vídeos e links'],
 ['carro','Carro','Documentos, financiamento e manutenção'],
 ['viagens','Viagens','Lugares visitados e notas'],
 ['trabalho','Trabalho Felipe','Contratos, salário e PDFs do Felipe'],
 ['trabalho_sara','Trabalho Sara','Contratos, salário e PDFs da Sara'],
 ['agenda','Agenda do Felipe','O calendário; só para a IA, não aparece na tela Hoje da pessoa'],
 ['diario','Diário','O diário de vida'],
] as const;
export type ModuleId=(typeof modules)[number][0];
export const moduleIds=modules.map(([id])=>id) as ModuleId[];
export type Channel='site'|'mcp';
/** What the owner stored for a guest, in the login's app_metadata (only the server can write it). */
export type Grant={name:string;site:ModuleId[];mcp:ModuleId[]};
/** `id` is the guest's login, which keys their own Minhas informações; empty for the owner. */
export type Access={owner:boolean;id:string;name:string;modules:ModuleId[]};
export const ownerAccess:Access={owner:true,id:'',name:'',modules:moduleIds};
/** Suggested for a new person: everything except the owner's journal and calendar. */
export const suggestedModules=moduleIds.filter(id=>id!=='diario'&&id!=='agenda');

export const grantVersion=4;
const cleanModules=(value:unknown)=>Array.isArray(value)?moduleIds.filter(id=>value.includes(id)):[];
export function readGrant(metadata:unknown):Grant|null{
 const raw=(metadata as {panel?:unknown}|null|undefined)?.panel as {name?:unknown;site?:unknown;mcp?:unknown;version?:unknown}|undefined;
 if(!raw||typeof raw!=='object')return null;
 // Grants saved before the areas were split: Trabalho became two areas and the owner's calendar is no longer shared by default.
 const split=(list:ModuleId[])=>Number(raw.version)>=2?list:moduleIds.filter(id=>id!=='agenda'&&list.includes(id==='trabalho_sara'?'trabalho':id));
 // Casal (version 3) and Receitas (version 4) are for both, so whoever already had access gets them; the owner can still switch them off.
 const added=(id:ModuleId)=>id==='receitas'||(id==='casal'&&Number(raw.version??0)<3);
 const upgrade=(list:ModuleId[])=>raw.version===grantVersion||!list.length?list:moduleIds.filter(id=>added(id)||split(list).includes(id));
 return {name:typeof raw.name==='string'?raw.name.slice(0,60):'',site:upgrade(cleanModules(raw.site)),mcp:upgrade(cleanModules(raw.mcp))};
}
/** Access of a login in one channel. A login the owner never authorised gets nothing. */
export function userAccess(user:{id:string;app_metadata?:unknown},ownerId:string|undefined,channel:Channel):Access{
 if(!ownerId||user.id===ownerId)return ownerAccess;
 const grant=readGrant(user.app_metadata);
 return {owner:false,id:user.id,name:grant?.name??'',modules:grant?.[channel]??[]};
}
export const can=(access:Access,...any:ModuleId[])=>access.owner||any.some(id=>access.modules.includes(id));
export const denied='Você não tem acesso a esta área. Peça ao dono do painel para liberar.';

/** Profile section → module. Sections that depend on the person (dates, preferences, own details, settings) are in scope.ts. */
export const sectionModule:Record<string,ModuleId>={
 personal_tennis:'tenis',personal_tennis_league:'tenis',
 personal_finance:'financeiro',personal_credit_card:'financeiro',personal_investments:'financeiro',personal_holdings:'financeiro',personal_assets:'financeiro',personal_bank_accounts:'financeiro',personal_bills:'financeiro',
 personal_exams:'saude',personal_health_display:'saude',personal_food_units:'saude',personal_health_initialized:'saude',
 personal_dog:'caju',personal_couple:'casal',personal_recipes:'receitas',personal_calendar:'agenda',personal_car:'carro',personal_trips:'viagens',personal_jobs:'trabalho',personal_jobs_sara:'trabalho_sara',
};
/** Free health fields have no prefix; day and day-type limits (sodium, sugar, caffeine) belong to the targets. */
export const moduleOfKey=(key:string):ModuleId|undefined=>!key.startsWith('personal_')||/^personal_[a-z_]+_(date|type)_/.test(key)?'saude':sectionModule[key];

/** Generic MCP resource → module; 'any' resources only return and change the person's own part (scope.ts). */
export const resourceModule:Record<string,ModuleId|'any'>={
 perfil_tenis:'tenis',liga_tenis:'tenis',carteira:'financeiro',financeiro:'financeiro',cartao_credito:'financeiro',investimentos:'financeiro',contas:'financeiro',contas_bancarias:'financeiro',bens:'financeiro',
 configuracoes:'any',documentos_datas:'any',preferencias:'any',meu_cadastro:'any',caju:'caju',casal:'casal',receitas:'receitas',carro:'carro',viagens:'viagens',calendario:'agenda',trabalho:'trabalho',trabalho_sara:'trabalho_sara',diario:'diario',
 exames:'saude',perfil_saude:'saude',resumo_perfil:'saude',eventos:'saude',registros:'saude',dias_metas:'saude',modelos_metas:'saude',agenda:'saude',alimentos:'saude',refeicoes_salvas:'saude',medidas_alimentos:'saude',rascunho_checkin:'saude',
};
/** MCP tool → module; 'any' tools check each resource or inner tool themselves. */
export const toolModule:Record<string,ModuleId|'any'>={
 estrutura_do_site:'any',consultar_dados_site:'any',adicionar_dados_site:'any',editar_dados_site:'any',excluir_dados_site:'any',registrar_varios:'any',proximos_vencimentos:'any',
 registrar_diario:'saude',registrar_agua:'saude',registrar_checkin:'saude',registrar_refeicao:'saude',registrar_sono:'saude',registrar_exercicio:'saude',registrar_fezes:'saude',registrar_suplementos:'saude',consultar_resumo_diario:'saude',meu_dia:'saude',planejar_semana:'saude',consultar_itens:'saude',editar_item:'saude',excluir_item:'saude',registrar_exame:'saude',consultar_exames:'saude',
 registrar_saldo_conta:'financeiro',registrar_cartao_credito:'financeiro',previsao_financeira:'financeiro',registrar_compra_ativo:'financeiro',consultar_carteira:'financeiro',consultar_investimentos:'financeiro',registrar_investimentos:'financeiro',
 consultar_calendario:'agenda',salvar_eventos_calendario:'agenda',excluir_eventos_calendario:'agenda',
 registrar_tenis:'tenis',registrar_resultado_liga:'tenis',salvar_jogador_liga:'tenis',remover_jogador_tenis:'tenis',consultar_programacao_tenis:'tenis',salvar_partida_agendada:'tenis',remover_partida_agendada:'tenis',criar_temporada_liga:'tenis',adicionar_imagem_liga:'tenis',consultar_liga:'tenis',
 registrar_caju:'caju',consultar_caju:'caju',registrar_comida_caju:'caju',registrar_atividade_caju:'caju',salvar_racao_caju:'caju',
 consultar_casal:'casal',salvar_receita:'receitas',consultar_receitas:'receitas',
 escrever_diario:'diario',consultar_diario:'diario',apagar_entrada_diario:'diario',
};
const own=<T,>(map:Record<string,T>,key:string)=>Object.hasOwn(map,key)?map[key]:undefined;
export function canUseTool(access:Access,name:string){if(access.owner)return true;const module=own(toolModule,name);return module==='any'?access.modules.length>0:!!module&&can(access,module);}
export function canUseResource(access:Access,name:unknown){if(access.owner)return true;const module=typeof name==='string'?own(resourceModule,name):undefined;return module==='any'?access.modules.length>0:!!module&&can(access,module);}

/** Added to the instructions a guest's AI receives. */
export function accessNote(access:Access){
 if(access.owner)return '';
 const names=(list:readonly (typeof modules)[number][])=>list.map(([,label])=>label).join(', ');
 return `\nQuem está usando é ${access.name||'uma pessoa convidada'}, convidada do painel do Felipe: os dados são do Felipe, salvo quando disser o contrário. Áreas liberadas, para ler e gravar: ${names(modules.filter(([id])=>access.modules.includes(id)))}. Também pode ler e gravar o próprio cadastro (meu_cadastro), preferências e documentos pessoais, que são dela e não do Felipe. As outras áreas estão bloqueadas: se pedirem algo delas, diga que o acesso não foi liberado.`;
}
