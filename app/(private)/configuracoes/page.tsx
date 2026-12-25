import { redirect } from 'next/navigation';
import { AppFrame } from '@/components/app-frame';
import { SettingsView } from '@/components/settings-view';
import type { Person } from '@/lib/people';
import { loadPeople } from '@/lib/people-data';
import { personalData } from '@/lib/personal-data';
import { requireViewer } from '@/lib/session';
import { readSettings } from '@/lib/settings';
export const dynamic='force-dynamic';
/** General options, people and backup: the owner's. Each area's options are on its page; the password is in Minhas informações. */
export default async function Page(){
 const viewer=await requireViewer();if(!viewer.access.owner)redirect('/minhas-informacoes');
 const profile=await personalData();let people:Person[]=[],peopleError='';
 try{people=await loadPeople(viewer);}catch(error){peopleError=(error as Error).message;}
 return <AppFrame title="Configurações"><div className="content"><SettingsView initial={readSettings(profile.personal_settings)} people={people} peopleError={peopleError}/></div></AppFrame>;
}
