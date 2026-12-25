import { can, type Access, type ModuleId } from '@/lib/access';
import { BookHeart, Briefcase, ChefHat, BriefcaseBusiness, Car, Dog, HeartHandshake, HeartPulse, LayoutDashboard, Plane, Trophy, UserRound, Wallet } from 'lucide-react';

/** [key, label, Icon, what it holds]. Each item has the information and the settings of its area. */
export const siteNavigation = [
  ['hoje', 'Hoje', LayoutDashboard, 'Resumo do dia'],
  ['saude', 'Saúde', HeartPulse, 'Alimentação, sono, exercícios e exames'],
  ['financeiro', 'Financeiro', Wallet, 'Contas, gastos, cartão e investimentos'],
  ['tenis', 'Tênis', Trophy, 'Partidas, liga e equipamentos'],
  ['caju', 'Caju', Dog, 'Cuidados, ração e passeios'],
  ['casal', 'Casal', HeartHandshake, 'Emergência, saúde e contatos dos dois'],
  ['receitas', 'Receitas', ChefHat, 'Ingredientes, passo a passo e vídeos'],
  ['diario', 'Diário', BookHeart, 'Anotações pessoais'],
  ['carro', 'Carro', Car, 'Seguro, MOT, financiamento e manutenção'],
  ['minhas-informacoes', 'Minhas informações', UserRound, 'Cadastro, documentos, preferências e senha'],
  ['viagens', 'Viagens', Plane, 'Lugares visitados e planos'],
  ['trabalho-felipe', 'Trabalho Felipe', Briefcase, 'Contratos e documentos do emprego'],
  ['trabalho-sara', 'Trabalho Sara', BriefcaseBusiness, 'Contratos e documentos do emprego'],
] as const;

export type NavigationKey = (typeof siteNavigation)[number][0];

const itemModule: Partial<Record<NavigationKey, ModuleId>> = { saude: 'saude', financeiro: 'financeiro', tenis: 'tenis', caju: 'caju', casal: 'casal', receitas: 'receitas', diario: 'diario', carro: 'carro', viagens: 'viagens', 'trabalho-felipe': 'trabalho', 'trabalho-sara': 'trabalho_sara' };
/** Whether someone may open a menu item. Hoje and Minhas informações belong to whoever is signed in. */
export const canOpen = (access: Access, key: NavigationKey) => { const module = itemModule[key]; return !module || can(access, module); };

/** Health sub-pages that keep the “Saúde” item selected. */
export const healthSections = ['alimentacao', 'exercicios', 'sono', 'exames', 'metas', 'registros', 'agua'] as const;

export function activeNavigation(pathOrView: string): NavigationKey {
  const key = pathOrView.replace(/^\//, '').split(/[/?#]/)[0];
  if (key === '' || key === 'demo') return 'hoje';
  if ((healthSections as readonly string[]).includes(key)) return 'saude';
  if (key === 'perfil') return 'minhas-informacoes';
  return (siteNavigation.find(([k]) => k === key)?.[0] ?? 'hoje');
}

/** Private routes that have a fictitious counterpart under /demo. */
export const demoRoutes = ['saude', 'tenis', 'tenis/liga', 'financeiro', 'financeiro/investimentos', 'minhas-informacoes', 'sono', 'exercicios', 'exames', 'caju', 'casal', 'receitas', 'configuracoes', 'diario', 'carro', 'viagens', 'trabalho-felipe', 'trabalho-sara', 'registros', 'alimentacao', 'metas', 'agua'] as const;

/** Maps a private path (e.g. "/sono?date=…") to its demo page, or null when there is none. */
export function demoPath(path: string): string | null {
  const [pathname, rest = ''] = path.split(/(?=[?#])/);
  const key = pathname.replace(/^\/+|\/+$/g, '');
  const suffix = rest.startsWith('#') ? rest : '';
  if (key === '' || key === 'hoje' || key === 'demo') return '/demo' + suffix;
  if (key === 'perfil') return '/demo/minhas-informacoes';
  return (demoRoutes as readonly string[]).includes(key) ? `/demo/${key}${suffix}` : null;
}

/** Parent screen in the navigation hierarchy (for the toolbar Back button), or null on top-level screens. */
export function parentScreen(pathname: string): { key: NavigationKey; label: string } | null {
  const path = pathname.replace(/^\/demo(?=\/|$)/, '').replace(/^\/+|\/+$/g, '');
  const [first, second] = path.split('/');
  if (!first) return null;
  if ((healthSections as readonly string[]).includes(first)) return { key: 'saude', label: 'Saúde' };
  if (first === 'financeiro' && second) return { key: 'financeiro', label: 'Financeiro' };
  if (first === 'tenis' && second) return { key: 'tenis', label: 'Tênis' };
  return null;
}
