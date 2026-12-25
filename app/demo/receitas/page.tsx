import { AppShell } from '@/components/app-shell';
import { RecipesView } from '@/components/recipes-view';
import { demoProfile } from '@/lib/demo-sections';
import { readRecipes } from '@/lib/recipes';
export const dynamic='force-dynamic';
export default function Page(){return <AppShell title="Receitas" active="receitas" demo><div className="content"><RecipesView demo recipes={readRecipes(demoProfile().personal_recipes)}/></div></AppShell>;}
