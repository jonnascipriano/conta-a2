import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Check, Pencil, Plus } from 'lucide-react';
import { FIXED_CATEGORIES, formatBRL, formatDateBR, generateId, getFixedExpenseOccurrence, getTodayISO, matchesPersonFilter, PAYMENT_TYPES } from '../data';
import { buttonClass, cardClass, Field, inputClass, UserBadge } from '../components/finance-shared';

export function FixedExpensesTab({ data, setData, userFilter, defaultUser, notify, askConfirm, entryMode = false, onCloseEntry, onAddFixed }) {
  const fixedDefaultUser = defaultUser === 'Lídia' ? 'Lídia' : 'Jonnas';
  const [form, setForm] = useState(() => blankFixedExpense(fixedDefaultUser));
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [editingId, setEditingId] = useState('');

  useEffect(() => {
    setForm(current => ({ ...current, usuario: fixedDefaultUser }));
  }, [fixedDefaultUser]);

  function saveFixedExpense(event) {
    event.preventDefault();
    const value = Number(form.valor);
    const dueDay = Number(form.diaVencimento);
    if (!form.descricao.trim() || !Number.isFinite(value) || value <= 0 || !Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) return;
    const fixedData = {
      descricao: form.descricao.trim(),
      valor: value,
      diaVencimento: dueDay,
      usuario: form.usuario,
      categoria: form.categoria,
      pagamento: form.pagamento
    };
    const editing = Boolean(editingId);
    setData(previous => ({
      ...previous,
      gastosFixos: editing
        ? previous.gastosFixos.map(item => item.id === editingId ? { ...item, ...fixedData } : item)
        : [...previous.gastosFixos, { id: generateId('gf'), ...fixedData, pagamentos: [] }]
    }));
    setForm(blankFixedExpense(fixedDefaultUser));
    setEditingId('');
    notify(editing ? 'Gasto fixo atualizado.' : 'Gasto fixo cadastrado.');
    if (entryMode) onCloseEntry();
  }

  function editFixedExpense(item) {
    setEditingId(item.id);
    setForm({
      descricao: item.descricao,
      valor: String(item.valor),
      diaVencimento: String(item.diaVencimento),
      usuario: item.usuario,
      categoria: item.categoria,
      pagamento: item.pagamento
    });
    window.requestAnimationFrame(() => {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      window.scrollTo({ top: 0, behavior });
    });
  }

  function closeEntry() {
    setEditingId('');
    setForm(blankFixedExpense(fixedDefaultUser));
    if (entryMode) onCloseEntry();
  }

  const fixedExpenses = useMemo(() => data.gastosFixos
    .filter(item => matchesPersonFilter(item.usuario, userFilter))
    .map(item => ({ item, occurrence: getFixedExpenseOccurrence(item) }))
    .filter(({ occurrence }) => statusFilter === 'all' || (statusFilter === 'paid' ? occurrence.paidThisMonth : !occurrence.paidThisMonth))
    .filter(({ item }) => paymentFilter === 'all' || item.pagamento === paymentFilter)
    .sort((a, b) => a.occurrence.daysUntil - b.occurrence.daysUntil || a.occurrence.dueDate.localeCompare(b.occurrence.dueDate)), [data.gastosFixos, userFilter, statusFilter, paymentFilter]);

  if (entryMode || editingId) {
    return createPortal(
      <section className="mobile-fixed-entry-screen" aria-label={editingId ? 'Editar gasto fixo' : 'Cadastrar gasto fixo'}>
        <header className="mobile-fixed-entry-header">
          <button type="button" onClick={closeEntry} aria-label="Voltar"><ArrowLeft size={25} /></button>
          <h1>{editingId ? 'Editar gasto fixo' : 'Novo gasto fixo'}</h1>
        </header>
        <form className="mobile-fixed-entry-form" onSubmit={saveFixedExpense}>
          <Field label="Descrição"><input className={inputClass} required value={form.descricao} onChange={event => setForm(current => ({ ...current, descricao: event.target.value }))} placeholder="Ex: Aluguel, Água, Empréstimo" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor mensal (R$)"><input className={inputClass} type="number" step="0.01" min="0.01" required value={form.valor} onChange={event => setForm(current => ({ ...current, valor: event.target.value }))} placeholder="0,00" /></Field>
            <Field label="Dia do vencimento"><input className={inputClass} type="number" min="1" max="31" required value={form.diaVencimento} onChange={event => setForm(current => ({ ...current, diaVencimento: event.target.value }))} /></Field>
          </div>
          <Field label="Responsável"><select className={inputClass} value={form.usuario} onChange={event => setForm(current => ({ ...current, usuario: event.target.value }))}><option>Jonnas</option><option>Lídia</option></select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Categoria"><select className={inputClass} value={form.categoria} onChange={event => setForm(current => ({ ...current, categoria: event.target.value }))}>{FIXED_CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></Field>
            <Field label="Pagamento"><select className={inputClass} value={form.pagamento} onChange={event => setForm(current => ({ ...current, pagamento: event.target.value }))}>{PAYMENT_TYPES.map(payment => <option key={payment}>{payment}</option>)}</select></Field>
          </div>
          <button type="submit" className="mobile-fixed-entry-save" aria-label={editingId ? 'Salvar alterações' : 'Salvar gasto fixo'}>{editingId ? <Check size={27} /> : <Plus size={27} />}</button>
        </form>
      </section>,
      document.body
    );
  }

  function markPaid(item, occurrence) {
    if (occurrence.paidThisMonth || item.pagamentos.some(payment => payment.mes === occurrence.monthKey)) {
      notify('Este gasto fixo já foi registrado como pago neste mês.');
      return;
    }
    askConfirm(
      'Confirmar pagamento',
      `Registrar "${item.descricao}" (${formatBRL(item.valor)}) como pago? O lançamento será feito hoje e ficará associado ao vencimento de ${formatDateBR(occurrence.dueDate)}. Este gasto fixo só pode ser registrado uma vez por mês.`,
      () => {
        const latestItem = data.gastosFixos.find(fixed => fixed.id === item.id);
        if (!latestItem) return;
        const latestOccurrence = getFixedExpenseOccurrence(latestItem);
        if (latestOccurrence.paidThisMonth || latestOccurrence.monthKey !== occurrence.monthKey || latestItem.pagamentos.some(payment => payment.mes === occurrence.monthKey)) {
          notify('Este gasto fixo já foi registrado como pago neste mês.');
          return;
        }
        const paidDate = getTodayISO();
        const expenseId = generateId('d');
        setData(previous => ({
          ...previous,
          gastosFixos: previous.gastosFixos.map(fixed => fixed.id === item.id
            ? { ...fixed, pagamentos: [...fixed.pagamentos, { mes: occurrence.monthKey, gastoId: expenseId, dataPagamento: paidDate }] }
            : fixed),
          gastos: [...previous.gastos, {
            id: expenseId,
            usuario: latestItem.usuario,
            valor: Number(latestItem.valor),
            data: paidDate,
            criadoEm: new Date().toISOString(),
            descricao: latestItem.descricao,
            categoria: latestItem.categoria,
            pagamento: latestItem.pagamento,
            observacoes: `Pagamento de gasto fixo • vencimento ${formatDateBR(occurrence.dueDate)}`
          }]
        }));
        notify('Pagamento registrado em Gastos.');
      }
    );
  }

  function deleteFixedExpense(item) {
    askConfirm('Excluir gasto fixo', `Excluir "${item.descricao}" da lista de recorrências? Os pagamentos já registrados continuarão no histórico de Gastos.`, () => {
      setData(previous => ({ ...previous, gastosFixos: previous.gastosFixos.filter(fixed => fixed.id !== item.id) }));
      notify('Gasto fixo removido.');
    });
  }

  return (
    <section className={`${cardClass} w-full`}>
      <section>
        <div className="mb-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="text-base font-semibold text-slate-900">Próximos vencimentos</h2><p className="text-xs text-slate-500">Marcar como pago lança o gasto em Gastos com a data de hoje.</p></div>
            <button type="button" onClick={onAddFixed} className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-700`}><Plus size={16} /> Novo gasto fixo</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Status de pagamento"><select className={inputClass} value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">Todos os status</option><option value="pending">Pendente</option><option value="paid">Pago neste mês</option></select></Field>
            <Field label="Tipo de pagamento"><select className={inputClass} value={paymentFilter} onChange={event => setPaymentFilter(event.target.value)}><option value="all">Todos os tipos</option>{PAYMENT_TYPES.map(payment => <option key={payment}>{payment}</option>)}</select></Field>
          </div>
        </div>
        <div className="space-y-3">
          {fixedExpenses.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Nenhum gasto fixo encontrado com os filtros selecionados.</p> : fixedExpenses.map(({ item, occurrence }) => {
            const overdue = Math.abs(occurrence.daysUntil);
            const dueLabel = occurrence.daysUntil < 0
              ? `Vencido há ${overdue} ${overdue === 1 ? 'dia' : 'dias'}`
              : occurrence.daysUntil === 0
                ? 'Vence hoje'
                : `Faltam ${occurrence.daysUntil} ${occurrence.daysUntil === 1 ? 'dia' : 'dias'}`;
            const dueColor = occurrence.daysUntil < 0 ? 'text-rose-600' : occurrence.daysUntil === 0 ? 'text-amber-600' : 'text-slate-600';
            return (
              <article key={item.id} className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{item.descricao}</h3><UserBadge user={item.usuario} />{occurrence.paidThisMonth && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">Pago neste mês</span>}</div>
                  <p className="mt-1 text-sm font-medium text-slate-700">{formatBRL(item.valor)} <span className="font-normal text-slate-500">• {item.categoria} • {item.pagamento}</span></p>
                  <p className={`mt-1 text-xs ${dueColor}`}>{dueLabel} • Vencimento {formatDateBR(occurrence.dueDate)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => editFixedExpense(item)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100" aria-label={`Editar ${item.descricao}`}><Pencil size={15} />Editar</button>
                  <button type="button" disabled={occurrence.paidThisMonth} onClick={() => markPaid(item, occurrence)} className={`${buttonClass} px-3 py-2 text-xs ${occurrence.paidThisMonth ? 'fixed-expense-paid-button cursor-not-allowed bg-slate-300 text-slate-600' : 'bg-emerald-600 text-white hover:bg-emerald-700'}`}>
                    {occurrence.paidThisMonth ? 'Pago neste mês' : 'Registrar pagamento'}
                  </button>
                  <button type="button" onClick={() => deleteFixedExpense(item)} className="rounded-lg px-3 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50">Excluir</button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </section>
  );
}

function blankFixedExpense(user) {
  return { descricao: '', valor: '', diaVencimento: String(new Date().getDate()), usuario: user, categoria: 'Moradia', pagamento: 'Pix' };
}
export default FixedExpensesTab;
