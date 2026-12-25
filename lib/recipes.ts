import { z } from 'zod';

/** Receitas: written so anyone can follow them, with the original kept to check against. */
const text=(max:number)=>z.string().trim().max(max).default('');
const minutes=z.number().int().min(0).max(100000).nullable().default(null);
/** 0 to 10, in half points; null is not rated yet. */
const rating=z.number().min(0).max(10).multipleOf(0.5).nullable().default(null);
const webUrl=z.string().trim().max(2000).refine(value=>{try{return ['https:','http:'].includes(new URL(value).protocol);}catch{return false;}},'Use um endereço com https://');
export const recipeCategories=['Pratos principais','Acompanhamentos','Massas','Sopas','Saladas','Lanches','Café da manhã','Pães','Sobremesas','Bolos','Bebidas','Molhos','Caju','Outros'] as const;
export const categoryEmoji:Record<(typeof recipeCategories)[number],string>={'Pratos principais':'🍲',Acompanhamentos:'🍚',Massas:'🍝',Sopas:'🥣',Saladas:'🥗',Lanches:'🥪','Café da manhã':'🥞','Pães':'🍞',Sobremesas:'🍮',Bolos:'🎂',Bebidas:'🥤',Molhos:'🫙',Caju:'🐾',Outros:'🍽️'};
export const recipeLinkSchema=z.object({url:webUrl,title:text(200)});
export const recipeSchema=z.object({
 id:z.string().min(1).max(100),title:z.string().trim().min(1).max(200),summary:text(500),category:z.enum(recipeCategories).default('Outros'),
 servings:text(100),prepMinutes:minutes,cookMinutes:minutes,restMinutes:minutes,oven:text(200),
 ingredients:z.array(z.object({title:text(100),items:z.array(z.object({amount:text(100),name:z.string().trim().min(1).max(200),note:text(300)})).max(100)})).max(20).default([]),
 steps:z.array(z.object({title:text(100),items:z.array(z.string().trim().min(1).max(2000)).max(100)})).max(20).default([]),
 tips:z.array(z.string().trim().min(1).max(1000)).max(50).default([]),questions:z.array(z.string().trim().min(1).max(500)).max(30).default([]),
 links:z.array(recipeLinkSchema).max(30).default([]),photo:z.union([z.literal(''),webUrl]).default(''),tags:z.array(z.string().trim().min(1).max(50)).max(30).default([]),
 favorite:z.boolean().default(false),ratingFelipe:rating,ratingSara:rating,notes:text(5000),original:text(20000),addedAt:text(10),
});
export const recipesSchema=z.array(recipeSchema).max(1000);
export type Recipe=z.infer<typeof recipeSchema>;
export function readRecipes(value:unknown):Recipe[]{const parsed=recipesSchema.safeParse(value??[]);return parsed.success?parsed.data:[];}

export const raters=[['ratingFelipe','Felipe'],['ratingSara','Sara']] as const;
export const ratingLabel=(value:number)=>String(value).replace('.',',');

/** A dish saved only by name or video, to be written later. */
export const isWritten=(r:Pick<Recipe,'ingredients'|'steps'>)=>r.ingredients.some(g=>g.items.length)&&r.steps.some(g=>g.items.length);

const plain=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const slug=(title:string)=>plain(title).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'receita';
/** Creates a recipe, or changes only the fields sent when the id exists. A repeated title is refused, so nothing is overwritten by accident. */
export function upsertRecipe(stored:unknown,input:Record<string,unknown>,today:string){
 const recipes=recipesSchema.parse(stored??[]),unknown=Object.keys(input).filter(key=>!(key in recipeSchema.shape));
 if(unknown.length)throw new Error(`Campo desconhecido: ${unknown.join(', ')}.`);
 const id=typeof input.id==='string'&&input.id?input.id:'',current=id?recipes.find(r=>r.id===id):undefined;
 if(id&&!current)throw new Error('Receita não encontrada. Consulte as receitas para pegar o id, ou não envie id para criar.');
 if(!current){
  const same=recipes.find(r=>plain(r.title)===plain(String(input.title??'')));if(same)throw new Error(`Já existe a receita “${same.title}” (id ${same.id}). Envie este id para mudar, ou use outro título.`);
 }
 let newId=slug(String(input.title??''));for(let n=2;recipes.some(r=>r.id===newId);n++)newId=`${slug(String(input.title??''))}-${n}`;
 const recipe=recipeSchema.parse(current?{...current,...input}:{addedAt:today,...input,id:newId});
 return {recipe,created:!current,recipes:recipesSchema.parse(current?recipes.map(r=>r.id===id?recipe:r):[...recipes,recipe])};
}
export function removeRecipe(stored:unknown,id:string){const recipes=recipesSchema.parse(stored??[]);if(!recipes.some(r=>r.id===id))throw new Error('Receita não encontrada.');return recipes.filter(r=>r.id!==id);}

/** Search by title, ingredient or tag, ignoring accents; favourites first, then by name. */
export function filterRecipes(recipes:Recipe[],{search='',category='',favorites=false,unwritten=false}:{search?:string;category?:string;favorites?:boolean;unwritten?:boolean}){
 const words=plain(search).split(/\s+/).filter(Boolean);
 return recipes.filter(r=>{if(category&&r.category!==category||favorites&&!r.favorite||unwritten&&isWritten(r))return false;const hay=plain([r.title,r.summary,r.category,...r.tags,...r.ingredients.flatMap(g=>g.items.map(i=>i.name))].join(' '));return words.every(w=>hay.includes(w));})
  .sort((a,b)=>Number(b.favorite)-Number(a.favorite)||a.title.localeCompare(b.title,'pt-BR'));
}
export const totalMinutes=(r:Pick<Recipe,'prepMinutes'|'cookMinutes'|'restMinutes'>)=>(r.prepMinutes??0)+(r.cookMinutes??0)+(r.restMinutes??0);
export const timeLabel=(value:number)=>value<60?`${value} min`:`${Math.floor(value/60)} h${value%60?` ${value%60} min`:''}`;

const hosts:[RegExp,string][]=[[/(^|\.)(youtube\.com|youtu\.be)$/,'YouTube'],[/(^|\.)instagram\.com$/,'Instagram'],[/(^|\.)tiktok\.com$/,'TikTok'],[/(^|\.)(facebook\.com|fb\.watch)$/,'Facebook'],[/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/,'Pinterest'],[/(^|\.)threads\.(net|com)$/,'Threads'],[/(^|\.)(x|twitter)\.com$/,'X']];
export function linkInfo(url:string){
 let parsed:URL;try{parsed=new URL(url);}catch{return {platform:'Link',thumbnail:''};}
 const host=parsed.hostname.toLowerCase(),platform=hosts.find(([re])=>re.test(host))?.[1]??host.replace(/^www\./,'');
 const video=platform!=='YouTube'?'':/youtu\.be$/.test(host)?parsed.pathname.slice(1):parsed.searchParams.get('v')??/^\/(?:shorts|embed|live)\/([^/]+)/.exec(parsed.pathname)?.[1]??'';
 return {platform,thumbnail:/^[\w-]{6,20}$/.test(video)?`https://i.ytimg.com/vi/${video}/hqdefault.jpg`:''};
}
export const recipePhoto=(r:Recipe)=>r.photo||r.links.map(l=>linkInfo(l.url).thumbnail).find(Boolean)||'';

/** The site's form uses plain text: one item per line, "# Title" starts a part, "amount | ingredient | note". */
const parts=(value:string)=>{const out:{title:string;items:string[]}[]=[];for(const line of value.split('\n').map(l=>l.trim()).filter(Boolean)){if(line.startsWith('#'))out.push({title:line.replace(/^#+\s*/,''),items:[]});else{if(!out.length)out.push({title:'',items:[]});out.at(-1)!.items.push(line);}}return out.filter(p=>p.items.length);};
export const parseSteps=(value:string)=>parts(value);
export const parseIngredients=(value:string)=>parts(value).map(p=>({title:p.title,items:p.items.map(line=>{const cells=line.split('|').map(c=>c.trim());return cells.length===1?{amount:'',name:cells[0],note:''}:{amount:cells[0],name:cells[1],note:cells.slice(2).join(' | ')};})}));
const lines=(groups:{title:string;items:string[]}[])=>groups.map(g=>[...(g.title?[`# ${g.title}`]:[]),...g.items].join('\n')).join('\n\n');
export const stepsText=(r:Pick<Recipe,'steps'>)=>lines(r.steps);
export const ingredientsText=(r:Pick<Recipe,'ingredients'>)=>lines(r.ingredients.map(g=>({title:g.title,items:g.items.map(i=>i.amount||i.note?[i.amount,i.name,...(i.note?[i.note]:[])].join(' | '):i.name)})));
