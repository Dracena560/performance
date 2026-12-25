'use client';
import { createContext, useContext } from 'react';
import { ownerAccess, type Access } from '@/lib/access';
import { defaultSettings, type Settings } from '@/lib/settings';
const SettingsContext=createContext<Settings>(defaultSettings);
const AccessContext=createContext<Access>(ownerAccess);
/** Makes the general settings and the signed-in person's access available to every private screen (demo pages use the defaults). */
export function SettingsProvider({settings,access=ownerAccess,children}:{settings:Settings;access?:Access;children:React.ReactNode}){return <SettingsContext.Provider value={settings}><AccessContext.Provider value={access}>{children}</AccessContext.Provider></SettingsContext.Provider>;}
export const useSettings=()=>useContext(SettingsContext);
/** Only hides what the person cannot use: the server checks every page and every save by itself. */
export const useAccess=()=>useContext(AccessContext);
