import test from 'node:test';
import assert from 'node:assert/strict';
import { filterRecipes,ingredientsText,isWritten,linkInfo,parseIngredients,parseSteps,readRecipes,recipePhoto,removeRecipe,stepsText,timeLabel,upsertRecipe } from '../lib/recipes';

const basic={title:'Pão de Ló',category:'Bolos',ingredients:[{title:'Massa',items:[{amount:'3',name:'ovos',note:'gelados'},{name:'açúcar'}]}],steps:[{items:['Bata.','Asse.']}]};
test('a recipe is created, partly changed and never overwritten by accident',()=>{
 const first=upsertRecipe(undefined,basic,'2026-12-25');assert.equal(first.recipe.id,'pao-de-lo');assert.equal(first.recipe.addedAt,'2026-12-25');assert.ok(first.created);
 assert.throws(()=>upsertRecipe(first.recipes,{...basic,title:'pao de lo'},'2026-12-26'),/Já existe/);
 const next=upsertRecipe(first.recipes,{id:'pao-de-lo',favorite:true},'2026-12-26');assert.equal(next.recipes.length,1);assert.equal(next.recipe.favorite,true);assert.equal(next.recipe.steps[0].items.length,2);
 assert.throws(()=>upsertRecipe(first.recipes,{id:'x',favorite:true},''),/não encontrada/);assert.throws(()=>upsertRecipe([],{...basic,passos:[]},''),/desconhecido/);
 assert.throws(()=>upsertRecipe([],{...basic,links:[{url:'javascript:alert(1)'}]},''));
 assert.deepEqual(removeRecipe(next.recipes,'pao-de-lo'),[]);assert.throws(()=>removeRecipe([],'x'));
});
test('a dish can be saved by name or video and written later',()=>{
 const only=upsertRecipe([],{title:'Moussaka',links:[{url:'https://vm.tiktok.com/x/'}]},'');assert.equal(isWritten(only.recipe),false);
 const all=upsertRecipe(only.recipes,basic,'').recipes;assert.deepEqual(filterRecipes(all,{unwritten:true}).map(r=>r.id),['moussaka']);
 assert.ok(isWritten(upsertRecipe(all,{id:'moussaka',ingredients:basic.ingredients,steps:basic.steps},'').recipe));
});
test('each one has a rating, kept when other fields change',()=>{
 const one=upsertRecipe([],basic,'');assert.equal(one.recipe.ratingFelipe,null);
 const two=upsertRecipe(one.recipes,{id:one.recipe.id,ratingSara:8.5},''),three=upsertRecipe(two.recipes,{id:one.recipe.id,ratingFelipe:9},'').recipe;
 assert.deepEqual([three.ratingFelipe,three.ratingSara],[9,8.5]);assert.throws(()=>upsertRecipe(two.recipes,{id:one.recipe.id,ratingSara:11},''));assert.throws(()=>upsertRecipe(two.recipes,{id:one.recipe.id,ratingSara:8.3},''));
});
test('search ignores accents and covers ingredients',()=>{
 const all=readRecipes(upsertRecipe([],basic,'').recipes);assert.equal(filterRecipes(all,{search:'acucar pao'}).length,1);assert.equal(filterRecipes(all,{search:'leite'}).length,0);assert.equal(filterRecipes(all,{favorites:true}).length,0);
});
test('links show where they come from, with the YouTube picture',()=>{
 for(const url of ['https://youtu.be/aqz-KE-bpKQ?t=3','https://www.youtube.com/watch?v=aqz-KE-bpKQ','https://m.youtube.com/shorts/aqz-KE-bpKQ'])assert.deepEqual(linkInfo(url),{platform:'YouTube',thumbnail:'https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg'});
 assert.equal(linkInfo('https://www.instagram.com/reel/a/').platform,'Instagram');assert.equal(linkInfo('https://notyoutube.com/watch?v=aqz-KE-bpKQ').thumbnail,'');assert.equal(linkInfo('https://www.panelinha.com.br/x').platform,'panelinha.com.br');
 assert.match(recipePhoto(upsertRecipe([],{...basic,links:[{url:'https://youtu.be/aqz-KE-bpKQ'}]},'').recipe),/ytimg/);
});
test('the form text goes back and forth unchanged',()=>{
 const {recipe}=upsertRecipe([],basic,'');assert.deepEqual(parseIngredients(ingredientsText(recipe)),recipe.ingredients);assert.deepEqual(parseSteps(stepsText(recipe)),recipe.steps);assert.equal(timeLabel(95),'1 h 35 min');assert.equal(timeLabel(120),'2 h');
});
