import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, CreditCard, Search } from 'lucide-react';
import { formatBRL, formatDateBR, getPurchaseParticipants, matchesPersonFilter, MONTH_FULL_NAMES } from '../data';
import { cardClass, smallInputClass, UserBadge } from '../components/finance-shared';

const typeLabels = {
  income: 'Receita',
  expense: 'Despesa',
  card: 'Compra no cartão'
};

export default function TransactionHistoryTab({ data, userFilter }) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const transactions = useMemo(() => {
    const incomes = data.ganhos
      .filter(item => matchesPersonFilter(item.usuario, userFilter))
      .map(item => ({
        id: `income-${item.id}`,
        kind: 'income',
        date: item.data,
        sortTimestamp: getSortTimestamp(item.criadoEm, item.data),
        dateLabel: formatDateBR(item.data),
        users: [item.usuario],
        description: item.descricao,
        detail: item.categoria,
        amount: Number(item.valor)
      }));
    const expenses = data.gastos
      .filter(item => matchesPersonFilter(item.usuario, userFilter))
      .map(item => ({
        id: `expense-${item.id}`,
        kind: 'expense',
        date: item.data,
        sortTimestamp: getSortTimestamp(item.criadoEm, item.data),
        dateLabel: formatDateBR(item.data),
        users: [item.usuario],
        description: item.descricao,
        detail: `${item.categoria} • ${item.pagamento}`,
        amount: Number(item.valor)
      }));
    const cardPurchases = data.comprasCartao
      .filter(item => getPurchaseParticipants(item).some(({ usuario }) => matchesPersonFilter(usuario, userFilter)))
      .map(item => {
        const date = item.dataCompra || (item.mesInicio ? `${item.mesInicio}-01` : '');
        const [year, month] = date.split('-').map(Number);
        const card = data.cartoes.find(entry => entry.id === item.cartaoId);
        return {
          id: `card-${item.id}`,
          kind: 'card',
          date,
          sortTimestamp: getSortTimestamp(item.criadoEm, date),
          dateLabel: item.dataCompra
            ? formatDateBR(item.dataCompra)
            : year && month >= 1 && month <= 12
              ? `${MONTH_FULL_NAMES[month - 1]} ${year}`
              : '-',
          users: getPurchaseParticipants(item).map(({ usuario }) => usuario),
          description: item.descricao,
          detail: `${card?.nome || 'Cartão'} • ${item.totalParcelas} parcela(s)`,
          amount: Number(item.valorParcela)
        };
      });

    return [...incomes, ...expenses, ...cardPurchases]
      .filter(item => typeFilter === 'all' || item.kind === typeFilter)
      .filter(item => !search || `${item.description} ${item.detail}`.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR')))
      .sort((first, second) => second.sortTimestamp - first.sortTimestamp);
  }, [data, search, typeFilter, userFilter]);

  return (
    <section className="space-y-5">
      <header>
        <h2 className="text-xl font-bold text-slate-900">Histórico de transações</h2>
        <p className="mt-1 text-sm text-slate-500">Receitas, despesas e compras no cartão ({userFilter}).</p>
      </header>
      <section className={cardClass}>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <label className="relative">
            <span className="sr-only">Buscar transações</span>
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
            <input className={`${smallInputClass} w-full py-2 pl-9 text-sm`} value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar descrição..." />
          </label>
          <select className={`${smallInputClass} w-full py-2 text-sm sm:w-auto`} value={typeFilter} onChange={event => setTypeFilter(event.target.value)} aria-label="Filtrar tipo de transação">
            <option value="all">Todos os tipos</option>
            <option value="income">Receitas</option>
            <option value="expense">Despesas</option>
            <option value="card">Compras no cartão</option>
          </select>
        </div>
        <p className="mb-3 text-xs text-slate-500">{transactions.length} transação(ões)</p>
        <div className="divide-y divide-slate-100">
          {transactions.length === 0
            ? <p className="py-10 text-center text-sm text-slate-400">Nenhuma transação encontrada.</p>
            : transactions.map(item => {
              const Icon = item.kind === 'income' ? ArrowUpRight : item.kind === 'expense' ? ArrowDownRight : CreditCard;
              const amountColor = item.kind === 'income' ? 'text-emerald-600' : 'text-rose-600';
              const amountSign = item.kind === 'income' ? '+' : '−';
              return (
                <article key={item.id} className="flex min-w-0 items-center gap-3 py-3.5">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${item.kind === 'income' ? 'bg-emerald-50 text-emerald-600' : item.kind === 'expense' ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-600'}`}>
                    <Icon size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="max-w-full truncate text-sm font-semibold text-slate-900">{item.description}</p>
                      <span className="text-[11px] text-slate-400">{typeLabels[item.kind]}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span>{item.dateLabel}</span><span aria-hidden="true">·</span><span>{item.detail}</span>
                      {item.users.map(person => <UserBadge key={person} user={person} />)}
                    </div>
                  </div>
                  <span className={`shrink-0 text-right text-sm font-semibold ${amountColor}`}>{amountSign} {formatBRL(item.amount)}</span>
                </article>
              );
            })}
        </div>
      </section>
    </section>
  );
}

function getSortTimestamp(createdAt, fallbackDate) {
  const timestamp = createdAt
    ? Date.parse(createdAt)
    : fallbackDate
      ? Date.parse(`${fallbackDate.slice(0, 10)}T00:00:00.000Z`)
      : 0;
  return Number.isFinite(timestamp) ? timestamp : 0;
}
