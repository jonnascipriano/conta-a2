import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, CalendarDays, Check, CheckCircle2, CreditCard as CreditCardIcon, FileText as ReceiptIcon, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatBRL, generateId, getInstallmentForMonth, getPurchaseParticipants, getPurchaseShareValue, getTodayISO, MONTH_FULL_NAMES, OTHER_PEOPLE_FILTER } from '../data';
import { buttonClass, cardClass, DataTable, Field, inputClass, smallInputClass, UserBadge, UserChoices } from '../components/finance-shared';

const CARD_PAYMENT_USERS = ['Jonnas', 'Lídia'];

export function CardsTab({ data, setData, userFilter, defaultUser, setDefaultUser, setUserFilter, month, year, notify, askConfirm, purchaseEntryMode = false, onClosePurchaseEntry, onManageCards }) {
  const [cardName, setCardName] = useState('');
  const [cardDueDay, setCardDueDay] = useState('10');
  const [purchase, setPurchase] = useState(() => blankPurchase(defaultUser, month, year));
  const [cardFilter, setCardFilter] = useState('Todos');
  const [billSort, setBillSort] = useState({ key: null, direction: 'asc' });
  const [newPersonName, setNewPersonName] = useState('');
  const [purchaseDateMode, setPurchaseDateMode] = useState('');
  const [editingPurchaseId, setEditingPurchaseId] = useState('');
  const purchaseSectionRef = useRef(null);

  useEffect(() => {
    setPurchase(current => ({ ...current, usuario: defaultUser }));
  }, [defaultUser]);

  useEffect(() => {
    if (purchaseEntryMode) {
      setPurchase(blankPurchase(defaultUser, month, year));
      setPurchaseDateMode('');
    }
  }, [purchaseEntryMode, defaultUser, month, year]);

  const selectedCard = data.cartoes.find(card => card.id === purchase.cartaoId);
  const totalInstallments = Math.max(1, Number(purchase.totalParcelas) || 1);
  const firstInstallment = Math.min(totalInstallments, Math.max(1, Number(purchase.parcelaInicial) || 1));
  const remainingInstallments = totalInstallments - firstInstallment + 1;
  const totalRemaining = (Number(purchase.valorParcela) || 0) * remainingInstallments;
  const hasDescription = purchase.descricao.trim().length > 0;
  const hasValidAmount = Number.isFinite(Number(purchase.valorParcela)) && Number(purchase.valorParcela) > 0;
  const installmentCount = Number(purchase.totalParcelas);
  const hasValidInstallmentCount = Number.isInteger(installmentCount) && installmentCount >= 1 && installmentCount <= 60;
  const hasValidFirstInstallment = Number.isInteger(Number(purchase.parcelaInicial))
    && Number(purchase.parcelaInicial) >= 1
    && Number(purchase.parcelaInicial) <= installmentCount;
  const todayISO = getTodayISO();
  const yesterday = new Date(`${todayISO}T12:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayISO = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  const hasPurchaseDate = Boolean(purchase.dataCompra && purchaseDateMode);
  const purchaseReady = Boolean(selectedCard && purchase.usuario && hasDescription && hasValidAmount && hasPurchaseDate && hasValidInstallmentCount && hasValidFirstInstallment && purchase.mesInicio);

  function setPurchaseDate(value, mode) {
    setPurchase(current => ({ ...current, dataCompra: value }));
    setPurchaseDateMode(mode);
  }

  function chooseOtherPurchaseDate() {
    setPurchase(current => ({ ...current, dataCompra: '' }));
    setPurchaseDateMode('other');
  }

  function addCard(event) {
    event.preventDefault();
    const name = cardName.trim();
    const due = Number(cardDueDay);
    if (!name || !Number.isInteger(due) || due < 1 || due > 31) return;
    const card = { id: generateId('c'), nome: name, vencimento: due };
    setData(previous => ({ ...previous, cartoes: [...previous.cartoes, card] }));
    setCardName('');
    setCardDueDay('10');
    notify(`Cartão "${name}" cadastrado!`);
  }

  function removeCard(card) {
    const hasPurchases = data.comprasCartao.some(item => item.cartaoId === card.id);
    askConfirm('Excluir cartão', hasPurchases
      ? `Excluir "${card.nome}" também removerá todas as compras lançadas nele.`
      : `Deseja excluir o cartão "${card.nome}"?`, () => {
      setData(previous => ({
        ...previous,
        cartoes: previous.cartoes.filter(item => item.id !== card.id),
        comprasCartao: hasPurchases ? previous.comprasCartao.filter(item => item.cartaoId !== card.id) : previous.comprasCartao
      }));
      setPurchase(current => current.cartaoId === card.id ? { ...current, cartaoId: '' } : current);
      if (cardFilter === card.id) setCardFilter('Todos');
      notify('Cartão removido.');
    });
  }

  function addPerson() {
    const name = newPersonName.trim();
    if (!name) return;
    if (name.toLocaleLowerCase('pt-BR') === 'todos') {
      notify('“Todos” é um nome reservado para o filtro.');
      return;
    }
    if (name.toLocaleLowerCase('pt-BR') === OTHER_PEOPLE_FILTER.toLocaleLowerCase('pt-BR')) {
      notify(`“${OTHER_PEOPLE_FILTER}” é um nome reservado para o filtro.`);
      return;
    }
    if (data.pessoas.some(person => person.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))) {
      notify('Essa pessoa já está cadastrada.');
      return;
    }
    setData(previous => ({ ...previous, pessoas: [...previous.pessoas, name] }));
    setPurchase(current => ({ ...current, usuario: name }));
    setNewPersonName('');
    notify(`${name} foi adicionado(a).`);
  }

  function removePerson(person) {
    if (person === 'Jonnas' || person === 'Lídia') {
      notify('Os titulares não podem ser excluídos.');
      return;
    }
    askConfirm('Excluir pessoa', `Remover "${person}" das opções de novos lançamentos? As compras antigas continuarão no histórico com o nome original.`, () => {
      setData(previous => ({ ...previous, pessoas: previous.pessoas.filter(item => item !== person) }));
      if (userFilter === person) setUserFilter('Todos');
      if (defaultUser === person) setDefaultUser('Jonnas');
      setPurchase(current => ({ ...current, usuario: current.usuario === person ? 'Jonnas' : current.usuario }));
      notify(`${person} removido(a). O histórico foi preservado.`);
    });
  }

  function addPurchase(event) {
    event.preventDefault();
    const card = selectedCard;
    const value = Number(purchase.valorParcela);
    const count = Number(purchase.totalParcelas);
    const first = Number(purchase.parcelaInicial);
    if (!card) {
      notify('Cadastre um cartão primeiro.');
      return;
    }
    if (!purchase.descricao.trim() || !Number.isFinite(value) || value <= 0 || !purchase.dataCompra || !Number.isInteger(count) || count < 1 || count > 60 || !Number.isInteger(first) || first < 1 || first > count || !purchase.mesInicio) return;
    const purchaseData = {
        cartaoId: card.id,
        usuario: purchase.usuario,
        divididoComLidia: purchase.divididoComLidia,
        descricao: purchase.descricao.trim(),
        dataCompra: purchase.dataCompra || getTodayISO(),
        valorParcela: value,
        totalParcelas: count,
        parcelaInicial: first,
        mesInicio: purchase.mesInicio
    };
    const editing = Boolean(editingPurchaseId);
    setData(previous => ({
      ...previous,
      comprasCartao: editing
        ? previous.comprasCartao.map(item => item.id === editingPurchaseId ? { ...item, ...purchaseData } : item)
        : [...previous.comprasCartao, { id: generateId('cc'), criadoEm: new Date().toISOString(), ...purchaseData }]
    }));
    setPurchase(blankPurchase(defaultUser, month, year));
    setPurchaseDateMode('today');
    setEditingPurchaseId('');
    if (purchaseEntryMode) onClosePurchaseEntry();
    else window.requestAnimationFrame(() => {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      purchaseSectionRef.current?.scrollIntoView({ behavior, block: 'start' });
    });
    notify(editing ? 'Compra atualizada!' : 'Compra adicionada ao cartão!');
  }

  function editPurchase(item) {
    setEditingPurchaseId(item.id);
    setPurchase({
      cartaoId: item.cartaoId,
      usuario: item.usuario,
      divididoComLidia: Boolean(item.divididoComLidia),
      descricao: item.descricao,
      dataCompra: item.dataCompra || `${item.mesInicio}-01`,
      valorParcela: String(item.valorParcela),
      totalParcelas: String(item.totalParcelas),
      parcelaInicial: String(item.parcelaInicial),
      mesInicio: item.mesInicio
    });
    setPurchaseDateMode('other');
    window.requestAnimationFrame(() => {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      purchaseSectionRef.current?.scrollIntoView({ behavior, block: 'start' });
    });
  }

  function cancelPurchaseEdit() {
    setEditingPurchaseId('');
    setPurchase(blankPurchase(defaultUser, month, year));
    setPurchaseDateMode('today');
  }

  function removePurchase(item) {
    askConfirm('Excluir compra no cartão', 'Tem certeza que deseja remover este lançamento do cartão?', () => {
      setData(previous => ({ ...previous, comprasCartao: previous.comprasCartao.filter(purchaseItem => purchaseItem.id !== item.id) }));
      if (editingPurchaseId === item.id) {
        cancelPurchaseEdit();
      }
      notify('Lançamento removido do cartão.');
    });
  }

  function confirmInvoicePayment(card, total, payer) {
    const monthKey = monthToKey(year, month);
    if (!CARD_PAYMENT_USERS.includes(payer) || total <= 0 || data.pagamentosCartao.some(payment => (
      payment.cartaoId === card.id && payment.mes === monthKey && payment.usuario === payer
    ))) return;

    askConfirm(
      'Confirmar pagamento da fatura',
      `Confirma que ${payer} pagou sua parte da fatura ${card.nome}, no valor de ${formatBRL(total)}, em ${MONTH_FULL_NAMES[month - 1]} de ${year}? Essa confirmação não altera o status de outra pessoa.`,
      () => {
        setData(previous => {
          if (previous.pagamentosCartao.some(payment => (
            payment.cartaoId === card.id && payment.mes === monthKey && payment.usuario === payer
          ))) return previous;
          return {
            ...previous,
            pagamentosCartao: [...previous.pagamentosCartao, { cartaoId: card.id, mes: monthKey, usuario: payer, dataPagamento: getTodayISO() }]
          };
        });
        notify(`Pagamento da fatura ${card.nome} registrado para ${payer}.`);
      }
    );
  }

  const cardTotals = data.cartoes.map(card => ({
    card,
    total: data.comprasCartao
      .filter(item => item.cartaoId === card.id)
      .reduce((sum, item) => sum + getPurchaseShareValue(item, getInstallmentForMonth(item, year, month)?.valor || 0, userFilter), 0),
    paid: data.pagamentosCartao.some(payment => (
      payment.cartaoId === card.id && payment.mes === monthToKey(year, month) && payment.usuario === userFilter
    )),
    paidByUser: Object.fromEntries(CARD_PAYMENT_USERS.map(person => [
      person,
      data.pagamentosCartao.some(payment => (
        payment.cartaoId === card.id && payment.mes === monthToKey(year, month) && payment.usuario === person
      ))
    ]))
  }));
  const totalCards = Number(cardTotals.reduce((sum, { total }) => sum + total, 0).toFixed(2));
  const futureBills = Array.from({ length: 6 }, (_, index) => {
    const { year: futureYear, month: futureMonth } = getMonthOffset(year, month, index + 1);
    const monthKey = monthToKey(futureYear, futureMonth);
    const cards = data.cartoes.map(card => ({
      card,
      total: data.comprasCartao
        .filter(item => item.cartaoId === card.id)
        .reduce((sum, item) => sum + getPurchaseShareValue(item, getInstallmentForMonth(item, futureYear, futureMonth)?.valor || 0, userFilter), 0),
      paid: CARD_PAYMENT_USERS.includes(userFilter) && data.pagamentosCartao.some(payment => (
        payment.cartaoId === card.id && payment.mes === monthKey && payment.usuario === userFilter
      ))
    }));
    return {
      year: futureYear,
      month: futureMonth,
      total: Number(cards.reduce((sum, item) => sum + item.total, 0).toFixed(2)),
      cards
    };
  });
  const purchasesForCard = data.comprasCartao
    .filter(item => getPurchaseShareValue(item, item.valorParcela, userFilter) > 0 && (cardFilter === 'Todos' || item.cartaoId === cardFilter));
  const billRows = purchasesForCard.flatMap(item => {
    const installment = getInstallmentForMonth(item, year, month);
    return installment ? [{
      item,
      installment,
      amount: getPurchaseShareValue(item, installment.valor, userFilter),
      card: data.cartoes.find(card => card.id === item.cartaoId)
    }] : [];
  });
  const sortedBillRows = sortRows(billRows, billSort, (row, key) => ({
    card: row.card?.nome || '',
    users: getPurchaseParticipants(row.item).map(({ usuario }) => usuario).join(', '),
    description: row.item.descricao,
    installment: row.installment.numero,
    value: row.amount
  })[key]);

  if (purchaseEntryMode) {
    return createPortal(
      <section className="mobile-card-entry-screen" aria-label="Nova despesa no cartão">
        <header className="mobile-card-entry-header">
          <button type="button" onClick={onClosePurchaseEntry} className="mobile-card-back" aria-label="Voltar">
            <ArrowLeft size={25} />
          </button>
          <h1>Nova despesa cartão</h1>
        </header>
        {data.cartoes.length === 0 ? (
          <div className="mobile-card-empty">
            <p>Nenhum cartão cadastrado ainda.</p>
            <button type="button" onClick={onManageCards}>Cadastrar cartão</button>
          </div>
        ) : (
          <form onSubmit={addPurchase} className="mobile-card-entry-form">
            <div className="mobile-card-amount">
              <label htmlFor="mobile-card-amount">Valor da parcela</label>
              <div className="mobile-card-amount-control">
                <span>R$</span>
                <input
                  id="mobile-card-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={purchase.valorParcela}
                  onChange={event => setPurchase(current => ({ ...current, valorParcela: event.target.value }))}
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
                    <span className="sr-only">Data da compra</span>
                    <button type="button" className={purchaseDateMode === 'today' ? 'is-selected' : ''} onClick={() => setPurchaseDate(todayISO, 'today')}>Hoje</button>
                    <button type="button" className={purchaseDateMode === 'yesterday' ? 'is-selected' : ''} onClick={() => setPurchaseDate(yesterdayISO, 'yesterday')}>Ontem</button>
                    <button type="button" className={purchaseDateMode === 'other' ? 'is-selected' : ''} onClick={chooseOtherPurchaseDate}>Outros...</button>
                  </div>
                  {purchaseDateMode === 'other' && (
                    <input aria-label="Data da compra" className="mobile-card-other-date" type="date" value={purchase.dataCompra} onChange={event => setPurchase(current => ({ ...current, dataCompra: event.target.value }))} required />
                  )}
                </div>
              )}
              {hasValidAmount && hasPurchaseDate && (
                <label className="mobile-card-entry-row">
                  <span className="mobile-card-row-icon" aria-hidden="true">Aa</span>
                  <input className="mobile-card-line-input" required value={purchase.descricao} onChange={event => setPurchase(current => ({ ...current, descricao: event.target.value }))} placeholder="Descrição" />
                </label>
              )}
              {hasDescription && (
                <label className="mobile-card-entry-row">
                  <span className="mobile-card-row-icon"><CreditCardIcon /></span>
                  <select className="mobile-card-line-input" value={purchase.cartaoId} onChange={event => setPurchase(current => ({ ...current, cartaoId: event.target.value }))} required>
                    <option value="" disabled>Selecione um cartão</option>
                    {data.cartoes.map(card => <option key={card.id} value={card.id}>{card.nome}</option>)}
                  </select>
                </label>
              )}
              {selectedCard && hasDescription && (
                <section className="mobile-card-details-step">
                  <p className="mb-2 text-sm">Quem usou?</p>
                  <UserChoices value={purchase.usuario} onChange={usuario => setPurchase(current => ({ ...current, usuario }))} color="indigo" people={data.pessoas} />
                </section>
              )}
              {selectedCard && purchase.usuario && hasDescription && (
                <label className="mobile-card-split-option">
                  <input type="checkbox" checked={purchase.divididoComLidia} onChange={event => setPurchase(current => ({ ...current, divididoComLidia: event.target.checked }))} />
                  <span>
                    <strong>Dividir igualmente com {purchase.usuario === 'Lídia' ? 'Jonnas' : 'Lídia'}</strong>
                    <small>Metade do valor da parcela será atribuída a cada pessoa.</small>
                  </span>
                </label>
              )}
              {selectedCard && purchase.usuario && hasDescription && hasValidAmount && (
                <div className="mobile-card-extra-field grid grid-cols-2 gap-3">
                  <Field label="Número de parcelas"><input type="number" min="1" max="60" required value={purchase.totalParcelas} onChange={event => setPurchase(current => ({ ...current, totalParcelas: event.target.value, parcelaInicial: String(Math.min(Number(current.parcelaInicial), Number(event.target.value) || 1)) }))} /></Field>
                  {hasValidInstallmentCount && installmentCount > 1 && <Field label="Parcela inicial"><input type="number" min="1" max={totalInstallments} required value={purchase.parcelaInicial} onChange={event => setPurchase(current => ({ ...current, parcelaInicial: event.target.value }))} /></Field>}
                </div>
              )}
              {selectedCard && purchase.usuario && hasDescription && hasValidAmount && hasValidInstallmentCount && hasValidFirstInstallment && (
                <label className="mobile-card-entry-row">
                  <span className="mobile-card-row-icon"><ReceiptIcon /></span>
                  <span className="mobile-card-invoice-label">Fatura:</span>
                  <input aria-label="Mês da primeira fatura" className="mobile-card-line-input" type="month" required value={purchase.mesInicio} onChange={event => setPurchase(current => ({ ...current, mesInicio: event.target.value }))} />
                </label>
              )}
              {purchaseReady && (
                <p className="mobile-card-purchase-preview">
                  {remainingInstallments} cobrança(s) de {formatBRL(purchase.valorParcela)}
                  {purchase.divididoComLidia && ` • ${formatBRL(getPurchaseShareValue(purchase, purchase.valorParcela, purchase.usuario))} por pessoa`}
                </p>
              )}
            </div>
            <button type="submit" className="mobile-card-save" disabled={!purchaseReady} aria-label="Salvar compra no cartão">
              <Check size={30} />
            </button>
          </form>
        )}
      </section>,
      document.body
    );
  }

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section ref={purchaseSectionRef} className={`${cardClass} scroll-mt-48 lg:col-span-6 sm:scroll-mt-36`}>
          <h2 className="mb-4 text-base font-semibold text-slate-900">Meus Cartões</h2>
          <form onSubmit={addCard} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-12">
            <Field label="Nome do cartão" className="sm:col-span-7"><input className={inputClass} required value={cardName} onChange={event => setCardName(event.target.value)} placeholder="Ex: Nubank, Itaú" /></Field>
            <Field label="Dia de vencimento" className="sm:col-span-3"><input className={inputClass} type="number" min="1" max="31" required value={cardDueDay} onChange={event => setCardDueDay(event.target.value)} /></Field>
            <button type="submit" className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-700 sm:col-span-2`}><Plus size={16} /> Adicionar</button>
          </form>
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {data.cartoes.length === 0 ? <p className="col-span-full text-xs text-slate-400">Nenhum cartão cadastrado ainda.</p> : data.cartoes.map(card => (
              <article key={card.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <div><p className="text-sm font-semibold text-slate-900">{card.nome}</p><p className="text-xs text-slate-500">Vence dia {card.vencimento}</p></div>
                <button type="button" onClick={() => removeCard(card)} className="rounded px-2 py-1 text-xs text-rose-600 hover:bg-rose-50" aria-label={`Excluir cartão ${card.nome}`}><Trash2 size={15} /></button>
              </article>
            ))}
          </div>
        </section>

        <section className={`${cardClass} lg:col-span-6`}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">{editingPurchaseId ? 'Editar compra no cartão' : 'Lançar no cartão'}</h2>
            {editingPurchaseId && <button type="button" onClick={cancelPurchaseEdit} className="text-xs font-medium text-slate-500 hover:text-slate-800">Cancelar edição</button>}
          </div>
          <form onSubmit={addPurchase} className="space-y-5">
            <EntryStep number="1" title="Escolha o cartão">
              <Field label="Cartão">
                <select className={inputClass} value={purchase.cartaoId} onChange={event => setPurchase(current => ({ ...current, cartaoId: event.target.value }))} required>
                  <option value="" disabled>{data.cartoes.length ? 'Selecione um cartão' : 'Cadastre um cartão acima'}</option>
                  {data.cartoes.map(card => <option key={card.id} value={card.id}>{card.nome} (Venc. dia {card.vencimento})</option>)}
                </select>
              </Field>
            </EntryStep>

            {selectedCard && (
              <EntryStep number="2" title="Quem usou?">
                <UserChoices value={purchase.usuario} onChange={usuario => setPurchase(current => ({ ...current, usuario }))} color="indigo" people={data.pessoas} />
                <details className="rounded-xl border border-slate-200 px-3 py-2">
                  <summary className="cursor-pointer text-xs font-medium text-slate-600">Adicionar ou excluir pessoas</summary>
                  <div className="mt-2 flex gap-2">
                    <input className={`${inputClass} min-w-0`} value={newPersonName} onChange={event => setNewPersonName(event.target.value)} placeholder="Nome da pessoa" />
                    <button type="button" onClick={addPerson} className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Adicionar</button>
                  </div>
                  <div className="mt-2 space-y-2">
                    {data.pessoas.filter(person => person !== 'Jonnas' && person !== 'Lídia').length === 0
                      ? <p className="text-xs text-slate-500">Nenhuma pessoa adicionada.</p>
                      : data.pessoas.filter(person => person !== 'Jonnas' && person !== 'Lídia').map(person => (
                        <div key={person} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2">
                          <span className="truncate text-xs font-medium text-slate-700">{person}</span>
                          <button type="button" onClick={() => removePerson(person)} className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50">Excluir</button>
                        </div>
                      ))}
                  </div>
                </details>
              </EntryStep>
            )}

            {selectedCard && purchase.usuario && (
              <EntryStep number="3" title="Descreva a compra">
                <Field label="Descrição"><input className={inputClass} required value={purchase.descricao} onChange={event => setPurchase(current => ({ ...current, descricao: event.target.value }))} placeholder="Ex: Notebook, Mercado" /></Field>
              </EntryStep>
            )}

            {selectedCard && purchase.usuario && hasDescription && (
              <EntryStep number="4" title="Como dividir?">
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-indigo-600"
                    checked={purchase.divididoComLidia}
                    onChange={event => setPurchase(current => ({ ...current, divididoComLidia: event.target.checked }))}
                  />
                  <span>
                    <span className="block text-xs font-semibold text-indigo-900">Dividir igualmente com {purchase.usuario === 'Lídia' ? 'Jonnas' : 'Lídia'}</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-indigo-700">Informe o valor integral da parcela; metade será atribuída a cada pessoa, sem alterar o total da fatura.</span>
                  </span>
                </label>
                <Field label={purchase.divididoComLidia ? 'Valor total da parcela (R$)' : 'Valor da parcela (R$)'}><input className={inputClass} type="number" min="0.01" step="0.01" required value={purchase.valorParcela} onChange={event => setPurchase(current => ({ ...current, valorParcela: event.target.value }))} placeholder="0,00" /></Field>
              </EntryStep>
            )}

            {selectedCard && purchase.usuario && hasDescription && hasValidAmount && (
              <EntryStep number="5" title="Número de parcelas">
                <Field label="Total de parcelas"><input className={inputClass} type="number" min="1" max="60" required value={purchase.totalParcelas} onChange={event => setPurchase(current => ({ ...current, totalParcelas: event.target.value, parcelaInicial: String(Math.min(Number(current.parcelaInicial), Number(event.target.value) || 1)) }))} /></Field>
              </EntryStep>
            )}

            {selectedCard && purchase.usuario && hasDescription && hasValidAmount && hasValidInstallmentCount && (
              <EntryStep number="6" title="Quando começa?">
                <div className={`grid grid-cols-1 gap-3 ${installmentCount > 1 ? 'sm:grid-cols-2' : ''}`}>
                  {installmentCount > 1 && <Field label="Parcela inicial"><input className={inputClass} type="number" min="1" max={totalInstallments} required value={purchase.parcelaInicial} onChange={event => setPurchase(current => ({ ...current, parcelaInicial: event.target.value }))} /></Field>}
                  <Field label="Mês de início"><input className={inputClass} type="month" required value={purchase.mesInicio} onChange={event => setPurchase(current => ({ ...current, mesInicio: event.target.value }))} /></Field>
                </div>
              </EntryStep>
            )}

            {selectedCard && purchase.usuario && hasDescription && hasValidAmount && hasValidInstallmentCount && hasValidFirstInstallment && purchase.mesInicio && (
              <div className="space-y-3">
                <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-800">
                  Prévia: começa na parcela {firstInstallment}/{totalInstallments} • {remainingInstallments} cobrança(s) de {formatBRL(purchase.valorParcela)} (Restante: {formatBRL(totalRemaining)})
                  {purchase.divididoComLidia && ` • cada pessoa paga ${formatBRL(getPurchaseShareValue(purchase, purchase.valorParcela, purchase.usuario))} por parcela`}
                </div>
                <button type="submit" className={`${buttonClass} w-full bg-indigo-600 text-white hover:bg-indigo-700`}>{editingPurchaseId ? <Pencil size={16} /> : <Plus size={16} />}{editingPurchaseId ? 'Salvar alterações' : 'Adicionar compra'}</button>
              </div>
            )}
          </form>
        </section>
      </div>

      <section className={cardClass}>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">Compras cadastradas</h2>
          <p className="text-xs text-slate-500">Edite ou remova qualquer compra, independentemente do mês da fatura.</p>
        </div>
        <DataTable
          headers={['Cartão', 'Usuário(s)', 'Descrição', 'Parcelas', 'Valor da parcela', 'Ações']}
          emptyText="Nenhuma compra no cartão cadastrada."
          colSpan={6}
          rows={data.comprasCartao.map(item => {
            const card = data.cartoes.find(cardItem => cardItem.id === item.cartaoId);
            return (
              <tr key={item.id} className="hover:bg-slate-50/80">
                <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-800">{card?.nome || '-'}</td>
                <td className="px-3 py-3"><PurchaseUsers purchase={item} /></td>
                <td className="px-3 py-3 font-medium text-slate-900">{item.descricao}</td>
                <td className="whitespace-nowrap px-3 py-3">{item.parcelaInicial}/{item.totalParcelas}</td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-indigo-600">{formatBRL(item.valorParcela)}</td>
                <td className="px-3 py-3 text-right">
                  <button type="button" onClick={() => editPurchase(item)} className="rounded px-2 py-1 text-slate-600 hover:bg-slate-100" aria-label={`Editar compra ${item.descricao}`}><Pencil size={15} /></button>
                  <button type="button" onClick={() => removePurchase(item)} className="rounded px-2 py-1 text-rose-600 hover:bg-rose-50" aria-label={`Excluir compra ${item.descricao}`}><Trash2 size={15} /></button>
                </td>
              </tr>
            );
          })}
        />
      </section>

      <section className={cardClass}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-base font-semibold text-slate-900">Fatura do cartão</h2><p className="text-xs text-slate-500">Fatura de {MONTH_FULL_NAMES[month - 1]} de {year} ({userFilter})</p></div>
          <select className={smallInputClass} value={cardFilter} onChange={event => setCardFilter(event.target.value)}><option value="Todos">Todos os cartões</option>{data.cartoes.map(card => <option key={card.id} value={card.id}>{card.nome}</option>)}</select>
        </div>
        <article className="mb-4 flex items-center justify-between gap-4 rounded-xl bg-indigo-600 px-4 py-3.5 text-white shadow-sm">
          <div>
            <p className="text-sm font-semibold">Total dos cartões</p>
            <p className="mt-0.5 text-xs text-indigo-100">Fatura do mês • {userFilter}</p>
          </div>
          <p className="text-xl font-bold">{formatBRL(totalCards)}</p>
        </article>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {cardTotals.map(({ card, total, paid, paidByUser }) => (
            <article key={card.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">{card.nome}</p>
                <p className="mt-0.5 text-xs text-slate-500">Vencimento dia {card.vencimento}/{String(month).padStart(2, '0')}</p>
                <p className="mt-2 text-lg font-bold tracking-tight text-slate-900">{formatBRL(total)}</p>
              </div>
              {CARD_PAYMENT_USERS.includes(userFilter) && paid ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={15} /> Pago por {userFilter}
                </span>
              ) : CARD_PAYMENT_USERS.includes(userFilter) && total > 0 ? (
                <button
                  type="button"
                  onClick={() => confirmInvoicePayment(card, total, userFilter)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
                >
                  <Check size={15} /> Confirmar pagamento de {userFilter}
                </button>
              ) : CARD_PAYMENT_USERS.includes(userFilter) ? (
                <span className="text-xs text-slate-400">Sem fatura neste mês</span>
              ) : userFilter === 'Todos' ? (
                <div className="flex flex-wrap gap-2">
                  {CARD_PAYMENT_USERS.map(person => (
                    <span key={person} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${paidByUser[person] ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {paidByUser[person] && <CheckCircle2 size={12} />}
                      {person}: {paidByUser[person] ? 'pago' : 'pendente'}
                    </span>
                  ))}
                </div>
              ) : <span className="text-xs text-slate-400">Selecione Jonnas ou Lídia para registrar o pagamento</span>}
            </article>
          ))}
        </div>
        <p className="mb-4 text-xs text-slate-500">Cada confirmação é individual. Selecione Jonnas ou Lídia no filtro de pessoas para registrar o pagamento; “Todos” exibe os status sem alterá-los.</p>
        <DataTable
          headers={[
            { label: 'Cartão', sortKey: 'card' },
            { label: 'Usuário(s)', sortKey: 'users' },
            { label: 'Descrição', sortKey: 'description' },
            { label: 'Parcela', sortKey: 'installment' },
            { label: 'Valor', sortKey: 'value' },
          ]}
          emptyText="Nenhuma parcela na fatura deste mês."
          colSpan={5}
          sortBy={billSort.key}
          sortDirection={billSort.direction}
          onSort={key => toggleSort(setBillSort, key)}
          rows={sortedBillRows.map(({ item, installment, amount, card }) => (
            <tr key={item.id} className="hover:bg-slate-50/80">
              <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-800">{card?.nome || '-'}</td><td className="px-3 py-3"><PurchaseUsers purchase={item} /></td>
              <td className="px-3 py-3 font-medium text-slate-900">{item.descricao}</td><td className="whitespace-nowrap px-3 py-3"><span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">{installment.numero}/{installment.total}</span></td>
              <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-indigo-600">{formatBRL(amount)}</td>
            </tr>
          ))}
        />
        <div className="mb-4 mt-8 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Próximas faturas</h3>
            <p className="mt-1 text-xs text-slate-500">Previsão dos próximos seis meses com base nas parcelas cadastradas ({userFilter}).</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {futureBills.map(({ year: futureYear, month: futureMonth, total, cards }) => (
            <article key={monthToKey(futureYear, futureMonth)} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{MONTH_FULL_NAMES[futureMonth - 1]} {futureYear}</p>
                  <p className="mt-1 text-lg font-bold tracking-tight text-indigo-700">{formatBRL(total)}</p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700">Prevista</span>
              </div>
              <div className="space-y-2 border-t border-slate-100 pt-3">
                {cards.length ? cards.map(({ card, total: cardTotal, paid }) => (
                  <div key={card.id} className="flex items-center justify-between gap-3 text-xs">
                    <span className="min-w-0 truncate text-slate-600">{card.nome}{paid ? ' · paga' : ''}</span>
                    <span className={`shrink-0 font-semibold ${cardTotal > 0 ? 'text-slate-800' : 'text-slate-400'}`}>{formatBRL(cardTotal)}</span>
                  </div>
                )) : <p className="text-xs text-slate-400">Nenhum cartão cadastrado.</p>}
              </div>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}

function getMonthOffset(year, month, offset) {
  const date = new Date(year, month - 1 + offset, 1);
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

function monthToKey(year, month) {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function EntryStep({ number, title, children }) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-500">{number}</span>
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function PurchaseUsers({ purchase }) {
  return (
    <div className="flex flex-wrap gap-1">
      {getPurchaseParticipants(purchase).map(({ usuario }) => <UserBadge key={usuario} user={usuario} />)}
    </div>
  );
}

function blankPurchase(user, month, year) {
  return { cartaoId: '', usuario: user, divididoComLidia: false, descricao: '', dataCompra: getTodayISO(), valorParcela: '', totalParcelas: '', parcelaInicial: '1', mesInicio: `${year}-${String(month).padStart(2, '0')}` };
}

function toggleSort(setSort, key) {
  setSort(current => ({
    key,
    direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
  }));
}

function sortRows(rows, sort, getValue) {
  if (!sort.key) return rows;
  const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
  return [...rows].sort((first, second) => {
    const firstValue = getValue(first, sort.key);
    const secondValue = getValue(second, sort.key);
    const comparison = typeof firstValue === 'number' && typeof secondValue === 'number'
      ? firstValue - secondValue
      : collator.compare(String(firstValue ?? ''), String(secondValue ?? ''));
    return sort.direction === 'asc' ? comparison : -comparison;
  });
}

export default CardsTab;
