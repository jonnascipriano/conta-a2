import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatBRL, generateId, getInstallmentForMonth, getPurchaseParticipants, getPurchaseShareValue, MONTH_FULL_NAMES, OTHER_PEOPLE_FILTER } from '../data';
import { buttonClass, cardClass, DataTable, Field, inputClass, smallInputClass, UserBadge, UserChoices } from '../components/finance-shared';

export function CardsTab({ data, setData, userFilter, defaultUser, setDefaultUser, setUserFilter, month, year, notify, askConfirm }) {
  const [cardName, setCardName] = useState('');
  const [cardDueDay, setCardDueDay] = useState('10');
  const [purchase, setPurchase] = useState(() => blankPurchase(defaultUser, month, year));
  const [cardFilter, setCardFilter] = useState('Todos');
  const [billSort, setBillSort] = useState({ key: null, direction: 'asc' });
  const [purchaseSort, setPurchaseSort] = useState({ key: null, direction: 'asc' });
  const [newPersonName, setNewPersonName] = useState('');

  useEffect(() => {
    setPurchase(current => ({ ...current, usuario: defaultUser }));
  }, [defaultUser]);

  const selectedCard = data.cartoes.find(card => card.id === purchase.cartaoId) || data.cartoes[0];
  const totalInstallments = Math.max(1, Number(purchase.totalParcelas) || 1);
  const firstInstallment = Math.min(totalInstallments, Math.max(1, Number(purchase.parcelaInicial) || 1));
  const remainingInstallments = totalInstallments - firstInstallment + 1;
  const totalRemaining = (Number(purchase.valorParcela) || 0) * remainingInstallments;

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
    if (!purchase.descricao.trim() || !Number.isFinite(value) || value <= 0 || !Number.isInteger(count) || count < 1 || count > 60 || !Number.isInteger(first) || first < 1 || first > count || !purchase.mesInicio) return;
    setData(previous => ({
      ...previous,
      comprasCartao: [...previous.comprasCartao, {
        id: generateId('cc'),
        cartaoId: card.id,
        usuario: purchase.usuario,
        divididoComLidia: purchase.divididoComLidia,
        descricao: purchase.descricao.trim(),
        valorParcela: value,
        totalParcelas: count,
        parcelaInicial: first,
        mesInicio: purchase.mesInicio
      }]
    }));
    setPurchase(blankPurchase(defaultUser, month, year));
    notify('Compra adicionada ao cartão!');
  }

  function removePurchase(item) {
    askConfirm('Excluir compra no cartão', 'Tem certeza que deseja remover este lançamento do cartão?', () => {
      setData(previous => ({ ...previous, comprasCartao: previous.comprasCartao.filter(purchaseItem => purchaseItem.id !== item.id) }));
      notify('Lançamento removido do cartão.');
    });
  }

  const cardTotals = data.cartoes.map(card => ({
    card,
    total: data.comprasCartao
      .filter(item => item.cartaoId === card.id)
      .reduce((sum, item) => sum + getPurchaseShareValue(item, getInstallmentForMonth(item, year, month)?.valor || 0, userFilter), 0)
  }));
  const totalCards = Number(cardTotals.reduce((sum, { total }) => sum + total, 0).toFixed(2));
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
  const purchaseRows = purchasesForCard.map(item => ({
    item,
    card: data.cartoes.find(entry => entry.id === item.cartaoId)
  }));
  const sortedPurchaseRows = sortRows(purchaseRows, purchaseSort, (row, key) => ({
    card: row.card?.nome || '',
    users: getPurchaseParticipants(row.item).map(({ usuario }) => usuario).join(', '),
    description: row.item.descricao,
    start: `${row.item.mesInicio}-${String(row.item.parcelaInicial).padStart(2, '0')}`,
    value: getPurchaseShareValue(row.item, row.item.valorParcela, userFilter)
  })[key]);

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className={`${cardClass} lg:col-span-6`}>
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
          <h2 className="mb-4 text-base font-semibold text-slate-900">Lançar no cartão</h2>
          <form onSubmit={addPurchase} className="space-y-3.5">
            <Field label="Cartão">
              <select className={inputClass} value={selectedCard?.id || ''} onChange={event => setPurchase(current => ({ ...current, cartaoId: event.target.value }))} required>
                {data.cartoes.length ? data.cartoes.map(card => <option key={card.id} value={card.id}>{card.nome} (Venc. dia {card.vencimento})</option>) : <option value="">Cadastre um cartão acima</option>}
              </select>
            </Field>
            <Field label="Quem usou"><UserChoices value={purchase.usuario} onChange={usuario => setPurchase(current => ({ ...current, usuario }))} color="indigo" people={data.pessoas} /></Field>
            <details className="rounded-xl border border-slate-200 px-3 py-2">
              <summary className="cursor-pointer text-xs font-medium text-slate-600">Adicionar pessoa</summary>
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
            <Field label="Descrição"><input className={inputClass} required value={purchase.descricao} onChange={event => setPurchase(current => ({ ...current, descricao: event.target.value }))} placeholder="Ex: Notebook, Mercado" /></Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={purchase.divididoComLidia ? 'Valor total da parcela (R$)' : 'Valor da parcela (R$)'}><input className={inputClass} type="number" min="0.01" step="0.01" required value={purchase.valorParcela} onChange={event => setPurchase(current => ({ ...current, valorParcela: event.target.value }))} placeholder="0,00" /></Field>
              <Field label="Total de parcelas"><input className={inputClass} type="number" min="1" max="60" required value={purchase.totalParcelas} onChange={event => setPurchase(current => ({ ...current, totalParcelas: event.target.value, parcelaInicial: String(Math.min(Number(current.parcelaInicial), Number(event.target.value) || 1)) }))} /></Field>
            </div>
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Parcela inicial"><input className={inputClass} type="number" min="1" max={totalInstallments} required value={purchase.parcelaInicial} onChange={event => setPurchase(current => ({ ...current, parcelaInicial: event.target.value }))} /></Field>
              <Field label="Mês de início"><input className={inputClass} type="month" required value={purchase.mesInicio} onChange={event => setPurchase(current => ({ ...current, mesInicio: event.target.value }))} /></Field>
            </div>
            <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-800">
              Prévia: começa na parcela {firstInstallment}/{totalInstallments} • {remainingInstallments} cobrança(s) de {formatBRL(purchase.valorParcela)} (Restante: {formatBRL(totalRemaining)})
              {purchase.divididoComLidia && ` • cada pessoa paga ${formatBRL(getPurchaseShareValue(purchase, purchase.valorParcela, purchase.usuario))} por parcela`}
            </div>
            <button type="submit" className={`${buttonClass} w-full bg-indigo-600 text-white hover:bg-indigo-700`}><Plus size={16} /> Adicionar compra</button>
          </form>
        </section>
      </div>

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
          {cardTotals.map(({ card, total }) => (
            <article key={card.id} className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5">
              <div><p className="text-xs font-semibold text-indigo-900">{card.nome}</p><p className="text-[11px] text-indigo-600">Vencimento dia {card.vencimento}/{String(month).padStart(2, '0')}</p></div>
              <p className="text-base font-bold text-indigo-700">{formatBRL(total)}</p>
            </article>
          ))}
        </div>
        <DataTable
          headers={[
            { label: 'Cartão', sortKey: 'card' },
            { label: 'Usuário(s)', sortKey: 'users' },
            { label: 'Descrição', sortKey: 'description' },
            { label: 'Parcela', sortKey: 'installment' },
            { label: 'Valor', sortKey: 'value' },
            'Ações'
          ]}
          emptyText="Nenhuma parcela na fatura deste mês."
          colSpan={6}
          sortBy={billSort.key}
          sortDirection={billSort.direction}
          onSort={key => toggleSort(setBillSort, key)}
          rows={sortedBillRows.map(({ item, installment, amount, card }) => (
            <tr key={item.id} className="hover:bg-slate-50/80">
              <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-800">{card?.nome || '-'}</td><td className="px-3 py-3"><PurchaseUsers purchase={item} /></td>
              <td className="px-3 py-3 font-medium text-slate-900">{item.descricao}</td><td className="whitespace-nowrap px-3 py-3"><span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">{installment.numero}/{installment.total}</span></td>
              <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-indigo-600">{formatBRL(amount)}</td><td className="px-3 py-3 text-right"><button type="button" onClick={() => removePurchase(item)} className="rounded px-2 py-1 text-rose-600 hover:bg-rose-50" aria-label={`Excluir compra ${item.descricao}`}><Trash2 size={15} /></button></td>
            </tr>
          ))}
        />
        <h3 className="mb-2 mt-7 text-sm font-semibold text-slate-900">Todas as compras lançadas</h3>
        <DataTable
          headers={[
            { label: 'Cartão', sortKey: 'card' },
            { label: 'Usuário(s)', sortKey: 'users' },
            { label: 'Descrição', sortKey: 'description' },
            { label: 'Início', sortKey: 'start' },
            { label: 'Valor/parcela', sortKey: 'value' },
            'Ações'
          ]}
          emptyText="Nenhuma compra registrada no cartão."
          colSpan={6}
          sortBy={purchaseSort.key}
          sortDirection={purchaseSort.direction}
          onSort={key => toggleSort(setPurchaseSort, key)}
          rows={sortedPurchaseRows.map(({ item, card }) => {
            return (
              <tr key={item.id} className="hover:bg-slate-50/80">
                <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-800">{card?.nome || '-'}</td><td className="px-3 py-3"><PurchaseUsers purchase={item} /></td>
                <td className="px-3 py-3 font-medium text-slate-900">{item.descricao}</td><td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">Início {item.parcelaInicial}/{item.totalParcelas} em {item.mesInicio}</td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-slate-800">{formatBRL(getPurchaseShareValue(item, item.valorParcela, userFilter))}</td><td className="px-3 py-3 text-right"><button type="button" onClick={() => removePurchase(item)} className="rounded px-2 py-1 text-rose-600 hover:bg-rose-50" aria-label={`Excluir compra ${item.descricao}`}><Trash2 size={15} /></button></td>
              </tr>
            );
          })}
        />
      </section>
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
  return { cartaoId: '', usuario: user, divididoComLidia: false, descricao: '', valorParcela: '', totalParcelas: '1', parcelaInicial: '1', mesInicio: `${year}-${String(month).padStart(2, '0')}` };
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
