'use client';
import { useEffect,useState } from 'react';
import { ArrowLeft,Clock,ExternalLink,Heart,Pencil,Plus,Save,Search,Star,Trash2,Users } from 'lucide-react';
import { deleteRecipe,saveRecipe } from '@/app/actions';
import { categoryEmoji,filterRecipes,ingredientsText,isWritten,linkInfo,parseIngredients,parseSteps,raters,ratingLabel,recipeCategories,recipePhoto,stepsText,timeLabel,totalMinutes,type Recipe } from '@/lib/recipes';
import { Button } from './ui/button';

const Photo=({recipe}:{recipe:Recipe})=>{const src=recipePhoto(recipe);return <span className="recipe-photo" aria-hidden><span>{categoryEmoji[recipe.category]}</span>{src&&<img src={src} alt="" loading="lazy" onError={e=>{e.currentTarget.hidden=true;}}/>}</span>;};
function Facts({recipe,full=false}:{recipe:Recipe;full?:boolean}){
 const total=totalMinutes(recipe);
 if(!full)return <span className="recipe-facts">{total>0&&<span><Clock size={14} aria-hidden/>{timeLabel(total)}</span>}{recipe.servings&&<span><Users size={14} aria-hidden/>{recipe.servings}</span>}{raters.map(([key,name])=>recipe[key]!==null&&<span key={key}><Star size={14} fill="currentColor" aria-hidden/>{`${name} ${ratingLabel(recipe[key]!)}`}</span>)}</span>;
 const rows=[['Rende',recipe.servings],['Preparo',recipe.prepMinutes?timeLabel(recipe.prepMinutes):''],['No fogo ou forno',recipe.cookMinutes?timeLabel(recipe.cookMinutes):''],['Descanso',recipe.restMinutes?timeLabel(recipe.restMinutes):''],['Forno',recipe.oven]].filter(([,v])=>v);
 return rows.length?<dl className="job-facts">{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>:null;
}
const minutesOf=(value:FormDataEntryValue|null)=>value===null||value===''?null:Number(value);
const linesOf=(value:FormDataEntryValue|null)=>String(value??'').split('\n').map(l=>l.trim()).filter(Boolean);

function RecipeForm({recipe,demo,onDone,onCancel}:{recipe:Recipe|null;demo:boolean;onDone:(id:string)=>void;onCancel:()=>void}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const submit=async(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();const d=new FormData(e.currentTarget),s=(key:string)=>String(d.get(key)??'');setError('');
  if(demo){setError('Na demonstração nada é salvo.');return;}setBusy(true);
  const links=linesOf(d.get('links')).map(line=>{const [url,...title]=line.split('|');return {url:url.trim(),title:title.join('|').trim()};});
  try{const result=await saveRecipe({...(recipe?{id:recipe.id}:{}),title:s('title'),summary:s('summary'),category:s('category'),servings:s('servings'),prepMinutes:minutesOf(d.get('prep')),cookMinutes:minutesOf(d.get('cook')),restMinutes:minutesOf(d.get('rest')),oven:s('oven'),ingredients:parseIngredients(s('ingredients')),steps:parseSteps(s('steps')),tips:linesOf(d.get('tips')),questions:linesOf(d.get('questions')),links,photo:s('photo').trim(),tags:s('tags').split(',').map(t=>t.trim()).filter(Boolean),notes:s('notes')});
   if(result.error||!result.id)setError(result.error??'Não foi possível salvar.');else onDone(result.id);}catch{setError('Não foi possível salvar. Tente de novo.');}finally{setBusy(false);}};
 const number=(name:string,label:string,value:number|null|undefined)=><label>{label}<input name={name} type="number" min={0} step={1} defaultValue={value??''}/></label>;
 return <form className="panel recipe-form" onSubmit={submit}>
  <h2>{recipe?'Editar receita':'Nova receita'}</h2>
  <div className="document-fields"><label>Nome da receita<input name="title" required maxLength={200} defaultValue={recipe?.title}/></label><label>Categoria<select name="category" defaultValue={recipe?.category??'Outros'}>{recipeCategories.map(c=><option key={c} value={c}>{c}</option>)}</select></label><label>Rende<input name="servings" defaultValue={recipe?.servings} placeholder="Ex.: 8 porções"/></label><label>Forno<input name="oven" defaultValue={recipe?.oven} placeholder="Ex.: 160 °C, preaquecido"/></label>{number('prep','Preparo (minutos)',recipe?.prepMinutes)}{number('cook','Fogo ou forno (minutos)',recipe?.cookMinutes)}{number('rest','Descanso (minutos)',recipe?.restMinutes)}</div>
  <label>Resumo<input name="summary" maxLength={500} defaultValue={recipe?.summary}/></label>
  <label>Ingredientes<small>Um por linha: quantidade | ingrediente | observação. Comece uma linha com # para dar nome a uma parte.</small><textarea name="ingredients" rows={8} defaultValue={recipe?ingredientsText(recipe):''} placeholder="400 ml | leite"/></label>
  <label>Modo de preparo<small>Um passo por linha. Comece uma linha com # para dar nome a uma parte.</small><textarea name="steps" rows={8} defaultValue={recipe?stepsText(recipe):''}/></label>
  <label>Links<small>Um por linha: endereço | título. YouTube, Instagram, TikTok ou qualquer site.</small><textarea name="links" rows={3} defaultValue={recipe?.links.map(l=>l.title?`${l.url} | ${l.title}`:l.url).join('\n')} placeholder="https://"/></label>
  <label>Dicas<small>Uma por linha</small><textarea name="tips" rows={3} defaultValue={recipe?.tips.join('\n')}/></label>
  <label>A confirmar<small>Dúvidas que ficaram, uma por linha</small><textarea name="questions" rows={2} defaultValue={recipe?.questions.join('\n')}/></label>
  <div className="document-fields"><label>Etiquetas<input name="tags" defaultValue={recipe?.tags.join(', ')} placeholder="Separadas por vírgula"/></label><label>Link da foto<input name="photo" type="url" defaultValue={recipe?.photo} placeholder="https://"/></label></div>
  <label>Minhas anotações<textarea name="notes" rows={2} defaultValue={recipe?.notes}/></label>
  {error&&<p className="error" role="alert">{error}</p>}
  <div className="personal-actions"><Button type="submit" disabled={busy}><Save size={16}/>{busy?'Salvando…':'Salvar receita'}</Button><Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button></div>
 </form>;
}

/** Ticks are only for the moment of cooking, so they are not saved. */
const Check=({children}:{children:React.ReactNode})=><label className="recipe-check"><input type="checkbox"/><span>{children}</span></label>;
function RecipePage({recipe,demo,onEdit}:{recipe:Recipe;demo:boolean;onEdit:()=>void}){
 const [favorite,setFavorite]=useState(recipe.favorite),[ratings,setRatings]=useState({ratingFelipe:recipe.ratingFelipe,ratingSara:recipe.ratingSara}),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const act=async(work:()=>Promise<{error?:string}>)=>{setError('');if(demo){setError('Na demonstração nada é salvo.');return false;}setBusy(true);try{const result=await work();if(result.error)setError(result.error);return !result.error;}catch{setError('Não foi possível salvar. Tente de novo.');return false;}finally{setBusy(false);}};
 return <article className="recipe">
  <div className="recipe-bar"><a className="text-link" href="#"><ArrowLeft size={16} aria-hidden/>Todas as receitas</a><span><Button type="button" variant="secondary" size="small" disabled={busy} aria-pressed={favorite} onClick={async()=>{if(await act(()=>saveRecipe({id:recipe.id,favorite:!favorite})))setFavorite(!favorite);}}><Heart size={15} fill={favorite?'currentColor':'none'}/>{favorite?'Favorita':'Favoritar'}</Button><Button type="button" variant="secondary" size="small" onClick={onEdit}><Pencil size={15}/>Editar</Button></span></div>
  {error&&<p className="error" role="alert">{error}</p>}
  <header className="panel recipe-head"><Photo recipe={recipe}/><div><span className="eyebrow">{recipe.category}</span><h1>{recipe.title}</h1>{recipe.summary&&<p>{recipe.summary}</p>}<Facts recipe={recipe} full/><div className="recipe-ratings">{raters.map(([key,name])=><label key={key}><span><Star size={15} fill={ratings[key]===null?'none':'currentColor'} aria-hidden/>{`Nota ${name}`}</span><select disabled={busy} value={ratings[key]??''} onChange={async e=>{const value=e.target.value===''?null:Number(e.target.value);if(await act(()=>saveRecipe({id:recipe.id,[key]:value})))setRatings(now=>({...now,[key]:value}));}}><option value="">Sem nota</option>{Array.from({length:21},(_,i)=>10-i/2).map(n=><option key={n} value={n}>{ratingLabel(n)}</option>)}</select></label>)}</div>{recipe.tags.length>0&&<p className="recipe-tags">{recipe.tags.map(t=><span key={t}>{t}</span>)}</p>}</div></header>
  {recipe.questions.length>0&&<section className="recipe-questions"><h2>A confirmar</h2><ul>{recipe.questions.map(q=><li key={q}>{q}</li>)}</ul></section>}
  {!isWritten(recipe)&&<p className="recipe-questions">{recipe.links.length?'Ainda sem a receita completa. Veja o vídeo ou peça para a IA escrever.':'Só o nome por enquanto. Mande a receita pela IA ou clique em Editar.'}</p>}
  {(recipe.ingredients.length>0||recipe.steps.length>0)&&<div className="recipe-body">
   {recipe.ingredients.some(g=>g.items.length)&&<section className="panel" aria-labelledby="recipe-ingredients"><h2 id="recipe-ingredients">Ingredientes</h2>{recipe.ingredients.map((g,i)=><div key={i}>{g.title&&<h3>{g.title}</h3>}{g.items.map((item,j)=><Check key={j}>{item.amount&&<b>{item.amount}</b>} {item.name}{item.note&&<small>{item.note}</small>}</Check>)}</div>)}</section>}
   {recipe.steps.some(g=>g.items.length)&&<section className="panel" aria-labelledby="recipe-steps"><h2 id="recipe-steps">Modo de preparo</h2>{recipe.steps.map((g,i)=><div key={i}>{g.title&&<h3>{g.title}</h3>}<ol>{g.items.map((step,j)=><li key={j}><Check>{step}</Check></li>)}</ol></div>)}</section>}
  </div>}
  {recipe.links.length>0&&<section className="panel"><h2>Vídeos e links</h2><div className="recipe-links">{recipe.links.map(link=>{const {platform,thumbnail}=linkInfo(link.url);return <a key={link.url} href={link.url} target="_blank" rel="noreferrer">{thumbnail&&<img src={thumbnail} alt="" loading="lazy"/>}<span><b>{link.title||platform}</b><small>{platform}</small></span><ExternalLink size={16} aria-hidden/></a>;})}</div></section>}
  {recipe.tips.length>0&&<section className="panel recipe-tips"><h2>Dicas</h2><ul>{recipe.tips.map(t=><li key={t}>{t}</li>)}</ul></section>}
  {recipe.notes&&<section className="panel recipe-text"><h2>Minhas anotações</h2><p>{recipe.notes}</p></section>}
  {recipe.original&&<details className="panel recipe-text"><summary>Receita original, como foi enviada</summary><p>{recipe.original}</p></details>}
  <div><Button type="button" variant="destructive" size="small" disabled={busy} onClick={async()=>{if(window.confirm('Excluir esta receita?')&&await act(()=>deleteRecipe(recipe.id)))window.location.hash='';}}><Trash2 size={15}/>Excluir receita</Button></div>
 </article>;
}

/** Receitas: the collection and, through the address (#id), one recipe at a time. */
export function RecipesView({recipes,demo=false}:{recipes:Recipe[];demo?:boolean}){
 const [open,setOpen]=useState(''),[editing,setEditing]=useState<'new'|'edit'|null>(null),[search,setSearch]=useState(''),[category,setCategory]=useState(''),[favorites,setFavorites]=useState(false),[unwritten,setUnwritten]=useState(false);
 useEffect(()=>{const go=()=>{let id='';try{id=decodeURIComponent(window.location.hash.slice(1));}catch{/* not a recipe address */}setOpen(id);setEditing(null);window.scrollTo(0,0);};if(window.location.hash)go();window.addEventListener('hashchange',go);return()=>window.removeEventListener('hashchange',go);},[]);
 const recipe=recipes.find(r=>r.id===open);
 if(editing)return <RecipeForm recipe={editing==='edit'?recipe??null:null} demo={demo} onCancel={()=>setEditing(null)} onDone={id=>{setEditing(null);window.location.hash=id;}}/>;
 if(recipe)return <RecipePage key={recipe.id} recipe={recipe} demo={demo} onEdit={()=>setEditing('edit')}/>;
 const found=filterRecipes(recipes,{search,category,favorites,unwritten}),used=recipeCategories.filter(c=>recipes.some(r=>r.category===c));
 return <div className="recipes">
  <header className="page-heading"><div><span className="eyebrow">NOSSA COZINHA</span><h1>Receitas</h1><p>Ingredientes, passo a passo e vídeos em um só lugar.</p></div><Button type="button" onClick={()=>setEditing('new')}><Plus size={16}/>Nova receita</Button></header>
  {recipes.length>0&&<><div className="search"><Search size={18} aria-hidden/><input type="search" aria-label="Buscar receita" placeholder="Buscar por nome ou ingrediente" value={search} onChange={e=>setSearch(e.target.value)}/></div>
   <div className="recipe-chips" role="group" aria-label="Categorias"><button type="button" aria-pressed={!category&&!favorites&&!unwritten} onClick={()=>{setCategory('');setFavorites(false);setUnwritten(false);}}>Todas</button>{recipes.some(r=>r.favorite)&&<button type="button" aria-pressed={favorites} onClick={()=>setFavorites(!favorites)}><Heart size={14} aria-hidden/>Favoritas</button>}{recipes.some(r=>!isWritten(r))&&<button type="button" aria-pressed={unwritten} onClick={()=>setUnwritten(!unwritten)}>Falta a receita</button>}{used.map(c=><button type="button" key={c} aria-pressed={category===c} onClick={()=>setCategory(category===c?'':c)}><span aria-hidden>{categoryEmoji[c]}</span><span>{c}</span></button>)}</div></>}
  {found.length?<div className="recipe-grid">{found.map(r=><a className="recipe-card" key={r.id} href={`#${encodeURIComponent(r.id)}`}><Photo recipe={r}/><span className="recipe-card-text"><small>{r.category}</small><b>{r.title}{r.favorite&&<Heart size={15} fill="currentColor" aria-label="Favorita"/>}</b><Facts recipe={r}/>{!isWritten(r)&&<span className="recipe-missing">Falta a receita</span>}</span></a>)}</div>
   :<p className="panel recipe-empty">{recipes.length?'Nenhuma receita encontrada.':'Nenhuma receita ainda. Mande a primeira pela IA ou clique em Nova receita.'}</p>}
 </div>;
}
