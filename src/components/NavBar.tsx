import { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  House,
  ListTodo,
  Menu,
  MoonStar,
  Music2,
  Search,
  Settings2,
  Sprout,
  Timer,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { NavTab } from '../types';
import { useApp } from '../context/AppContext';
import QuickFinder from './QuickFinder';
import { Equalizer } from './PlayerBar';

interface NavBarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onCollapseChange: (collapsed: boolean) => void;
  onOpenCards: () => void;
  playing: boolean;
}

const primaryTabs: { id: NavTab; label: string; icon: LucideIcon }[] = [
  { id: 'inicio', label: 'Inicio', icon: House },
  { id: 'semana', label: 'Semana', icon: CalendarDays },
  { id: 'tareas', label: 'Tareas', icon: ListTodo },
];

const additionalTabs: { id: NavTab; label: string; icon: LucideIcon }[] = [
  { id: 'habitos', label: 'Hábitos', icon: Sprout },
  { id: 'enfoque', label: 'Enfoque', icon: Timer },
  { id: 'calendario', label: 'Calendario', icon: CalendarRange },
  { id: 'eventos', label: 'Eventos', icon: CalendarClock },
  { id: 'cursos', label: 'Mis cursos', icon: BookOpen },
  { id: 'estudio', label: 'Estudio', icon: GraduationCap },
  { id: 'notas', label: 'Notas', icon: ClipboardList },
  { id: 'canciones', label: 'Tu música', icon: Music2 },
  { id: 'ajustes', label: 'Ajustes', icon: Settings2 },
];

const NAV_GROUPS: { label: string; ids: NavTab[] }[] = [
  { label: 'Tu día', ids: ['inicio', 'semana', 'tareas', 'calendario', 'eventos'] },
  { label: 'Universidad', ids: ['estudio', 'cursos', 'notas', 'enfoque'] },
  { label: 'Para ti', ids: ['habitos', 'canciones', 'ajustes'] },
];

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K';
const allTabs = [...primaryTabs, ...additionalTabs];

export default function NavBar({ activeTab, onTabChange, onCollapseChange, onOpenCards, playing }: NavBarProps) {
  const { name, career } = useApp().state.settings;
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setFinderOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const moreTabs = allTabs.filter((tab) => !primaryTabs.some((primary) => primary.id === tab.id));
  const moreIsActive = moreTabs.some((tab) => tab.id === activeTab);

  const navGroups = NAV_GROUPS.map((group) => ({
    ...group,
    tabs: group.ids.flatMap((id) => allTabs.filter((tab) => tab.id === id)),
  }));

  const selectTab = (tab: NavTab) => {
    onTabChange(tab);
    setMoreOpen(false);
  };

  return (
    <>
      {finderOpen && <QuickFinder tabs={allTabs} onNavigate={onTabChange} onOpenCards={onOpenCards} onClose={() => setFinderOpen(false)} />}
      <nav aria-label="Navegación principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-token bg-surface/95 px-2 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {primaryTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectTab(tab.id)}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-2xl text-[10px] font-medium transition-colors ${
                activeTab === tab.id ? 'bg-primary-soft text-primary' : 'text-muted hover-surface'
              }`}
            >
              <tab.icon size={19} strokeWidth={1.6} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            aria-current={moreIsActive ? 'page' : undefined}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-2xl text-[10px] font-medium transition-colors ${
              moreIsActive || moreOpen ? 'bg-primary-soft text-primary' : 'text-muted hover-surface'
            }`}
          >
            <Menu size={19} strokeWidth={1.6} aria-hidden="true" />
            <span>Más</span>
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar más secciones"
            className="absolute inset-0 bg-ink/35"
            onClick={() => setMoreOpen(false)}
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="more-sections-title"
            className="absolute inset-x-0 bottom-0 max-h-[82vh] overflow-y-auto rounded-t-[28px] border border-token bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="section-eyebrow">Tu espacio</p>
                <h2 id="more-sections-title" className="mt-1 text-xl text-ink">Más secciones</h2>
              </div>
              <button type="button" className="btn-secondary grid h-10 w-10 place-items-center !p-0" onClick={() => setMoreOpen(false)} aria-label="Cerrar menú">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <button type="button" className="btn-secondary mb-3 flex min-h-12 w-full items-center gap-3 text-sm" onClick={() => { setMoreOpen(false); setFinderOpen(true); }}><Search size={18} aria-hidden="true" /> Buscar o crear una tarea</button>
            <div className="grid grid-cols-2 gap-2">
              {moreTabs.map((tab) => (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => selectTab(tab.id)}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  className={`flex min-h-14 items-center gap-3 rounded-2xl border px-3 text-left text-sm transition-colors ${
                    activeTab === tab.id ? 'border-primary bg-primary-soft text-primary' : 'border-token bg-surface text-ink hover-surface'
                  }`}
                >
                  <tab.icon size={18} strokeWidth={1.5} aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.id === 'canciones' && playing && <span className="ml-auto"><Equalizer active /></span>}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      <nav
        aria-label="Navegación principal"
        className={`fixed bottom-0 left-0 top-0 z-40 hidden flex-col night-nav p-4 transition-[width] lg:flex ${
          collapsed ? 'w-[84px]' : 'w-[264px]'
        }`}
      >
        <div className={`mb-8 flex min-h-12 items-center gap-3 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
              <MoonStar size={21} strokeWidth={1.5} aria-hidden="true" />
            </span>
            {!collapsed && <h1 className="truncate font-serif text-lg font-medium text-ink">JurisPlanner</h1>}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => {
                setCollapsed(true);
                onCollapseChange(true);
              }}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover-surface"
              aria-label="Colapsar menú"
            >
              <ChevronLeft size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
          {collapsed && (
            <button
              type="button"
              onClick={() => {
                setCollapsed(false);
                onCollapseChange(false);
              }}
              className="absolute -right-3 top-7 grid h-7 w-7 place-items-center rounded-full border border-token bg-surface text-muted shadow-sm"
              aria-label="Expandir menú"
            >
              <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </div>

        <button type="button" onClick={() => setFinderOpen(true)} aria-label="Buscar" title={`Buscar (${SHORTCUT})`} className={`-mt-3 mb-5 flex min-h-11 items-center gap-3 rounded-2xl bg-soft px-3 text-sm text-muted hover-surface ${collapsed ? 'justify-center' : ''}`}>
          <Search size={18} aria-hidden="true" />{!collapsed && <><span className="flex-1 text-left">Buscar</span><span className="text-xs">{SHORTCUT}</span></>}
        </button>

        <div className="-mx-2 min-h-0 flex-1 space-y-5 overflow-y-auto px-2">
          {navGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5" role="group" aria-label={group.label}>
          <p className={`outlook-soft mb-1 px-3 text-xs ${collapsed ? 'sr-only' : ''}`}>{group.label}</p>
          {group.tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectTab(tab.id)}
              title={collapsed ? tab.label : undefined}
              aria-label={tab.label}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-2xl px-3 transition-colors ${
                collapsed ? 'justify-center' : ''
              } ${
                activeTab === tab.id
                  ? 'bg-primary-soft font-medium text-primary'
                  : 'text-muted hover-surface'
              }`}
            >
              <tab.icon size={19} strokeWidth={1.5} aria-hidden="true" />
              {!collapsed && <span className="text-sm">{tab.label}</span>}
              {!collapsed && tab.id === 'canciones' && playing && <span className="ml-auto"><Equalizer active /></span>}
            </button>
          ))}
          </div>
          ))}
        </div>

        {!collapsed && (
          <svg viewBox="0 0 232 74" className="nav-skyline" aria-hidden="true">
            <circle cx="186" cy="20" r="11" className="skyline-moon" />
            <path d="M0 74V52h14v-9h12v9h10V34l13-10 13 10v18h10v-8h20v8h8V40h6V28h4V18l3-8 3 8v10h4v12h6v14h14V44l22-12 22 12v10h12v-8h16v8h12v20Z" className="skyline-far" />
            {[[20, 48], [46, 40], [56, 40], [80, 50], [109, 44], [148, 50], [160, 50], [172, 50], [198, 52]].map(([x, y]) => <rect key={x} x={x} y={y} width="4" height="6" rx="1" className="skyline-window" />)}
          </svg>
        )}
        <div className={collapsed ? 'mt-5 border-t border-token pt-4' : ''}>
          <button type="button" onClick={() => selectTab('ajustes')} aria-label={name ? `Editar perfil de ${name}` : 'Poner tu nombre'} className={`flex w-full items-center gap-3 rounded-2xl bg-soft p-3 text-left hover-surface ${collapsed ? 'justify-center' : ''}`}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-soft font-serif text-lg text-primary" aria-hidden="true">
              {name ? [...name][0].toLocaleUpperCase('es') : <UserRound size={19} />}
            </span>
            {!collapsed && (
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-ink">{name || 'Pon tu nombre'}</span>
                <span className="block truncate text-xs text-muted">{career || 'Edita tu perfil'}</span>
              </span>
            )}
          </button>
        </div>
      </nav>
    </>
  );
}
