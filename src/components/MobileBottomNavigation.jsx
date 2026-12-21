import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, CalendarClock, CreditCard, Home, List, LogOut, Moon, MoreHorizontal, Plus, Sun, X } from 'lucide-react';

const quickActions = [
  { id: 'ganhos', label: 'Receitas', Icon: ArrowUpRight, color: 'mobile-action-income' },
  { id: 'gastos', label: 'Despesas', Icon: ArrowDownRight, color: 'mobile-action-expense' },
  { id: 'cartao', label: 'Compra no cartão', Icon: CreditCard, color: 'mobile-action-card' },
  { id: 'fixos', label: 'Gasto Fixo', Icon: CalendarClock, color: 'mobile-action-fixed' }
];

export default function MobileBottomNavigation({ activeTab, onSelect, onOpenTransactionEntry, onOpenCardEntry, onOpenFixedEntry, darkMode, onToggleTheme, onSignOut, onInstall, isInstalled }) {
  const [menu, setMenu] = useState('');

  useEffect(() => {
    if (!menu) return undefined;
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenu('');
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menu]);

  function chooseTab(tab) {
    setMenu('');
    onSelect(tab);
  }

  const panelTitle = menu === 'actions' ? 'Adicionar lançamento' : menu === 'planning' ? 'Planejamento' : 'Mais opções';
  const isPlanningActive = ['cartao', 'fixos', 'manage-card', 'manage-fixed'].includes(activeTab);

  return (
    <>
      {menu && (
        <>
          <button type="button" className="mobile-nav-backdrop" onClick={() => setMenu('')} aria-label="Fechar menu" />
          <section className={`mobile-nav-panel ${menu === 'actions' ? 'is-actions-panel' : 'is-more-panel'}`} role="dialog" aria-modal="true" aria-label={panelTitle}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">{panelTitle}</h2>
              <button type="button" onClick={() => setMenu('')} className="mobile-panel-close" aria-label="Fechar">
                <X size={20} />
              </button>
            </div>
            {menu === 'actions' && (
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map(({ id, label, Icon, color }, index) => (
                  <button type="button" key={id} style={{ '--action-index': index }} onClick={() => {
                    if (id === 'cartao') {
                      setMenu('');
                      onOpenCardEntry();
                    } else if (id === 'fixos') {
                      setMenu('');
                      onOpenFixedEntry();
                    } else {
                      setMenu('');
                      onOpenTransactionEntry(id === 'ganhos' ? 'income' : 'expense');
                    }
                  }} className="mobile-quick-action">
                    <span className={`mobile-quick-icon ${color}`}><Icon size={22} /></span>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}
            {menu === 'planning' && (
              <div className="space-y-1">
                <button type="button" onClick={() => chooseTab('manage-card')} className="mobile-panel-link">
                  <CreditCard size={19} /><span>Cartões de Crédito</span>
                </button>
                <button type="button" onClick={() => chooseTab('fixos')} className="mobile-panel-link">
                  <CalendarClock size={19} /><span>Gastos Fixos</span>
                </button>
              </div>
            )}
            {menu === 'more' && (
              <div className="space-y-1">
                <p className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Gerenciar lançamentos</p>
                <button type="button" onClick={() => chooseTab('manage-income')} className="mobile-panel-link">
                  <ArrowUpRight size={19} /><span>Editar/remover receitas</span>
                </button>
                <button type="button" onClick={() => chooseTab('manage-expense')} className="mobile-panel-link">
                  <ArrowDownRight size={19} /><span>Editar/remover despesas</span>
                </button>
                <button type="button" onClick={() => chooseTab('manage-card')} className="mobile-panel-link">
                  <CreditCard size={19} /><span>Editar/remover compras no cartão</span>
                </button>
                <button type="button" onClick={() => chooseTab('manage-fixed')} className="mobile-panel-link">
                  <CalendarClock size={19} /><span>Editar/remover gastos fixos</span>
                </button>
                <button type="button" onClick={() => chooseTab('cartao')} className="mobile-panel-link">
                  <CreditCard size={19} /><span>Gerenciar cartões de crédito</span>
                </button>
                <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Preferências</p>
                <button type="button" onClick={() => { onToggleTheme(); setMenu(''); }} className="mobile-panel-link">
                  {darkMode ? <Sun size={19} /> : <Moon size={19} />}
                  <span>{darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}</span>
                </button>
                {!isInstalled && (
                  <button type="button" onClick={() => { setMenu(''); onInstall(); }} className="mobile-panel-link">
                    <Plus size={19} /><span>Instalar aplicativo</span>
                  </button>
                )}
                <button type="button" onClick={() => { setMenu(''); onSignOut(); }} className="mobile-panel-link mobile-panel-signout">
                  <LogOut size={19} /><span>Sair da conta</span>
                </button>
              </div>
            )}
          </section>
        </>
      )}
      <nav className="mobile-bottom-nav" aria-label="Navegação inferior">
        <button type="button" onClick={() => chooseTab('dashboard')} className={`mobile-nav-item${activeTab === 'dashboard' ? ' is-active' : ''}`} aria-current={activeTab === 'dashboard' ? 'page' : undefined}>
          <Home size={21} /><span>Principal</span>
        </button>
        <button type="button" onClick={() => chooseTab('historico')} className={`mobile-nav-item${activeTab === 'historico' ? ' is-active' : ''}`} aria-current={activeTab === 'historico' ? 'page' : undefined}>
          <List size={21} /><span>Transações</span>
        </button>
        <button type="button" onClick={() => setMenu(menu === 'actions' ? '' : 'actions')} className={`mobile-nav-item mobile-nav-add${menu === 'actions' ? ' is-open' : ''}`} aria-label={menu === 'actions' ? 'Fechar ações rápidas' : 'Adicionar lançamento'} aria-expanded={menu === 'actions'}>
          <span className="mobile-nav-add-icon">
            <Plus className="mobile-add-plus" size={29} />
            <X className="mobile-add-close" size={29} />
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMenu(menu === 'planning' ? '' : 'planning')}
          className={`mobile-nav-item${menu === 'planning' || isPlanningActive ? ' is-active' : ''}`}
          aria-current={isPlanningActive ? 'page' : undefined}
          aria-haspopup="dialog"
          aria-expanded={menu === 'planning'}
        >
          <CalendarClock size={21} /><span>Planejamento</span>
        </button>
        <button type="button" onClick={() => setMenu(menu === 'more' ? '' : 'more')} className={`mobile-nav-item${(activeTab.startsWith('manage-') && !['manage-card', 'manage-fixed'].includes(activeTab)) || menu === 'more' ? ' is-active' : ''}`} aria-expanded={menu === 'more'}>
          <MoreHorizontal size={22} /><span>Mais</span>
        </button>
      </nav>
    </>
  );
}
