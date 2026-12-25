import { AppFrame } from '@/components/app-frame';
import { SettingsView } from '@/components/settings-view';
import type { Person } from '@/lib/people';
import { loadPeople } from '@/lib/people-data';
import { personalData } from '@/lib/personal-data';
import { requireViewer } from '@/lib/session';
import { readSettings } from '@/lib/settings';
export const dynamic='force-dynamic';
/** Open to everyone signed in: a guest finds the own password here, and the options of the areas they were given. */
export default async function Page(){
 const viewer=await requireViewer(),profile=await personalData();let people:Person[]=[],peopleError='';
 if(viewer.access.owner)try{people=await loadPeople(viewer);}catch(error){peopleError=(error as Error).message;}
 return <AppFrame title="Configurações"><div className="content"><SettingsView initial={readSettings(profile.personal_settings)} people={people} peopleError={peopleError}/></div></AppFrame>;
}
