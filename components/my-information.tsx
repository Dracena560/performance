'use client';
import { KeyRound } from 'lucide-react';
import { datesOfArea } from '@/lib/life';
import { AreaExtras } from './area-extras';
import { InfoCard,PersonCard,PreferencesCard } from './life-information';
import { PasswordForm } from './password-form';

/** Minhas informações: only what belongs to the signed-in person. */
export function MyInformation({profile,name,demo=false}:{profile:Record<string,any>;name:string;demo?:boolean}){
 return <><header className="page-heading"><div><span className="eyebrow">DADOS PRIVADOS</span><h1>Minhas informações</h1><p>{name}: cadastro, documentos, preferências e senha.</p></div></header>
  <div className="information-sections"><PersonCard initial={profile.personal_me}/><AreaExtras area="pessoal" dates={datesOfArea(profile.personal_dates,'pessoal')} demo={demo}/><PreferencesCard initial={profile.personal_preferences}/><InfoCard id="senha" tint="tint-settings" icon={KeyRound} title="Senha" help="A senha para entrar no site"><p className="field-help">Ao trocar, os outros aparelhos precisam entrar de novo.</p><PasswordForm demo={demo}/></InfoCard></div></>;
}
