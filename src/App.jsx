import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { createEmptyState, DEFAULT_STATE, getPurchaseParticipants, normalizeState, OTHER_PEOPLE_FILTER, readSavedState, THEME_KEY } from './data';
import {
  initializeFinance,
  isAllowedEmail,
  logout,
  observeAuth,
  subscribeToFinance,
  updateFinance
} from './firebase';
import AppHeader, { AppNavigation } from './components/AppHeader';
import MobileBottomNavigation from './components/MobileBottomNavigation';
import AuthPanel from './components/AuthPanel';
import { ConfirmModal } from './components/finance-shared';
import Dashboard from './tabs/DashboardTab';
import TransactionsTab from './tabs/TransactionsTab';
import CardsTab from './tabs/CardsTab';
import FixedExpensesTab from './tabs/FixedExpensesTab';
import TransactionHistoryTab from './tabs/TransactionHistoryTab';
import RecordManagementTab from './tabs/RecordManagementTab';

function App() {
  const [data, setData] = useState(createEmptyState);
  const [localMigrationData] = useState(readSavedState);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState('signed-out');
  const [syncError, setSyncError] = useState('');
  const [hasCloudData, setHasCloudData] = useState(false);
  const [setupBusy, setSetupBusy] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [transactionEntryMode, setTransactionEntryMode] = useState('');
  const [cardPurchaseEntryOpen, setCardPurchaseEntryOpen] = useState(false);
  const [fixedExpenseEntryOpen, setFixedExpenseEntryOpen] = useState(false);
  const [entryReturnTab, setEntryReturnTab] = useState('dashboard');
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
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => (
    window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
  ));
  const toastTimer = useRef(null);

  const notify = useCallback((message, duration = 2800) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), duration);
  }, []);

  useEffect(() => {
    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      setInstallPrompt(event);
    }

    function handleAppInstalled() {
      setInstallPrompt(null);
      setIsInstalled(true);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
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
    let unsubscribeFinance = null;
    const unsubscribeAuth = observeAuth(currentUser => {
      unsubscribeFinance?.();
      unsubscribeFinance = null;
      setUser(currentUser);
      setAuthLoading(false);
      setSyncError('');

      if (!currentUser) {
        setData(createEmptyState());
        setHasCloudData(false);
        setSyncStatus('signed-out');
        return;
      }

      if (!isAllowedEmail(currentUser.email) || !currentUser.emailVerified) {
        setData(createEmptyState());
        setHasCloudData(false);
        setSyncStatus('signed-out');
        return;
      }

      setHasCloudData(false);
      setData(createEmptyState());
      setSyncStatus('loading');
      unsubscribeFinance = subscribeToFinance(
        remoteData => {
          if (remoteData) {
            setData(remoteData);
            setHasCloudData(true);
            setSyncStatus('ready');
          } else {
            setHasCloudData(false);
            setSyncStatus('setup-needed');
          }
        },
        error => {
          console.error('Não foi possível sincronizar os dados do Firestore.', error);
          setSyncError('Não foi possível carregar ou sincronizar os dados do Firestore. Verifique a conexão e as regras de acesso.');
          setSyncStatus('sync-error');
        }
      );
    }, error => {
      console.error('Não foi possível verificar a sessão do Firebase Authentication.', error);
      setSyncError('Não foi possível verificar sua sessão. Atualize a página e tente novamente.');
      setAuthLoading(false);
      setSyncStatus('sync-error');
    });

    return () => {
      unsubscribeAuth();
      unsubscribeFinance?.();
      clearTimeout(toastTimer.current);
    };
  }, []);

  const setSyncedData = useCallback(updater => {
    if (syncStatus !== 'ready' && syncStatus !== 'saving') {
      notify('Os dados não foram alterados porque a conexão com o banco não está pronta.');
      return;
    }
    setSyncStatus('saving');
    updateFinance(updater).then(nextData => {
      setData(nextData);
      setSyncError('');
      setSyncStatus('ready');
      notify('Alterações sincronizadas.');
    }).catch(error => {
      console.error('Não foi possível salvar os dados no Firestore.', error);
      setSyncError('A última alteração não foi sincronizada. Não continue editando até recuperar a conexão.');
      setSyncStatus('sync-error');
      notify('Falha ao sincronizar. Atualize a página antes de continuar.');
    });
  }, [notify, syncStatus]);

  const askConfirm = useCallback((title, message, action) => setConfirmation({ title, message, action }), []);

  function selectUser(person) {
    setUserFilter(person);
    if (person !== 'Todos' && person !== OTHER_PEOPLE_FILTER) setDefaultUser(person);
  }

  function openCardPurchaseEntry() {
    setEntryReturnTab(activeTab);
    setActiveTab('cartao');
    setCardPurchaseEntryOpen(true);
  }

  function openTransactionEntry(kind) {
    setEntryReturnTab(activeTab);
    setActiveTab(kind === 'income' ? 'ganhos' : 'gastos');
    setTransactionEntryMode(kind);
  }

  function closeTransactionEntry() {
    setTransactionEntryMode('');
    setActiveTab(entryReturnTab);
  }

  function closeCardPurchaseEntry() {
    setCardPurchaseEntryOpen(false);
    setActiveTab(entryReturnTab);
  }

  function manageCardsFromEntry() {
    setCardPurchaseEntryOpen(false);
    setActiveTab('cartao');
  }

  function openFixedExpenseEntry() {
    setEntryReturnTab(activeTab);
    setActiveTab('fixos');
    setFixedExpenseEntryOpen(true);
  }

  function closeFixedExpenseEntry() {
    setFixedExpenseEntryOpen(false);
    setActiveTab(entryReturnTab);
  }

  function confirmAction() {
    const action = confirmation?.action;
    setConfirmation(null);
    action?.();
  }

  function restoreDemo() {
    askConfirm('Restaurar dados de exemplo', 'Isso substituirá os dados compartilhados atuais pelos dados iniciais de exemplo. Continuar?', () => {
      setSyncedData(structuredClone(DEFAULT_STATE));
      setUserFilter('Todos');
      setDefaultUser('Jonnas');
    });
  }

  function clearAll() {
    askConfirm('Limpar todos os dados', 'Isso apagará os dados financeiros compartilhados de Jonnas e Lídia.', () => {
      setSyncedData(createEmptyState());
      setUserFilter('Todos');
      setDefaultUser('Jonnas');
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
      askConfirm('Importar backup', 'Isso substituirá todos os dados financeiros compartilhados pelo conteúdo do arquivo selecionado. Continuar?', () => {
        setSyncedData(backup);
        setUserFilter('Todos');
        setDefaultUser('Jonnas');
      });
    } catch (error) {
      console.error('Não foi possível importar o backup.', error);
      notify(error instanceof Error ? error.message : 'Não foi possível importar o backup.');
    }
  }

  async function initializeCloud(useLocalData) {
    setSetupBusy(true);
    setSyncStatus('initializing');
    setSyncError('');
    try {
      const initialData = useLocalData && localMigrationData ? localMigrationData : createEmptyState();
      const persistedData = await initializeFinance(initialData);
      setData(persistedData);
      setHasCloudData(true);
      setSyncStatus('ready');
      notify(useLocalData ? 'Dados locais sincronizados ou base existente carregada.' : 'Dados compartilhados prontos.');
    } catch (error) {
      console.error('Não foi possível inicializar os dados compartilhados.', error);
      setSyncError('Não foi possível inicializar o banco. Nenhum dado foi apagado; verifique as regras e tente novamente.');
      setSyncStatus('sync-error');
    } finally {
      setSetupBusy(false);
    }
  }

  async function handleSignOut() {
    try {
      await logout();
    } catch (error) {
      console.error('Não foi possível encerrar a sessão.', error);
      notify('Não foi possível sair. Tente novamente.');
    }
  }

  async function handleInstall() {
    if (!installPrompt) {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      notify(
        isIOS
          ? 'No Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.'
          : 'Abra o menu do navegador e escolha “Instalar app” ou “Adicionar à tela inicial”.',
        7000
      );
      return;
    }

    try {
      const promptEvent = installPrompt;
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      setInstallPrompt(null);
      if (outcome === 'dismissed') notify('Instalação cancelada.');
    } catch (error) {
      console.error('Não foi possível abrir a instalação do app.', error);
      notify('Não foi possível iniciar a instalação. Tente pelo menu do navegador.');
    }
  }

  const peopleForHeader = [...new Set([
    ...data.pessoas,
    ...data.comprasCartao.flatMap(purchase => getPurchaseParticipants(purchase).map(({ usuario }) => usuario))
  ])];

  if (!user || !user.emailVerified || !isAllowedEmail(user.email)) {
    return <AuthPanel user={user} authLoading={authLoading} onSignOut={handleSignOut} />;
  }

  if (syncStatus === 'loading' || syncStatus === 'signed-out') {
    return <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4"><p role="status" className="text-sm text-slate-600">Conectando aos dados compartilhados...</p></main>;
  }

  if (syncStatus === 'sync-error' && !hasCloudData) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <section className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-7 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Falha na conexão segura</h1>
          <p role="alert" className="mt-2 text-sm leading-relaxed text-rose-800">{syncError}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Tentar novamente</button>
          <button type="button" onClick={handleSignOut} className="ml-2 mt-5 rounded-lg px-4 py-2 text-sm font-medium text-slate-500">Sair</button>
        </section>
      </main>
    );
  }

  if (syncStatus === 'setup-needed' || syncStatus === 'initializing') {
    const itemCount = localMigrationData
      ? localMigrationData.gastosFixos.length + localMigrationData.ganhos.length + localMigrationData.gastos.length + localMigrationData.cartoes.length + localMigrationData.comprasCartao.length
      : 0;
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Preparar dados compartilhados</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">O Firestore está vazio. Escolha como iniciar. Essa escolha só cria o banco se ele ainda não tiver sido inicializado por outro membro.</p>
          {localMigrationData && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">{itemCount} itens encontrados neste navegador</p>
              <p className="mt-1 text-xs leading-relaxed text-amber-800">Revise os dados antes de importar: uma instalação anterior pode ter incluído lançamentos de demonstração. Os dados locais existentes não serão apagados.</p>
              <button type="button" disabled={setupBusy} onClick={() => initializeCloud(true)} className="mt-3 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{setupBusy ? 'Preparando...' : 'Importar dados deste navegador'}</button>
            </div>
          )}
          <div className="mt-4 rounded-xl border border-slate-200 p-4">
            <p className="text-sm font-semibold text-slate-800">Iniciar sem dados</p>
            <p className="mt-1 text-xs text-slate-500">Cria uma base compartilhada vazia, sem lançar dados de demonstração.</p>
            <button type="button" disabled={setupBusy} onClick={() => initializeCloud(false)} className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">{setupBusy ? 'Preparando...' : 'Começar sem dados'}</button>
          </div>
          {syncError && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{syncError}</p>}
          <button type="button" onClick={handleSignOut} className="mt-5 text-sm font-medium text-slate-500 hover:text-slate-800">Sair da conta</button>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <AppHeader
        people={peopleForHeader}
        userFilter={userFilter}
        onUserFilter={selectUser}
        month={month}
        year={year}
        onMonth={setMonth}
        onYear={setYear}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode(value => !value)}
        userEmail={user.email}
        syncStatus={syncStatus}
        onSignOut={handleSignOut}
        onInstall={handleInstall}
        isInstalled={isInstalled}
      />
      {syncError && <div role="alert" className="bg-rose-100 px-4 py-2 text-center text-sm text-rose-800">{syncError}</div>}
      <div className="flex w-full flex-1">
        <AppNavigation activeTab={activeTab} onTab={setActiveTab} />
        <main className="app-main mx-auto w-full min-w-0 max-w-7xl flex-1 px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
          <div className={activeTab === 'dashboard' ? '' : 'hidden'}>
            <Dashboard data={data} setData={setSyncedData} userFilter={userFilter} month={month} year={year} darkMode={darkMode} onRestore={restoreDemo} onClear={clearAll} onExport={exportBackup} onImport={importBackup} notify={notify} askConfirm={askConfirm} active={activeTab === 'dashboard'} onNavigate={setActiveTab} />
          </div>
          <div className={activeTab === 'historico' ? '' : 'hidden'}>
            <TransactionHistoryTab data={data} userFilter={userFilter} />
          </div>
          <div className={activeTab === 'ganhos' ? '' : 'hidden'}>
            <TransactionsTab kind="income" data={data} setData={setSyncedData} userFilter={userFilter} defaultUser={defaultUser} notify={notify} askConfirm={askConfirm} entryMode={transactionEntryMode === 'income'} onCloseEntry={closeTransactionEntry} />
          </div>
          <div className={activeTab === 'gastos' ? '' : 'hidden'}>
            <TransactionsTab kind="expense" data={data} setData={setSyncedData} userFilter={userFilter} defaultUser={defaultUser} notify={notify} askConfirm={askConfirm} entryMode={transactionEntryMode === 'expense'} onCloseEntry={closeTransactionEntry} />
          </div>
          <div className={activeTab === 'cartao' ? '' : 'hidden'}>
            <CardsTab data={data} setData={setSyncedData} userFilter={userFilter} defaultUser={defaultUser} setDefaultUser={setDefaultUser} setUserFilter={setUserFilter} month={month} year={year} notify={notify} askConfirm={askConfirm} purchaseEntryMode={cardPurchaseEntryOpen} onClosePurchaseEntry={closeCardPurchaseEntry} onManageCards={manageCardsFromEntry} />
          </div>
          <div className={activeTab === 'fixos' ? '' : 'hidden'}>
            <FixedExpensesTab data={data} setData={setSyncedData} userFilter={userFilter} defaultUser={defaultUser} notify={notify} askConfirm={askConfirm} entryMode={fixedExpenseEntryOpen} onCloseEntry={closeFixedExpenseEntry} onAddFixed={openFixedExpenseEntry} />
          </div>
          {activeTab.startsWith('manage-') && (
            <RecordManagementTab
              key={activeTab}
              kind={activeTab.slice('manage-'.length)}
              data={data}
              setData={setSyncedData}
              userFilter={userFilter}
              notify={notify}
              askConfirm={askConfirm}
            />
          )}
        </main>
      </div>
      <MobileBottomNavigation
        activeTab={activeTab}
        onSelect={setActiveTab}
        onOpenTransactionEntry={openTransactionEntry}
        onOpenCardEntry={openCardPurchaseEntry}
        onOpenFixedEntry={openFixedExpenseEntry}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode(value => !value)}
        onSignOut={handleSignOut}
        onInstall={handleInstall}
        isInstalled={isInstalled}
      />
      <ConfirmModal confirmation={confirmation} onCancel={() => setConfirmation(null)} onConfirm={confirmAction} />
      {toast && <div role="status" className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"><CheckCircle2 size={16} className="text-emerald-400" />{toast}</div>}
    </div>
  );
}

export default App;
