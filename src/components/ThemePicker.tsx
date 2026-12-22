import { Check, Moon, Sun } from 'lucide-react';
import { getTodayInLima } from '../utils/dates';
import { useApp, useAppActions } from '../context/AppContext';
import { getSeasonTheme, THEMES } from '../data/temas';
import DueMoon from './DueMoon';

export default function ThemePicker() {
  const { state, activeTheme } = useApp();
  const { updateSettings } = useAppActions();
  const { darkMode, autoSeason, dailyTheme, effects } = state.settings;
  const season = THEMES.find((item) => item.id === getSeasonTheme(getTodayInLima()));

  return (
    <section className="mb-8" aria-labelledby="theme-title">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="theme-title" className="text-2xl text-ink">Tema</h2>
          <p className="mt-1 text-sm text-muted">Cambia los colores, la letra y la forma de todo tu espacio.</p>
        </div>
        <div className="flex gap-2" role="group" aria-label="Luz">
          {([[false, 'Día', Sun], [true, 'Noche', Moon]] as const).map(([dark, label, Icon]) => (
            <button
              key={label}
              type="button"
              className="choice inline-flex items-center gap-2"
              aria-pressed={darkMode === dark}
              onClick={() => updateSettings({ darkMode: dark })}
            >
              <Icon size={15} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-5 grid gap-3 md:grid-cols-3">
      <label className="card flex cursor-pointer items-center gap-3 !p-4">
        <input
          type="checkbox"
          checked={autoSeason}
          onChange={(event) => updateSettings({ autoSeason: event.currentTarget.checked })}
          className="h-5 w-5 shrink-0 accent-[var(--primary)]"
        />
        <span>
          <span className="block text-sm font-medium text-ink">Cambiar solo en cada temporada</span>
          <span className="block text-sm text-muted">
            {autoSeason && season ? `Ahora ves ${season.name}. Después vuelve tu tema de siempre.` : 'La web se viste sola en Navidad, Año Nuevo, Fiestas Patrias, primavera y la noche criolla.'}
          </span>
        </span>
      </label>
      <label className="card flex cursor-pointer items-center gap-3 !p-4">
        <input
          type="checkbox"
          checked={dailyTheme}
          onChange={(event) => updateSettings({ dailyTheme: event.currentTarget.checked })}
          className="h-5 w-5 shrink-0 accent-[var(--primary)]"
        />
        <span>
          <span className="block text-sm font-medium text-ink">Un tema distinto cada día</span>
          <span className="block text-sm text-muted">Recorre los cinco temas de todo el año cuando no hay uno de temporada.</span>
        </span>
      </label>
      <label className="card flex cursor-pointer items-center gap-3 !p-4">
        <input
          type="checkbox"
          checked={effects}
          onChange={(event) => updateSettings({ effects: event.currentTarget.checked })}
          className="h-5 w-5 shrink-0 accent-[var(--primary)]"
        />
        <span>
          <span className="block text-sm font-medium text-ink">Efectos en toda la pantalla</span>
          <span className="block text-sm text-muted">Nieve en Navidad, pétalos en primavera y algo distinto en cada tema.</span>
        </span>
      </label>
      </div>
      {(['siempre', 'temporada'] as const).map((group) => (
      <div key={group} className="mb-6">
      <h3 className="mb-3 text-lg text-ink">{group === 'siempre' ? 'Para todo el año' : 'De temporada'}</h3>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 sm:gap-4">
        {THEMES.filter((item) => item.group === group).map((item) => (
          <button
            key={item.id}
            type="button"
            data-palette={item.id}
            className="theme-card"
            aria-pressed={activeTheme === item.id}
            onClick={() => updateSettings({ theme: item.id, autoSeason: false, dailyTheme: false })}
          >
            <span className="theme-card-sky">
              <DueMoon days={4} size={46} />
              {activeTheme === item.id && <span className="theme-card-check"><Check size={15} strokeWidth={2.5} aria-hidden="true" /></span>}
            </span>
            <span className="flex w-full flex-1 flex-col p-4">
              <span className="block font-serif text-2xl text-ink">{item.name}</span>
              <span className="mt-1 block text-sm leading-snug text-muted">{item.description}</span>
              {'season' in item && <span className="mt-1 block text-xs text-muted">{item.season}</span>}
              <span className="mt-auto flex gap-1.5 pt-3" aria-hidden="true">
                {['primary', 'primary-soft', 'accent', 'accent-soft'].map((color) => (
                  <i key={color} className="h-5 flex-1 rounded-xl" style={{ background: `var(--${color})` }} />
                ))}
              </span>
            </span>
          </button>
        ))}
      </div>
      </div>
      ))}
    </section>
  );
}
