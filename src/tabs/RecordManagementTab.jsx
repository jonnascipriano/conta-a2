import { useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  FIXED_CATEGORIES,
  formatBRL,
  formatDateBR,
  getPurchaseParticipants,
  getTodayISO,
  INCOME_CATEGORIES,
  matchesPersonFilter,
  PAYMENT_TYPES
} from '../data';
import { buttonClass, cardClass, Field, inputClass, UserBadge, UserChoices } from '../components/finance-shared';

const config = {
  income: { title: 'Receitas', collection: 'ganhos', singular: 'receita' },
  expense: { title: 'Despesas', collection: 'gastos', singular: 'despesa' },
  card: { title: 'Compras no cartão', collection: 'comprasCartao', singular: 'compra no cartão' },
  fixed: { title: 'Gastos fixos', collection: 'gastosFixos', singular: 'gasto fixo' }
};

export default function RecordManagementTab({ kind, data, setData, userFilter, notify, askConfirm }) {
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(null);
  const settings = config[kind];
  const income = kind === 'income';
  const transaction = income || kind === 'expense';
  const categories = income ? INCOME_CATEGORIES : kind === 'fixed' ? FIXED_CATEGORIES : EXPENSE_CATEGORIES;
  const records = data[settings.collection]
    .filter(item => kind === 'card'
      ? getPurchaseParticipants(item).some(({ usuario }) => matchesPersonFilter(usuario, userFilter))
      : matchesPersonFilter(item.usuario, userFilter))
    .slice()
    .sort((a, b) => kind === 'fixed'
      ? a.diaVencimento - b.diaVencimento
      : (b.criadoEm || b.dataCompra || b.data || '').localeCompare(a.criadoEm || a.dataCompra || a.data || ''));

  function editRecord(item) {
    setEditingItem(item);
    if (transaction) {
      setForm({
        usuario: item.usuario,
        valor: String(item.valor),
        data: item.data,
        descricao: item.descricao,
        categoria: item.categoria,
        pagamento: item.pagamento || PAYMENT_TYPES[0],
        observacoes: item.observacoes || ''
      });
    } else if (kind === 'card') {
      setForm({
        cartaoId: item.cartaoId,
        usuario: item.usuario,
        descricao: item.descricao,
        divididoComLidia: Boolean(item.divididoComLidia),
        dataCompra: item.dataCompra || (item.mesInicio ? `${item.mesInicio}-01` : getTodayISO()),
        valorParcela: String(item.valorParcela),
        totalParcelas: String(item.totalParcelas),
        parcelaInicial: String(item.parcelaInicial),
        mesInicio: item.mesInicio
      });
    } else {
      setForm({
        descricao: item.descricao,
        valor: String(item.valor),
        diaVencimento: String(item.diaVencimento),
        usuario: item.usuario,
        categoria: item.categoria,
        pagamento: item.pagamento
      });
    }
  }

  function closeEditor() {
    setEditingItem(null);
    setForm(null);
  }

  function saveRecord(event) {
    event.preventDefault();
    let updatedFields;

    if (transaction) {
      const value = Number(form.valor);
      if (!form.descricao.trim() || !Number.isFinite(value) || value <= 0 || !form.data) return;
      updatedFields = {
        usuario: form.usuario,
        valor: value,
        data: form.data,
        descricao: form.descricao.trim(),
        categoria: form.categoria,
        ...(income ? {} : { pagamento: form.pagamento }),
        observacoes: form.observacoes.trim()
      };
    } else if (kind === 'card') {
      const value = Number(form.valorParcela);
      const count = Number(form.totalParcelas);
      const first = Number(form.parcelaInicial);
      if (!form.cartaoId || !form.descricao.trim() || !Number.isFinite(value) || value <= 0
        || !form.dataCompra || !Number.isInteger(count) || count < 1 || count > 60
        || !Number.isInteger(first) || first < 1 || first > count || !form.mesInicio) return;
      updatedFields = {
        ...form,
        descricao: form.descricao.trim(),
        valorParcela: value,
        totalParcelas: count,
        parcelaInicial: first
      };
    } else {
      const value = Number(form.valor);
      const dueDay = Number(form.diaVencimento);
      if (!form.descricao.trim() || !Number.isFinite(value) || value <= 0
        || !Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) return;
      updatedFields = {
        ...form,
        descricao: form.descricao.trim(),
        valor: value,
        diaVencimento: dueDay
      };
    }

    setData(previous => ({
      ...previous,
      [settings.collection]: previous[settings.collection].map(item => (
        item.id === editingItem.id ? { ...item, ...updatedFields } : item
      ))
    }));
    notify({
      income: 'Receita atualizada!',
      expense: 'Despesa atualizada!',
      card: 'Compra no cartão atualizada.',
      fixed: 'Gasto fixo atualizado.'
    }[kind]);
    closeEditor();
  }

  function removeRecord(item) {
    askConfirm(
      `Remover ${settings.singular}`,
      `Deseja remover "${item.descricao}" da lista de ${settings.title.toLocaleLowerCase('pt-BR')}?`,
      () => {
        setData(previous => ({
          ...previous,
          [settings.collection]: previous[settings.collection].filter(record => record.id !== item.id),
          ...(kind === 'expense' ? {
            gastosFixos: previous.gastosFixos.map(fixed => ({
              ...fixed,
              pagamentos: fixed.pagamentos.filter(payment => payment.gastoId !== item.id)
            }))
          } : {})
        }));
        if (editingItem?.id === item.id) closeEditor();
        notify({
          income: 'Receita removida.',
          expense: 'Despesa removida.',
          card: 'Compra no cartão removida.',
          fixed: 'Gasto fixo removido.'
        }[kind]);
      }
    );
  }

  function renderDetails(item) {
    if (kind === 'income' || kind === 'expense') {
      return (
        <>
          <p className="mt-1 text-sm text-slate-600">{formatDateBR(item.data)} · {item.categoria}{!income && ` · ${item.pagamento}`}</p>
          {item.observacoes && <p className="mt-1 text-xs text-slate-500">{item.observacoes}</p>}
        </>
      );
    }
    if (kind === 'card') {
      const card = data.cartoes.find(entry => entry.id === item.cartaoId);
      return (
        <>
          <p className="mt-1 text-sm text-slate-600">{card?.nome || 'Cartão removido'} · {item.parcelaInicial}/{item.totalParcelas} parcelas</p>
          <p className="mt-1 text-sm font-semibold text-indigo-600">{formatBRL(item.valorParcela)} por parcela</p>
        </>
      );
    }
    return (
      <>
        <p className="mt-1 text-sm text-slate-600">Vencimento dia {item.diaVencimento} · {item.categoria} · {item.pagamento}</p>
        <p className="mt-1 text-sm font-semibold text-amber-700">{formatBRL(item.valor)} por mês</p>
      </>
    );
  }

  return (
    <section className={`record-management-screen ${cardClass} w-full`}>
      <header className="mb-5">
        <h1 className="text-lg font-semibold text-slate-900">{kind === 'card' ? 'Contas de Cartão' : `Gerenciar ${settings.title.toLocaleLowerCase('pt-BR')}`}</h1>
        <p className="mt-1 text-sm text-slate-500">Lista de {records.length} {records.length === 1 ? settings.singular : settings.title.toLocaleLowerCase('pt-BR')}. Escolha um item para editar ou remover.</p>
      </header>
      <div className="space-y-3">
        {records.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">Nenhum registro encontrado.</p>
        ) : records.map(item => (
          <article key={item.id} className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold text-slate-900">{item.descricao}</h2>
                {kind === 'card'
                  ? getPurchaseParticipants(item).map(({ usuario }) => <UserBadge key={usuario} user={usuario} />)
                  : <UserBadge user={item.usuario} />}
                {(kind === 'income' || kind === 'expense') && <strong className={`text-sm ${income ? 'text-emerald-600' : 'text-rose-600'}`}>{formatBRL(item.valor)}</strong>}
              </div>
              {renderDetails(item)}
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" onClick={() => editRecord(item)} className={`${buttonClass} border border-slate-200 text-slate-700 hover:bg-slate-50`}><Pencil size={15} />Editar</button>
              <button type="button" onClick={() => removeRecord(item)} className={`${buttonClass} text-rose-600 hover:bg-rose-50`}><Trash2 size={15} />Remover</button>
            </div>
          </article>
        ))}
      </div>

      {editingItem && form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
          <section className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="record-editor-title">
            <header className="mb-5 flex items-center justify-between gap-3">
              <h2 id="record-editor-title" className="text-lg font-semibold text-slate-900">Editar {settings.singular}</h2>
              <button type="button" onClick={closeEditor} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Fechar editor"><X size={20} /></button>
            </header>
            <form className="space-y-4" onSubmit={saveRecord}>
              {transaction ? (
                <>
                  <Field label="Responsável"><UserChoices value={form.usuario} onChange={usuario => setForm(current => ({ ...current, usuario }))} people={data.pessoas} color={income ? 'emerald' : 'rose'} /></Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Valor (R$)"><input className={inputClass} type="number" min="0.01" step="0.01" required value={form.valor} onChange={event => setForm(current => ({ ...current, valor: event.target.value }))} /></Field>
                    <Field label="Data"><input className={inputClass} type="date" required value={form.data} onChange={event => setForm(current => ({ ...current, data: event.target.value }))} /></Field>
                  </div>
                  <Field label="Descrição"><input className={inputClass} required value={form.descricao} onChange={event => setForm(current => ({ ...current, descricao: event.target.value }))} /></Field>
                  <div className={`grid gap-3 ${income ? '' : 'sm:grid-cols-2'}`}>
                    <Field label="Categoria"><select className={inputClass} value={form.categoria} onChange={event => setForm(current => ({ ...current, categoria: event.target.value }))}>{categories.map(category => <option key={category}>{category}</option>)}</select></Field>
                    {!income && <Field label="Pagamento"><select className={inputClass} value={form.pagamento} onChange={event => setForm(current => ({ ...current, pagamento: event.target.value }))}>{PAYMENT_TYPES.map(payment => <option key={payment}>{payment}</option>)}</select></Field>}
                  </div>
                  <Field label="Observações"><textarea className={inputClass} rows="2" value={form.observacoes} onChange={event => setForm(current => ({ ...current, observacoes: event.target.value }))} /></Field>
                </>
              ) : kind === 'card' ? (
                <>
                  <Field label="Cartão"><select className={inputClass} required value={form.cartaoId} onChange={event => setForm(current => ({ ...current, cartaoId: event.target.value }))}>{data.cartoes.map(card => <option key={card.id} value={card.id}>{card.nome}</option>)}</select></Field>
                  <Field label="Responsável"><UserChoices value={form.usuario} onChange={usuario => setForm(current => ({ ...current, usuario }))} people={data.pessoas} color="indigo" /></Field>
                  <Field label="Descrição"><input className={inputClass} required value={form.descricao} onChange={event => setForm(current => ({ ...current, descricao: event.target.value }))} /></Field>
                  <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.divididoComLidia} onChange={event => setForm(current => ({ ...current, divididoComLidia: event.target.checked }))} />Dividir igualmente com Lídia</label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Valor por parcela (R$)"><input className={inputClass} type="number" min="0.01" step="0.01" required value={form.valorParcela} onChange={event => setForm(current => ({ ...current, valorParcela: event.target.value }))} /></Field>
                    <Field label="Data da compra"><input className={inputClass} type="date" required value={form.dataCompra} onChange={event => setForm(current => ({ ...current, dataCompra: event.target.value }))} /></Field>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Total de parcelas"><input className={inputClass} type="number" min="1" max="60" required value={form.totalParcelas} onChange={event => setForm(current => ({ ...current, totalParcelas: event.target.value }))} /></Field>
                    <Field label="Parcela inicial"><input className={inputClass} type="number" min="1" required value={form.parcelaInicial} onChange={event => setForm(current => ({ ...current, parcelaInicial: event.target.value }))} /></Field>
                    <Field label="Início da fatura"><input className={inputClass} type="month" required value={form.mesInicio} onChange={event => setForm(current => ({ ...current, mesInicio: event.target.value }))} /></Field>
                  </div>
                </>
              ) : (
                <>
                  <Field label="Descrição"><input className={inputClass} required value={form.descricao} onChange={event => setForm(current => ({ ...current, descricao: event.target.value }))} /></Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Valor mensal (R$)"><input className={inputClass} type="number" min="0.01" step="0.01" required value={form.valor} onChange={event => setForm(current => ({ ...current, valor: event.target.value }))} /></Field>
                    <Field label="Dia do vencimento"><input className={inputClass} type="number" min="1" max="31" required value={form.diaVencimento} onChange={event => setForm(current => ({ ...current, diaVencimento: event.target.value }))} /></Field>
                  </div>
                  <Field label="Responsável"><UserChoices value={form.usuario} onChange={usuario => setForm(current => ({ ...current, usuario }))} people={data.pessoas} color="indigo" /></Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Categoria"><select className={inputClass} value={form.categoria} onChange={event => setForm(current => ({ ...current, categoria: event.target.value }))}>{categories.map(category => <option key={category}>{category}</option>)}</select></Field>
                    <Field label="Pagamento"><select className={inputClass} value={form.pagamento} onChange={event => setForm(current => ({ ...current, pagamento: event.target.value }))}>{PAYMENT_TYPES.map(payment => <option key={payment}>{payment}</option>)}</select></Field>
                  </div>
                </>
              )}
              <footer className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={closeEditor} className={`${buttonClass} text-slate-600 hover:bg-slate-100`}>Cancelar</button>
                <button type="submit" className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-700`}><Check size={16} />Salvar alterações</button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
