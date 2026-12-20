import { useEffect, useRef } from 'react';
import { ArcElement, CategoryScale, Chart as ChartJS, Filler, Legend, LineController, LineElement, LinearScale, PieController, PointElement, Tooltip } from 'chart.js';
import { CalendarClock, Check, CheckCircle2, Download, Upload } from 'lucide-react';
import { formatBRL, formatDateBR, getFixedExpenseOccurrence, getInstallmentForMonth, getPurchaseParticipants, getPurchaseShareValue, getTodayISO, isAdditionalPerson, matchesMonthYear, matchesPersonFilter, MONTH_FULL_NAMES, MONTH_NAMES, OTHER_PEOPLE_FILTER } from '../data';
import { cardClass, UserBadge } from '../components/finance-shared';

ChartJS.register(ArcElement, CategoryScale, Filler, Legend, LineController, LineElement, LinearScale, PieController, PointElement, Tooltip);

function FinanceCharts({ categories, annualData, year, month, userFilter, darkMode, active }) {
  const pieCanvas = useRef(null);
  const lineCanvas = useRef(null);

  useEffect(() => {
    if (!active || !pieCanvas.current) return undefined;
    const labels = Object.keys(categories);
    if (labels.length === 0) return undefined;
    const palette = ['#e11d48', '#6366f1', '#f59e0b', '#10b981', '#0ea5e9', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b'];
    const chart = new ChartJS(pieCanvas.current, {
      type: 'pie',
      data: {
        labels,
        datasets: [{
          data: labels.map(label => categories[label]),
          backgroundColor: labels.map((_, index) => palette[index % palette.length]),
          borderWidth: 2,
          borderColor: darkMode ? '#111827' : '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12, color: darkMode ? '#cbd5e1' : '#64748b', font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: context => {
                const total = labels.reduce((sum, label) => sum + categories[label], 0);
                const percent = total ? ((context.parsed / total) * 100).toFixed(1) : '0.0';
                return ` ${context.label}: ${formatBRL(context.parsed)} (${percent}%)`;
              }
            }
          }
        }
      }
    });
    return () => chart.destroy();
  }, [active, categories, darkMode]);

  useEffect(() => {
    if (!active || !lineCanvas.current) return undefined;
    const chart = new ChartJS(lineCanvas.current, {
      type: 'line',
      data: {
        labels: MONTH_NAMES,
        datasets: [{
          label: `Gastos ${year}`,
          data: annualData,
          borderColor: '#e11d48',
          backgroundColor: 'rgba(225, 29, 72, 0.12)',
          borderWidth: 2.5,
          pointBackgroundColor: '#e11d48',
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.32
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: context => ` Gastos: ${formatBRL(context.parsed.y)}` } }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { color: darkMode ? '#cbd5e1' : '#64748b', callback: value => `R$ ${Number(value).toLocaleString('pt-BR')}` },
            grid: { color: darkMode ? '#334155' : '#f1f5f9' }
          },
          x: {
            ticks: { color: darkMode ? '#cbd5e1' : '#64748b' },
            grid: { display: false }
          }
        }
      }
    });
    return () => chart.destroy();
  }, [active, annualData, darkMode, year]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:col-span-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">Gastos Mensais por Categoria</h2>
          <p className="text-xs text-slate-500">{MONTH_FULL_NAMES[month - 1]} de {year} ({userFilter})</p>
        </div>
        <div className="relative h-60 w-full sm:h-72">
          {Object.keys(categories).length ? <canvas ref={pieCanvas} /> : <div className="flex h-full items-center justify-center text-sm text-slate-400">Sem gastos registrados neste mês</div>}
        </div>
      </section>
      <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:col-span-7">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">Gastos Anuais (Jan – Dez)</h2>
          <p className="text-xs text-slate-500">Ano {year} • Gastos diretos + faturas de cartão ({userFilter})</p>
        </div>
        <div className="relative h-60 w-full sm:h-72"><canvas ref={lineCanvas} /></div>
      </section>
    </div>
  );
}

export function Dashboard({ data, setData, userFilter, month, year, darkMode, onRestore, onClear, onExport, onImport, notify, askConfirm, active, onNavigate }) {
  const backupInput = useRef(null);
  const matchesUser = user => matchesPersonFilter(user, userFilter);
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;

  function markOtherDebtPaid(person, amount) {
    const amountCents = Math.round(amount * 100);
    if (amountCents <= 0) return;

    askConfirm(
      'Confirmar pagamento recebido',
      `Confirma que ${person} já pagou ${formatBRL(amountCents / 100)} referente ao cartão em ${MONTH_FULL_NAMES[month - 1]} de ${year}? O status ficará compartilhado entre Jonnas e Lídia.`,
      () => {
        setData(previous => ({
          ...previous,
          reembolsosCartao: [
            ...previous.reembolsosCartao.filter(payment => payment.usuario !== person || payment.mes !== monthKey),
            { usuario: person, mes: monthKey, valor: amountCents / 100, dataPagamento: getTodayISO() }
          ]
        }));
        notify(`Pagamento de ${person} registrado como recebido.`);
      }
    );
  }

  const incomeMonth = data.ganhos.filter(item => matchesUser(item.usuario) && matchesMonthYear(item.data, year, month));
  const expenseMonth = data.gastos.filter(item => matchesUser(item.usuario) && matchesMonthYear(item.data, year, month));
  const cardInstallments = data.comprasCartao.flatMap(purchase => {
    const installment = getInstallmentForMonth(purchase, year, month);
    if (!installment) return [];
    const amount = getPurchaseShareValue(purchase, installment.valor, userFilter);
    return amount > 0 ? [{ purchase, installment, amount, card: data.cartoes.find(card => card.id === purchase.cartaoId) }] : [];
  });
  const totalIncome = incomeMonth.reduce((sum, item) => sum + Number(item.valor), 0);
  const directExpenses = expenseMonth.reduce((sum, item) => sum + Number(item.valor), 0);
  const cardTotal = cardInstallments.reduce((sum, item) => sum + item.amount, 0);
  const totalExpenses = directExpenses + cardTotal;
  const balance = totalIncome - totalExpenses;
  const pendingFixed = data.gastosFixos
    .filter(item => matchesUser(item.usuario))
    .filter(item => !getFixedExpenseOccurrence(item).paidThisMonth);
  const pendingFixedTotal = pendingFixed.reduce((sum, item) => sum + Number(item.valor), 0);
  const cardUsers = data.comprasCartao
    .flatMap(purchase => getPurchaseParticipants(purchase).map(({ usuario }) => usuario))
    .filter(user => typeof user === 'string' && user.trim());
  const allUsers = [...new Set([...data.pessoas, ...cardUsers])];
  const users = userFilter === 'Todos'
    ? allUsers
    : userFilter === OTHER_PEOPLE_FILTER
      ? allUsers.filter(isAdditionalPerson)
      : [userFilter];

  const categories = {};
  expenseMonth.forEach(item => { categories[item.categoria] = (categories[item.categoria] || 0) + Number(item.valor); });
  if (cardTotal) categories['Cartão de Crédito'] = (categories['Cartão de Crédito'] || 0) + cardTotal;
  const annualData = MONTH_NAMES.map((_, index) => {
    const selected = index + 1;
    const direct = data.gastos
      .filter(item => matchesUser(item.usuario) && matchesMonthYear(item.data, year, selected))
      .reduce((sum, item) => sum + Number(item.valor), 0);
    const card = data.comprasCartao
      .reduce((sum, item) => sum + getPurchaseShareValue(item, getInstallmentForMonth(item, year, selected)?.valor || 0, userFilter), 0);
    return Number((direct + card).toFixed(2));
  });

  const recent = [
    ...incomeMonth.map(item => ({ type: 'income', date: item.data, users: [item.usuario], description: item.descricao, meta: item.categoria, value: Number(item.valor) })),
    ...expenseMonth.map(item => ({ type: 'expense', date: item.data, users: [item.usuario], description: item.descricao, meta: `${item.categoria} • ${item.pagamento}`, value: Number(item.valor) })),
    ...cardInstallments.map(({ purchase, installment, amount, card }) => ({
      type: 'card',
      date: `${year}-${String(month).padStart(2, '0')}-${String(card?.vencimento || 10).padStart(2, '0')}`,
      users: getPurchaseParticipants(purchase).map(({ usuario }) => usuario),
      description: purchase.descricao,
      meta: `${card?.nome || 'Cartão'} • Parcela ${installment.numero}/${installment.total}`,
      value: amount
    }))
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section className="space-y-6">
      <section className="mobile-dashboard-hero sm:hidden" aria-label="Resumo financeiro do mês">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium">{MONTH_FULL_NAMES[month - 1]} {year}</p>
          <span className="mobile-hero-filter">{userFilter}</span>
        </div>
        <p className="mt-5 text-sm font-medium opacity-70">Saldo do mês</p>
        <p className="mt-1 break-words text-4xl font-bold tracking-tight">{formatBRL(balance)}</p>
        <div className="mobile-dashboard-totals mt-6">
          <div>
            <span>Receitas</span>
            <strong className="text-emerald-400">{formatBRL(totalIncome)}</strong>
          </div>
          <div>
            <span>Despesas</span>
            <strong className="text-rose-400">{formatBRL(totalExpenses)}</strong>
          </div>
        </div>
      </section>
      {pendingFixed.length > 0 && (
        <button type="button" className="mobile-pending-card sm:hidden" onClick={() => onNavigate('fixos')}>
          <span className="mobile-pending-icon"><CalendarClock size={20} /></span>
          <span className="min-w-0 flex-1 text-left">
            <strong className="block text-sm">Pendências e alertas</strong>
            <span className="mt-1 block text-xs opacity-75">{pendingFixed.length} gasto(s) fixo(s) pendente(s)</span>
          </span>
          <strong className="whitespace-nowrap text-sm text-rose-600">{formatBRL(pendingFixedTotal)}</strong>
        </button>
      )}
      <div className="hidden grid-cols-1 gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Ganhos do Mês" value={formatBRL(totalIncome)} note={`${incomeMonth.length} lançamento(s) em ${MONTH_NAMES[month - 1]}/${year}`} color="text-emerald-600" />
        <Kpi label="Gastos do Mês" value={formatBRL(totalExpenses)} note={`${formatBRL(directExpenses)} diretos + ${formatBRL(cardTotal)} cartão`} color="text-rose-600" />
        <Kpi label="Saldo do Mês" value={formatBRL(balance)} note="Ganhos menos gastos" color={balance >= 0 ? 'text-blue-700' : 'text-rose-600'} />
        <Kpi label="Fatura Cartões (Mês)" value={formatBRL(cardTotal)} note={`${cardInstallments.length} parcela(s) na fatura`} color="text-indigo-600" />
      </div>
      <FinanceCharts categories={categories} annualData={annualData} year={year} month={month} userFilter={userFilter} darkMode={darkMode} active={active} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:col-span-5">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Resumo por Pessoa (Mês)</h2>
          <div className="space-y-4">
            {users.map(user => {
              const gains = data.ganhos.filter(item => item.usuario === user && matchesMonthYear(item.data, year, month)).reduce((sum, item) => sum + Number(item.valor), 0);
              const direct = data.gastos.filter(item => item.usuario === user && matchesMonthYear(item.data, year, month)).reduce((sum, item) => sum + Number(item.valor), 0);
              const card = data.comprasCartao.reduce((sum, item) => sum + getPurchaseShareValue(item, getInstallmentForMonth(item, year, month)?.valor || 0, user), 0);
              const personBalance = gains - direct - card;
              const additionalPerson = isAdditionalPerson(user);
              const cardPaid = additionalPerson && data.reembolsosCartao.some(payment => (
                payment.usuario === user
                && payment.mes === monthKey
                && Math.round(Number(payment.valor) * 100) === Math.round(card * 100)
              ));
              return (
                <article key={user} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-2"><UserBadge user={user} /><span className="text-xs text-slate-500">{MONTH_FULL_NAMES[month - 1]} {year}</span></div>
                    {!additionalPerson && <span className={`whitespace-nowrap text-xs font-semibold ${personBalance >= 0 ? 'text-blue-700' : 'text-rose-600'}`}>Saldo: {formatBRL(personBalance)}</span>}
                  </div>
                  {additionalPerson
                    ? (
                      <div className="text-xs">
                        <SummaryValue label="Cartão" value={card} color="text-indigo-600" />
                        {card > 0 && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            {cardPaid ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 size={14} /> Pago
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => markOtherDebtPaid(user, card)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
                              >
                                <Check size={14} /> Marcar como pago
                              </button>
                            )}
                            <span className="text-[11px] text-slate-500">Jonnas e Lídia podem atualizar este status.</span>
                          </div>
                        )}
                      </div>
                    )
                    : <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                      <SummaryValue label="Ganhos" value={gains} color="text-emerald-600" />
                      <SummaryValue label="Gastos Diretos" value={direct} color="text-rose-600" />
                      <SummaryValue label="Cartão" value={card} color="text-indigo-600" />
                    </div>}
                </article>
              );
            })}
          </div>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Movimentações do Mês</h2>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onExport} className="rounded-lg px-2.5 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"><Download size={14} className="inline" /> Exportar</button>
              <button type="button" onClick={() => backupInput.current?.click()} className="rounded-lg px-2.5 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"><Upload size={14} className="inline" /> Importar</button>
              <input ref={backupInput} type="file" accept="application/json,.json" className="hidden" onChange={event => { const file = event.target.files?.[0]; if (file) onImport(file); event.target.value = ''; }} />
              <button type="button" onClick={onRestore} className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800">Restaurar exemplo</button>
              <button type="button" onClick={onClear} className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 hover:text-rose-700">Limpar dados</button>
            </div>
          </div>
          <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto pr-1">
            {recent.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Nenhuma movimentação encontrada neste mês.</p> : recent.map((item, index) => {
              const isIncome = item.type === 'income';
              const color = isIncome ? 'text-emerald-600' : item.type === 'card' ? 'text-indigo-600' : 'text-rose-600';
              return (
                <div key={`${item.type}-${item.date}-${item.description}-${index}`} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">{item.users.map(user => <UserBadge key={user} user={user} />)}<p className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{item.description}</p></div>
                    <p className="mt-0.5 text-xs text-slate-500 opacity-80">{formatDateBR(item.date)} • {item.meta}</p>
                  </div>
                  <span className={`whitespace-nowrap text-sm font-semibold ${color}`}>{isIncome ? '+' : '-'} {formatBRL(item.value)}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </section>
  );
}

function Kpi({ label, value, note, color }) {
  return (
    <article className={cardClass}>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-3 text-2xl font-bold ${color}`}>{value}</p>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </article>
  );
}

function SummaryValue({ label, value, color }) {
  return <div><span className="block text-slate-500">{label}</span><span className={`font-semibold ${color}`}>{formatBRL(value)}</span></div>;
}
export default Dashboard;
