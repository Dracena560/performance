'use client';
import { useEffect, useState } from 'react';
import { ThemeToggle } from './theme-toggle';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUpRight, ChevronLeft, Ellipsis, HeartPulse, LayoutGrid, LogOut, Plus, RotateCw, Settings2 } from 'lucide-react';
import { useAccess, useSettings } from './settings-context';
import { canOpen, demoPath, parentScreen, siteNavigation, type NavigationKey } from './site-navigation';
import { logout } from '@/app/actions';
import { LanguageToggle, useLang, usePageReady } from './i18n';
import type { MessageKey } from '@/lib/i18n';

type Props = {
  title: string;
  active: NavigationKey;
  demo?: boolean;
  /** Demo mode navigates in memory instead of changing routes. */
  onNavigate?: (key: NavigationKey) => void;
  /** When present, a floating “+” action appears beside the tab bar on compact widths. */
  onQuickAction?: () => void;
  quickActionLabel?: string;
  children: React.ReactNode;
};

/**
 * Application shell following the Apple HIG: a Liquid Glass sidebar on regular
 * widths, an icon rail on medium widths and a floating Liquid Glass tab bar on
 * compact widths. Content scrolls beneath the glass layer.
 */
export function AppShell({ title, active, demo = false, onNavigate, onQuickAction, quickActionLabel = 'Registrar', children }: Props) {
  const router = useRouter();
  const { t } = useLang();
  const settings = useSettings();
  const access = useAccess();
  const name = settings.profile.name || 'Felipe';
  /** A guest sees the owner's panel under their own name. */
  const person = access.owner ? name : access.name || name;
  const visible = siteNavigation.filter(([key]) => canOpen(access, key) && (!(settings.menu.hidden as string[]).includes(key) || key === active));
  usePageReady();
  const navLabel = (key: NavigationKey, compact = false) => {
    const short = `nav.${key}.short` as MessageKey;
    return compact && t(short) !== short ? t(short) : t(`nav.${key}` as MessageKey);
  };
  /** Pages pass their Portuguese title; top-level screens are shown in the chosen language. */
  const shownTitle = siteNavigation.some(([key, label]) => label === title && key === active) ? navLabel(active) : title;
  const pathname = usePathname() ?? '';
  const onSettings = pathname.endsWith('/configuracoes');
  const parent = parentScreen(pathname);
  const parentHref = parent ? (demo ? (demoPath(parent.key) ?? '/demo') : `/${parent.key}`) : null;
  /** Demo mode: links inside unchanged components point at private routes; send them to the fictitious pages instead. */
  const demoLinks = demo ? (event: React.MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = (event.target as HTMLElement).closest('a[href]') as HTMLAnchorElement | null;
    const href = anchor?.getAttribute('href');
    if (!href || !href.startsWith('/') || href.startsWith('/demo') || href.startsWith('/login') || anchor?.target === '_blank') return;
    const target = demoPath(href);
    if (target) { event.preventDefault(); event.stopPropagation(); router.push(target); }
  } : undefined;
  /** The tab bar fits five: the first four areas and “Mais”, which opens the rest. */
  const tabs = visible.length > 5 ? visible.slice(0, 4) : visible, more = visible.slice(tabs.length);
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => setMoreOpen(false), [pathname]);
  useEffect(() => { if (!moreOpen) return; const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMoreOpen(false); }; addEventListener('keydown', close); return () => removeEventListener('keydown', close); }, [moreOpen]);
  const inMore = more.some(([key]) => key === active);
  const activeIndex = inMore ? tabs.length : Math.max(0, tabs.findIndex(([key]) => key === active));
  const item = (key: NavigationKey, label: string, Icon: typeof HeartPulse, place: 'sidebar' | 'tabbar' | 'more' = 'sidebar') => {
    const isActive = key === active && !onSettings;
    const props = {
      className: isActive ? 'active' : '',
      'aria-current': isActive ? ('page' as const) : undefined,
      onClick: onNavigate ? (event: React.MouseEvent) => { event.preventDefault(); setMoreOpen(false); onNavigate(key); } : undefined,
    };
    return <Link key={`${place}-${key}`} href={demo ? (key === 'hoje' ? '/demo' : `/demo/${key}`) : `/${key}`} {...props}><Icon size={place === 'sidebar' ? 20 : 22} strokeWidth={isActive ? 2.2 : 1.9} /><span>{navLabel(key, place === 'tabbar')}</span>{key === 'hoje' && place === 'sidebar' && <span className="nav-today" aria-hidden />}</Link>;
  };
  return <div className="app-shell" onClickCapture={demoLinks}>
    <aside className="sidebar glass" aria-label={t('shell.mainNav')}>
      <Link href={demo ? '/demo' : '/hoje'} className="brand" onClick={onNavigate ? (event) => { event.preventDefault(); onNavigate('hoje'); } : undefined}>
        <span className="brand-mark" aria-hidden><LayoutGrid /></span>
        <span className="brand-text"><b>{name}</b><small>{settings.profile.tagline || t('shell.tagline')}</small></span>
      </Link>
      <nav className="sidebar-nav" aria-label={t('shell.sections')}>
        <span className="nav-label">{t('shell.myPanel')}</span>
        {visible.map(([key, label, Icon]) => item(key, label, Icon))}
        {access.owner && <><span className="nav-label">{t('shell.more')}</span>
        <Link href={demo ? '/demo/configuracoes' : '/configuracoes'} className={onSettings ? 'active' : ''} aria-current={onSettings ? 'page' : undefined}><Settings2 size={20} strokeWidth={1.9} /><span>{t('shell.settings')}</span></Link></>}
      </nav>
      <div className="sidebar-bottom">
        <div className="profile">
          <span className="avatar" aria-hidden>{person.slice(0, 1).toUpperCase()}</span>
          <span className="profile-text"><strong>{person}</strong><small>{demo ? t('shell.demo') : t('shell.personalSpace')}</small></span>
          {!demo && <button className="button icon ghost frame-logout" aria-label={t('shell.logout')} title={t('shell.logout')} onClick={() => logout()}><LogOut size={18} /></button>}
        </div>
        <small className="timezone">Europe/London</small>
      </div>
    </aside>

    <main className="workspace">
      <header className="toolbar scroll-edge">
        <span className="toolbar-title">
          {parent && parentHref
            ? <Link href={parentHref} className="toolbar-back" aria-label={t('shell.back', { label: navLabel(parent.key) })} title={t('shell.back', { label: navLabel(parent.key) })}><ChevronLeft size={22} strokeWidth={2.2} aria-hidden /><span>{navLabel(parent.key)}</span></Link>
            : <><span className="toolbar-crumb">{t('shell.myPanel')}</span><span className="slash" aria-hidden>/</span></>}
          <strong>{shownTitle}</strong>
        </span>
        <span className="toolbar-note">
          <LanguageToggle />
          <ThemeToggle />
          {access.owner && <Link href={demo ? '/demo/configuracoes' : '/configuracoes'} className="button icon ghost toolbar-settings" aria-label={t('shell.settings')} title={t('shell.settings')}><Settings2 size={18} /></Link>}
          <button className="refresh-button" onClick={() => router.refresh()} title={t('shell.refreshTitle')}><RotateCw size={15} aria-hidden />{t('shell.refresh')}</button>
          <span className="status-pill"><span className="tiny-dot" aria-hidden /><span>{demo ? t('shell.demoData') : t('shell.privateSpace')}</span></span>
        </span>
      </header>
      {demo && <div className="demo-banner-wrap"><div className="demo-banner" role="note"><span><strong>{t('shell.demoMode')}</strong> {t('shell.demoBanner')}</span><Link href="/login">{t('shell.privateAccess')} <ArrowUpRight size={14} /></Link></div></div>}
      {children}
    </main>

    <nav data-none={onSettings} className={`tabbar glass${onQuickAction ? ' has-fab' : ''}`} aria-label={t('shell.mainNav')} style={{ ['--i' as string]: activeIndex, ['--tabs' as string]: tabs.length + (more.length ? 1 : 0) }}>
      <span className="tab-indicator" aria-hidden />
      {tabs.map(([key, label, Icon]) => item(key, label, Icon, 'tabbar'))}
      {more.length > 0 && <button type="button" className={inMore && !onSettings ? 'active' : ''} aria-expanded={moreOpen} aria-controls="tabbar-more" onClick={() => setMoreOpen(open => !open)}><Ellipsis size={22} strokeWidth={1.9} /><span>{t('shell.more')}</span></button>}
    </nav>
    {moreOpen && <><button type="button" className="tabbar-scrim" aria-label={t('shell.close')} onClick={() => setMoreOpen(false)} /><nav id="tabbar-more" className="tabbar-more glass" aria-label={t('shell.more')}>{more.map(([key, label, Icon]) => item(key, label, Icon, 'more'))}</nav></>}
    {onQuickAction && <button className="fab glass-tint glass-interactive" aria-label={quickActionLabel} title={quickActionLabel} onClick={onQuickAction}><Plus /></button>}
  </div>;
}
