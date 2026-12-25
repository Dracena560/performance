'use client';
import { usePathname } from 'next/navigation';
import { AppFrame } from '@/components/app-frame';
import { activeNavigation,siteNavigation } from '@/components/site-navigation';
/** Shown the moment a menu item is chosen, while the server prepares the page. */
export default function Loading(){
 const active=activeNavigation(usePathname());
 return <AppFrame title={siteNavigation.find(([key])=>key===active)?.[1]??''}><div className="content" role="status" aria-label="Carregando"><div className="skeleton skeleton-title"/><div className="skeleton"/><div className="skeleton"/></div></AppFrame>;
}
