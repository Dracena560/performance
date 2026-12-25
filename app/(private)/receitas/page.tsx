import { AppFrame } from '@/components/app-frame';
import { RecipesView } from '@/components/recipes-view';
import { readRecipes } from '@/lib/recipes';
import { requireModule,visibleProfile } from '@/lib/session';
export const dynamic='force-dynamic';
export default async function Page(){
 const profile=await visibleProfile(await requireModule('receitas'));
 return <AppFrame title="Receitas"><div className="content"><RecipesView recipes={readRecipes(profile.personal_recipes)}/></div></AppFrame>;
}
