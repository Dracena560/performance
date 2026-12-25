/** Settings section → area whose page shows it. Sections not listed are general and stay in Configurações. */
export const settingsArea={registrar:'saude',suplementos:'saude',remedios:'saude',agua:'saude',metas:'saude',treino:'saude',financas:'financeiro',caju:'caju',diario:'diario'} as Record<string,'saude'|'financeiro'|'caju'|'diario'>;
export type SettingsArea='saude'|'financeiro'|'caju'|'diario';
export const areaOfSettings=(area:string):SettingsArea|null=>Object.values(settingsArea).find(a=>a===area)??null;
