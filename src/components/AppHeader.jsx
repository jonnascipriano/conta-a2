import { CalendarDays, CalendarClock, ChevronLeft, ChevronRight, CreditCard, Download, History, LayoutDashboard, LogOut, Moon, Sun, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { isAdditionalPerson, MONTH_FULL_NAMES, OTHER_PEOPLE_FILTER } from '../data';

const tabs = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'historico', label: 'Histórico de Transações', Icon: History },
  { id: 'ganhos', label: 'Ganhos', Icon: TrendingUp },
  { id: 'gastos', label: 'Gastos', Icon: TrendingDown },
  { id: 'cartao', label: 'Cartão de Crédito', Icon: CreditCard },
  { id: 'fixos', label: 'Gastos Fixos', Icon: CalendarClock }
];

export function AppNavigation({ activeTab, onTab }) {
  return (
    <nav className="app-navigation" aria-label="Navegação principal">
      {tabs.map(({ id, label, Icon }) => (
        <button
          type="button"
          key={id}
          onClick={() => onTab(id)}
          aria-current={activeTab === id ? 'page' : undefined}
          className={`inline-flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-left text-sm font-medium transition ${activeTab === id ? 'nav-active' : 'nav-inactive'}`}
        >
          <Icon size={18} />{label}
        </button>
      ))}
    </nav>
  );
}

export function AppHeader({ people, userFilter, onUserFilter, month, year, onMonth, onYear, darkMode, onToggleTheme, userEmail, syncStatus, onSignOut, onInstall, isInstalled }) {
  const years = Array.from({ length: 11 }, (_, index) => year - 5 + index);
  const personFilters = ['Todos', 'Jonnas', 'Lídia', ...(people.some(isAdditionalPerson) ? [OTHER_PEOPLE_FILTER] : [])];

  function changeMonth(offset) {
    const selectedDate = new Date(year, month - 1 + offset, 1);
    onMonth(selectedDate.getMonth() + 1);
    onYear(selectedDate.getFullYear());
  }

  return (
    <header className="app-header sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="app-header-inner flex flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="app-brand flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm"><Wallet size={20} /></div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold leading-tight tracking-tight text-slate-900">Conta A2</h1>
              <p className="app-brand-subtitle text-xs text-slate-500">Sua vida financeira em equilíbrio</p>
            </div>
          </div>
          <div className="app-header-controls flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end sm:gap-3">
            <div className="app-person-filters inline-flex max-w-full min-w-0 overflow-x-auto rounded-lg bg-slate-100 p-1" role="group" aria-label="Filtro de usuário">
              {personFilters.map(person => (
                <button
                  type="button"
                  key={person}
                  onClick={() => onUserFilter(person)}
                  aria-pressed={userFilter === person}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${userFilter === person ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  {person}
                </button>
              ))}
            </div>
            <div className="app-date-control flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5" role="group" aria-label="Selecionar período">
              <CalendarDays size={16} className="text-slate-500" />
              <button type="button" onClick={() => changeMonth(-1)} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" aria-label="Mês anterior">
                <ChevronLeft size={17} />
              </button>
              <select aria-label="Mês" value={month} onChange={event => onMonth(Number(event.target.value))} className="min-w-0 cursor-pointer bg-transparent text-xs font-semibold text-slate-800 focus:outline-none">
                {MONTH_FULL_NAMES.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
              </select>
              <span className="text-xs text-slate-400">/</span>
              <select aria-label="Ano" value={year} onChange={event => onYear(Number(event.target.value))} className="cursor-pointer bg-transparent text-xs font-semibold text-slate-800 focus:outline-none">
                {years.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
              <button type="button" onClick={() => changeMonth(1)} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" aria-label="Próximo mês">
                <ChevronRight size={17} />
              </button>
            </div>
            <button type="button" onClick={onToggleTheme} className="app-header-theme inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200" aria-label={darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'} aria-pressed={darkMode}>
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            {!isInstalled && (
              <button type="button" onClick={onInstall} className="app-header-install mobile-install-button h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700" aria-label="Instalar app">
                <Download size={15} /> Instalar app
              </button>
            )}
            <div className="app-header-sync flex items-center gap-2 rounded-lg bg-slate-100 px-2.5 py-1.5">
              <span className={`h-2 w-2 rounded-full ${syncStatus === 'sync-error' ? 'bg-rose-500' : syncStatus === 'saving' ? 'bg-amber-500' : 'bg-emerald-500'}`} aria-hidden="true" />
              <span className="hidden text-xs text-slate-600 sm:inline">{syncStatus === 'saving' ? 'Salvando...' : syncStatus === 'sync-error' ? 'Sem sincronização' : 'Sincronizado'}</span>
            </div>
            <span className="app-header-email hidden max-w-36 truncate text-xs text-slate-500 xl:inline" title={userEmail}>{userEmail}</span>
            <button type="button" onClick={onSignOut} className="app-header-signout inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200" aria-label="Sair da conta">
              <LogOut size={15} /> <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
export default AppHeader;
