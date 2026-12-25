import { SettingsProvider } from '@/components/settings-context';
import { readSettings } from '@/lib/settings';
import { requireViewer,visibleProfile } from '@/lib/session';
export const dynamic='force-dynamic';
export default async function Layout({children}:{children:React.ReactNode}){
 const viewer=await requireViewer();const profile=await visibleProfile(viewer);
 return <SettingsProvider settings={readSettings(profile.personal_settings)} access={viewer.access}>{children}</SettingsProvider>;
}
