import { AppShell } from '@/components/app-shell';
import { SettingsView } from '@/components/settings-view';
import { defaultSettings } from '@/lib/settings';
import { suggestedModules } from '@/lib/access';
const people=[{id:'demo',name:'Ana',email:'ana@example.com',lastSignIn:null,site:suggestedModules,mcp:suggestedModules}];
export const dynamic='force-dynamic';
export default function Page(){return <AppShell title="Configurações" active="hoje" demo><div className="content"><SettingsView demo initial={defaultSettings} people={people}/></div></AppShell>;}
