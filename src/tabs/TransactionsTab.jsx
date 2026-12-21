import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, CalendarDays, Check, CreditCard as CreditCardEntryIcon, Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
import { EXPENSE_CATEGORIES, formatBRL, formatDateBR, generateId, getTodayISO, INCOME_CATEGORIES, matchesPersonFilter, PAYMENT_TYPES } from '../data';
import { buttonClass, cardClass, Field, inputClass, smallInputClass, UserBadge, UserChoices } from '../components/finance-shared';

export function TransactionsTab({ kind, data, setData, userFilter, defaultUser, notify, askConfirm, entryMode = false, onCloseEntry }) {
  const income = kind === 'income';
  const collection = income ? 'ganhos' : 'gastos';
  const title = income ? 'Ganho' : 'Gasto';
  const color = income ? 'emerald' : 'rose';
  const categories = income ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [form, setForm] = useState(() => blankTransaction(defaultUser, income));
  const [editingId, setEditingId] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [paymentFilter, setPaymentFilter] = useState('Todos');
  const [dateMode, setDateMode] = useState('');

  useEffect(() => {
    if (!editingId) setForm(current => ({ ...current, usuario: defaultUser }));
  }, [defaultUser, editingId]);

  useEffect(() => {
    if (entryMode) {
      setDateMode('');
      setEditingId('');
      setForm({ ...blankTransaction(defaultUser, income), data: '' });
    }
  }, [entryMode, defaultUser, income]);

  function resetForm() {
    setForm(blankTransaction(defaultUser, income));
    setEditingId('');
  }

  function submit(event) {
    event.preventDefault();
    const value = Number(form.valor);
    if (!form.descricao.trim() || !Number.isFinite(value) || value <= 0 || !form.data) return;
    const payload = income
      ? { usuario: form.usuario, valor: value, data: form.data, descricao: form.descricao.trim(), categoria: form.categoria, observacoes: form.observacoes.trim() }
      : { usuario: form.usuario, valor: value, data: form.data, descricao: form.descricao.trim(), categoria: form.categoria, pagamento: form.pagamento, observacoes: form.observacoes.trim() };
    setData(previous => ({
      ...previous,
      [collection]: editingId
        ? previous[collection].map(item => item.id === editingId ? { ...item, ...payload } : item)
        : [...previous[collection], { id: generateId(income ? 'g' : 'd'), criadoEm: new Date().toISOString(), ...payload }]
    }));
    notify(editingId ? `${title} atualizado!` : `${title} adicionado!`);
    resetForm();
    if (entryMode) onCloseEntry();
  }

  function chooseDate(date, mode) {
    setForm(current => ({ ...current, data: date }));
    setDateMode(mode);
  }

  function chooseOtherDate() {
    setForm(current => ({ ...current, data: '' }));
    setDateMode('other');
  }

  function edit(item) {
    setEditingId(item.id);
    setForm({
      usuario: item.usuario,
      valor: String(item.valor),
      data: item.data,
      descricao: item.descricao,
      categoria: item.categoria,
      pagamento: item.pagamento || PAYMENT_TYPES[0],
      observacoes: item.observacoes || ''
    });
  }

  function remove(item) {
    askConfirm(`Excluir ${title.toLowerCase()}`, `Tem certeza que deseja remover este ${title.toLowerCase()}?`, () => {
      setData(previous => ({
        ...previous,
        [collection]: previous[collection].filter(entry => entry.id !== item.id),
        ...(income ? {} : {
          gastosFixos: previous.gastosFixos.map(fixed => ({
            ...fixed,
            pagamentos: fixed.pagamentos.filter(payment => payment.gastoId !== item.id)
          }))
        })
      }));
      if (editingId === item.id) resetForm();
      notify(`${title} excluído.`);
    });
  }

  const filtered = data[collection]
    .filter(item => matchesPersonFilter(item.usuario, userFilter))
    .filter(item => categoryFilter === 'Todas' || item.categoria === categoryFilter)
    .filter(item => income || paymentFilter === 'Todos' || item.pagamento === paymentFilter)
    .filter(item => !search || item.descricao.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR')) || (item.observacoes || '').toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR')))
    .sort((a, b) => b.data.localeCompare(a.data));
  const total = filtered.reduce((sum, item) => sum + Number(item.valor), 0);
  const accent = income ? 'emerald' : 'rose';
  const todayISO = getTodayISO();
  const yesterday = new Date(`${todayISO}T12:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayISO = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  const hasValidAmount = Number.isFinite(Number(form.valor)) && Number(form.valor) > 0;
  const hasValidDate = Boolean(form.data && dateMode);
  const hasDescription = form.descricao.trim().length > 0;
  const readyToSave = Boolean(hasDescription && hasValidAmount && hasValidDate);

  if (entryMode) {
    return createPortal(
      <section className="mobile-card-entry-screen mobile-transaction-entry-screen" aria-label={`Nova ${title.toLowerCase()}`}>
        <header className="mobile-card-entry-header">
          <button type="button" onClick={onCloseEntry} className="mobile-card-back" aria-label="Voltar">
            <ArrowLeft size={25} />
          </button>
          <h1>Nova {income ? 'receita' : 'despesa'}</h1>
        </header>
        <form onSubmit={submit} className="mobile-card-entry-form">
          <div className="mobile-card-amount">
            <label htmlFor={`mobile-transaction-amount-${kind}`}>Valor da {income ? 'receita' : 'despesa'}</label>
            <div className="mobile-card-amount-control">
              <span>R$</span>
              <input
                id={`mobile-transaction-amount-${kind}`}
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.valor}
                onChange={event => setForm(current => ({ ...current, valor: event.target.value }))}
                placeholder="0,00"
                inputMode="decimal"
              />
            </div>
          </div>
          <div className="mobile-card-entry-fields">
            {!hasValidAmount && <p className="mobile-entry-prompt">Adicione um valor</p>}
            {hasValidAmount && (
              <div className="mobile-card-entry-row">
                <CalendarDays size={22} />
                <div className="mobile-card-date-choices">
                  <span className="sr-only">Data do lançamento</span>
                  <button type="button" className={dateMode === 'today' ? 'is-selected' : ''} onClick={() => chooseDate(todayISO, 'today')}>Hoje</button>
                  <button type="button" className={dateMode === 'yesterday' ? 'is-selected' : ''} onClick={() => chooseDate(yesterdayISO, 'yesterday')}>Ontem</button>
                  <button type="button" className={dateMode === 'other' ? 'is-selected' : ''} onClick={chooseOtherDate}>Outros...</button>
                </div>
                {dateMode === 'other' && (
                  <input aria-label="Data do lançamento" className="mobile-card-other-date" type="date" value={form.data} onChange={event => setForm(current => ({ ...current, data: event.target.value }))} required />
                )}
              </div>
            )}
            {hasValidAmount && hasValidDate && (
              <label className="mobile-card-entry-row">
                <span className="mobile-card-row-icon" aria-hidden="true">Aa</span>
                <input className="mobile-card-line-input" required value={form.descricao} onChange={event => setForm(current => ({ ...current, descricao: event.target.value }))} placeholder="Descrição" />
              </label>
            )}
            {hasValidAmount && hasValidDate && hasDescription && (
              <label className="mobile-card-entry-row">
                <span className="mobile-card-row-icon"><Tag size={20} /></span>
                <select className="mobile-card-line-input" value={form.categoria} onChange={event => setForm(current => ({ ...current, categoria: event.target.value }))} aria-label="Categoria">
                  {categories.map(category => <option key={category}>{category}</option>)}
                </select>
              </label>
            )}
            {hasValidAmount && hasValidDate && hasDescription && !income && (
              <label className="mobile-card-entry-row">
                <span className="mobile-card-row-icon"><CreditCardEntryIcon /></span>
                <select className="mobile-card-line-input" value={form.pagamento} onChange={event => setForm(current => ({ ...current, pagamento: event.target.value }))} aria-label="Tipo de pagamento">
                  {PAYMENT_TYPES.map(payment => <option key={payment}>{payment}</option>)}
                </select>
              </label>
            )}
            {hasValidAmount && hasValidDate && hasDescription && (
              <section className="mobile-card-details-step">
                <p className="mb-2 text-sm">Responsável</p>
                <UserChoices value={form.usuario} onChange={usuario => setForm(current => ({ ...current, usuario }))} color={accent} people={data.pessoas} />
              </section>
            )}
            {hasValidAmount && hasValidDate && hasDescription && (
              <Field label="Observações" className="mobile-transaction-notes">
                <textarea className={inputClass} rows="2" value={form.observacoes} onChange={event => setForm(current => ({ ...current, observacoes: event.target.value }))} placeholder="Detalhes opcionais..." />
              </Field>
            )}
          </div>
          <button type="submit" className="mobile-card-save" disabled={!readyToSave} aria-label={`Salvar ${title.toLowerCase()}`}>
            <Check size={30} />
          </button>
        </form>
      </section>,
      document.body
    );
  }

  return (
    <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <section className={`${cardClass} h-fit lg:col-span-4`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">{editingId ? `Editar ${title}` : `Novo ${title}`}</h2>
          {editingId && <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:text-slate-800">Cancelar edição</button>}
        </div>
        <form className="space-y-3.5" onSubmit={submit}>
          <Field label="Usuário"><UserChoices value={form.usuario} onChange={usuario => setForm(current => ({ ...current, usuario }))} color={accent} /></Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Valor (R$)"><input className={inputClass} type="number" min="0.01" step="0.01" required value={form.valor} onChange={event => setForm(current => ({ ...current, valor: event.target.value }))} placeholder="0,00" /></Field>
            <Field label="Data"><input className={inputClass} type="date" required value={form.data} onChange={event => setForm(current => ({ ...current, data: event.target.value }))} /></Field>
          </div>
          <Field label="Descrição"><input className={inputClass} required value={form.descricao} onChange={event => setForm(current => ({ ...current, descricao: event.target.value }))} placeholder={income ? 'Ex: Salário, Freelance' : 'Ex: Supermercado, Energia'} /></Field>
          <div className={`grid gap-3 ${income ? '' : 'sm:grid-cols-2'}`}>
            <Field label="Categoria">
              <select className={inputClass} value={form.categoria} onChange={event => setForm(current => ({ ...current, categoria: event.target.value }))}>
                {categories.map(category => <option key={category}>{category}</option>)}
              </select>
            </Field>
            {!income && <Field label="Tipo de Pagamento">
              <select className={inputClass} value={form.pagamento} onChange={event => setForm(current => ({ ...current, pagamento: event.target.value }))}>
                {PAYMENT_TYPES.map(payment => <option key={payment}>{payment}</option>)}
              </select>
            </Field>}
          </div>
          <Field label="Observações"><textarea className={inputClass} rows="2" value={form.observacoes} onChange={event => setForm(current => ({ ...current, observacoes: event.target.value }))} placeholder="Detalhes opcionais..." /></Field>
          <button type="submit" className={`${buttonClass} w-full text-white ${income ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}>
            {editingId ? <Pencil size={16} /> : <Plus size={16} />}{editingId ? `Salvar ${title}` : `Salvar ${title}`}
          </button>
        </form>
      </section>
      <section className={`${cardClass} lg:col-span-8`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-base font-semibold text-slate-900">Histórico de {income ? 'Ganhos' : 'Gastos'}</h2><p className="text-xs text-slate-500">Total filtrado: {formatBRL(total)} ({filtered.length} registro(s))</p></div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <label className="relative w-full sm:w-auto">
              <span className="sr-only">Buscar descrição</span><Search size={14} className="absolute left-2.5 top-2 text-slate-400" />
              <input className={`${smallInputClass} w-full pl-8 sm:w-auto`} value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar descrição..." />
            </label>
            <select className={`${smallInputClass} w-full sm:w-auto`} value={categoryFilter} onChange={event => setCategoryFilter(event.target.value)}>
              <option value="Todas">Todas categorias</option>{categories.map(category => <option key={category}>{category}</option>)}
            </select>
            {!income && <select className={`${smallInputClass} w-full sm:w-auto`} value={paymentFilter} onChange={event => setPaymentFilter(event.target.value)}><option value="Todos">Todos pagamentos</option>{PAYMENT_TYPES.map(payment => <option key={payment}>{payment}</option>)}</select>}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead><tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-3 py-2.5">Data</th><th className="px-3 py-2.5">Usuário</th><th className="px-3 py-2.5">Descrição</th><th className="px-3 py-2.5">Categoria</th>
              {!income && <th className="px-3 py-2.5">Pagamento</th>}<th className="px-3 py-2.5 text-right">Valor</th><th className="px-3 py-2.5 text-right">Ações</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? <tr><td colSpan={income ? 6 : 7} className="py-8 text-center text-sm text-slate-400">Nenhum {title.toLowerCase()} encontrado.</td></tr> : filtered.map(item => (
                <tr key={item.id} className="transition hover:bg-slate-50/80">
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600">{formatDateBR(item.data)}</td>
                  <td className="whitespace-nowrap px-3 py-3"><UserBadge user={item.usuario} /></td>
                  <td className="px-3 py-3"><div className="font-medium text-slate-900">{item.descricao}</div>{item.observacoes && <div className="text-xs text-slate-500">{item.observacoes}</div>}</td>
                  <td className="whitespace-nowrap px-3 py-3"><span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${income ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{item.categoria}</span></td>
                  {!income && <td className="whitespace-nowrap px-3 py-3 text-xs font-medium text-slate-600">{item.pagamento}</td>}
                  <td className={`whitespace-nowrap px-3 py-3 text-right font-semibold ${income ? 'text-emerald-600' : 'text-rose-600'}`}>{formatBRL(item.valor)}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-right">
                    <button type="button" onClick={() => edit(item)} title={`Editar ${title.toLowerCase()}`} className="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"><Pencil size={14} /></button>
                    <button type="button" onClick={() => remove(item)} title={`Excluir ${title.toLowerCase()}`} className="rounded px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

function blankTransaction(user, income) {
  return { usuario: user, valor: '', data: getTodayISO(), descricao: '', categoria: income ? 'Salário' : 'Alimentação', pagamento: 'Pix', observacoes: '' };
}
export default TransactionsTab;
