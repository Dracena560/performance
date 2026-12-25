import { AppShell } from '@/components/app-shell';
import { MyInformation } from '@/components/my-information';
import { demoProfile } from '@/lib/demo-sections';
export const dynamic='force-dynamic';
export default function Page(){return <AppShell title="Minhas informações" active="minhas-informacoes" demo><div className="content"><MyInformation demo profile={demoProfile()} name="Visitante"/></div></AppShell>;}
