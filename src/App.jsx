import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { createInitialState, DEFAULT_STATE, normalizeState, STORAGE_KEY, THEME_KEY } from './data';
import AppHeader from './components/AppHeader';
import { ConfirmModal } from './components/finance-shared';
import Dashboard from './tabs/DashboardTab';
import TransactionsTab from './tabs/TransactionsTab';
import CardsTab from './tabs/CardsTab';
import FixedExpensesTab from './tabs/FixedExpensesTab';

function App() {
  const [data, setData] = useState(createInitialState);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [userFilter, setUserFilter] = useState('Todos');
  const [defaultUser, setDefaultUser] = useState('Jonnas');
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch (error) {
      console.warn('Não foi possível carregar a preferência de tema.', error);
      return false;
    }
  });
  const [toast, setToast] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback(message => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2800);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark-mode', darkMode);
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch (error) {
      console.warn('Não foi possível salvar a preferência de tema.', error);
      notify('Não foi possível salvar a preferência de tema.');
    }
  }, [darkMode, notify]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Não foi possível salvar os dados financeiros.', error);
      notify('Não foi possível salvar os dados. Verifique o armazenamento do navegador.');
    }
  }, [data, notify]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const askConfirm = useCallback((title, message, action) => setConfirmation({ title, message, action }), []);
  const updateData = useCallback((key, updater) => {
    setData(previous => ({ ...previous, [key]: typeof updater === 'function' ? updater(previous[key]) : updater }));
  }, []);

  function selectUser(person) {
    setUserFilter(person);
    if (person !== 'Todos') setDefaultUser(person);
  }

  function confirmAction() {
    const action = confirmation?.action;
    setConfirmation(null);
    action?.();
  }

  function restoreDemo() {
    askConfirm('Restaurar dados de exemplo', 'Isso substituirá seus lançamentos atuais pelos dados iniciais de exemplo. Continuar?', () => {
      setData(structuredClone(DEFAULT_STATE));
      setUserFilter('Todos');
      setDefaultUser('Jonnas');
      notify('Dados de exemplo restaurados.');
    });
  }

  function clearAll() {
    askConfirm('Limpar todos os dados', 'Isso apagará todos os ganhos, gastos, cartões e compras cadastrados.', () => {
      setData({ pessoas: ['Jonnas', 'Lídia'], gastosFixos: [], ganhos: [], gastos: [], cartoes: [], comprasCartao: [] });
      setUserFilter('Todos');
      setDefaultUser('Jonnas');
      notify('Todos os dados foram limpos.');
    });
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'conta-a2-backup.json';
    link.click();
    URL.revokeObjectURL(url);
    notify('Backup exportado.');
  }

  async function importBackup(file) {
    try {
      const backup = normalizeState(JSON.parse(await file.text()));
      askConfirm('Importar backup', 'Isso substituirá os dados deste navegador pelos dados do arquivo selecionado. Continuar?', () => {
        setData(backup);
        setUserFilter('Todos');
        setDefaultUser('Jonnas');
        notify('Backup importado.');
      });
    } catch (error) {
      console.error('Não foi possível importar o backup.', error);
      notify(error instanceof Error ? error.message : 'Não foi possível importar o backup.');
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <AppHeader
        people={data.pessoas}
        userFilter={userFilter}
        onUserFilter={selectUser}
        month={month}
        year={year}
        onMonth={setMonth}
        onYear={setYear}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode(value => !value)}
        activeTab={activeTab}
        onTab={setActiveTab}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className={activeTab === 'dashboard' ? '' : 'hidden'}>
          <Dashboard data={data} userFilter={userFilter} month={month} year={year} darkMode={darkMode} onRestore={restoreDemo} onClear={clearAll} onExport={exportBackup} onImport={importBackup} active={activeTab === 'dashboard'} />
        </div>
        <div className={activeTab === 'ganhos' ? '' : 'hidden'}>
          <TransactionsTab kind="income" data={data} setData={setData} userFilter={userFilter} defaultUser={defaultUser} notify={notify} askConfirm={askConfirm} />
        </div>
        <div className={activeTab === 'gastos' ? '' : 'hidden'}>
          <TransactionsTab kind="expense" data={data} setData={setData} userFilter={userFilter} defaultUser={defaultUser} notify={notify} askConfirm={askConfirm} />
        </div>
        <div className={activeTab === 'cartao' ? '' : 'hidden'}>
          <CardsTab data={data} setData={setData} userFilter={userFilter} defaultUser={defaultUser} setDefaultUser={setDefaultUser} setUserFilter={setUserFilter} month={month} year={year} notify={notify} askConfirm={askConfirm} />
        </div>
        <div className={activeTab === 'fixos' ? '' : 'hidden'}>
          <FixedExpensesTab data={data} setData={setData} userFilter={userFilter} defaultUser={defaultUser} notify={notify} askConfirm={askConfirm} />
        </div>
      </main>
      <ConfirmModal confirmation={confirmation} onCancel={() => setConfirmation(null)} onConfirm={confirmAction} />
      {toast && <div role="status" className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"><CheckCircle2 size={16} className="text-emerald-400" />{toast}</div>}
    </div>
  );
}

export default App;
