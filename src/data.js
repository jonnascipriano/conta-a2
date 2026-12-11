export const STORAGE_KEY = 'conta_a2_financas_v1';
export const THEME_KEY = 'conta_a2_theme_v1';
export const OTHER_PEOPLE_FILTER = 'Outros';

export const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
export const MONTH_FULL_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const EXPENSE_CATEGORIES = ['Alimentação', 'Moradia', 'Transporte', 'Saúde', 'Lazer', 'Educação', 'Compras', 'Contas', 'Empréstimos', 'Outros'];
export const FIXED_CATEGORIES = ['Moradia', 'Contas', 'Empréstimos', 'Alimentação', 'Transporte', 'Saúde', 'Educação', 'Outros'];
export const PAYMENT_TYPES = ['Pix', 'Débito', 'Dinheiro', 'Transferência', 'Boleto'];
export const INCOME_CATEGORIES = ['Salário', 'Freelance', 'Investimentos', 'Outros'];

export function isAdditionalPerson(person) {
  return typeof person === 'string' && person !== 'Jonnas' && person !== 'Lídia';
}

export function matchesPersonFilter(person, filter) {
  if (filter === 'Todos') return true;
  if (filter === OTHER_PEOPLE_FILTER) return isAdditionalPerson(person);
  return person === filter;
}

export const DEFAULT_STATE = {
  pessoas: ['Jonnas', 'Lídia'],
  gastosFixos: [],
  pagamentosCartao: [],
  reembolsosCartao: [],
  ganhos: [
    { id: 'g1', usuario: 'Jonnas', valor: 4800, data: '2026-12-05', descricao: 'Salário Dezembro', categoria: 'Salário', observacoes: 'Depósito mensal' },
    { id: 'g2', usuario: 'Lídia', valor: 4200, data: '2026-12-05', descricao: 'Salário Dezembro', categoria: 'Salário', observacoes: 'Conta principal' },
    { id: 'g3', usuario: 'Jonnas', valor: 950, data: '2026-12-08', descricao: 'Consultoria Web', categoria: 'Freelance', observacoes: 'Projeto landing page' },
    { id: 'g4', usuario: 'Lídia', valor: 450, data: '2026-11-18', descricao: 'Dividendos FIIs', categoria: 'Investimentos', observacoes: 'Rendimento mensal' },
    { id: 'g5', usuario: 'Jonnas', valor: 4800, data: '2026-11-05', descricao: 'Salário Novembro', categoria: 'Salário', observacoes: '' },
    { id: 'g6', usuario: 'Lídia', valor: 4200, data: '2026-11-05', descricao: 'Salário Novembro', categoria: 'Salário', observacoes: '' }
  ],
  gastos: [
    { id: 'd1', usuario: 'Jonnas', valor: 1450, data: '2026-12-02', descricao: 'Aluguel e Condomínio', categoria: 'Moradia', pagamento: 'Pix', observacoes: 'Vencimento dia 05' },
    { id: 'd2', usuario: 'Lídia', valor: 680.50, data: '2026-12-04', descricao: 'Supermercado do Mês', categoria: 'Alimentação', pagamento: 'Débito', observacoes: 'Compras gerais' },
    { id: 'd3', usuario: 'Jonnas', valor: 230, data: '2026-12-06', descricao: 'Energia Elétrica', categoria: 'Contas', pagamento: 'Pix', observacoes: '' },
    { id: 'd4', usuario: 'Lídia', valor: 185, data: '2026-12-07', descricao: 'Combustível', categoria: 'Transporte', pagamento: 'Débito', observacoes: 'Posto Centro' },
    { id: 'd5', usuario: 'Lídia', valor: 190, data: '2026-12-09', descricao: 'Farmácia', categoria: 'Saúde', pagamento: 'Pix', observacoes: 'Vitaminas e remédios' },
    { id: 'd6', usuario: 'Jonnas', valor: 310, data: '2026-12-09', descricao: 'Jantar e Cinema', categoria: 'Lazer', pagamento: 'Pix', observacoes: 'Fim de semana' },
    { id: 'd7', usuario: 'Jonnas', valor: 2400, data: '2026-01-15', descricao: 'Despesas Janeiro', categoria: 'Moradia', pagamento: 'Pix', observacoes: '' },
    { id: 'd8', usuario: 'Lídia', valor: 2150, data: '2026-02-15', descricao: 'Despesas Fevereiro', categoria: 'Alimentação', pagamento: 'Débito', observacoes: '' },
    { id: 'd9', usuario: 'Jonnas', valor: 2680, data: '2026-03-15', descricao: 'Despesas Março', categoria: 'Moradia', pagamento: 'Pix', observacoes: '' },
    { id: 'd10', usuario: 'Lídia', valor: 2390, data: '2026-04-15', descricao: 'Despesas Abril', categoria: 'Transporte', pagamento: 'Pix', observacoes: '' },
    { id: 'd11', usuario: 'Jonnas', valor: 2950, data: '2026-05-15', descricao: 'Despesas Maio', categoria: 'Compras', pagamento: 'Boleto', observacoes: '' },
    { id: 'd12', usuario: 'Lídia', valor: 2510, data: '2026-06-15', descricao: 'Despesas Junho', categoria: 'Alimentação', pagamento: 'Débito', observacoes: '' },
    { id: 'd13', usuario: 'Jonnas', valor: 3120, data: '2026-07-15', descricao: 'Viagem Férias', categoria: 'Lazer', pagamento: 'Pix', observacoes: '' },
    { id: 'd14', usuario: 'Lídia', valor: 2440, data: '2026-08-15', descricao: 'Despesas Agosto', categoria: 'Moradia', pagamento: 'Pix', observacoes: '' },
    { id: 'd15', usuario: 'Jonnas', valor: 2600, data: '2026-09-15', descricao: 'Despesas Setembro', categoria: 'Contas', pagamento: 'Boleto', observacoes: '' },
    { id: 'd16', usuario: 'Lídia', valor: 2790, data: '2026-10-15', descricao: 'Despesas Outubro', categoria: 'Saúde', pagamento: 'Pix', observacoes: '' },
    { id: 'd17', usuario: 'Jonnas', valor: 2880, data: '2026-11-15', descricao: 'Despesas Novembro', categoria: 'Moradia', pagamento: 'Pix', observacoes: '' }
  ],
  cartoes: [
    { id: 'c1', nome: 'Nubank', vencimento: 10 },
    { id: 'c2', nome: 'Itaú Click', vencimento: 18 }
  ],
  comprasCartao: [
    { id: 'cc1', cartaoId: 'c1', usuario: 'Lídia', descricao: 'Geladeira Frost Free', valorParcela: 320, totalParcelas: 10, parcelaInicial: 3, mesInicio: '2026-12' },
    { id: 'cc2', cartaoId: 'c1', usuario: 'Jonnas', descricao: 'Assinatura Internet / Streaming', valorParcela: 119.90, totalParcelas: 1, parcelaInicial: 1, mesInicio: '2026-12' },
    { id: 'cc3', cartaoId: 'c2', usuario: 'Jonnas', descricao: 'Notebook Trabalho', valorParcela: 450, totalParcelas: 6, parcelaInicial: 2, mesInicio: '2026-11' }
  ]
};

export function createEmptyState() {
  return {
    pessoas: ['Jonnas', 'Lídia'],
    gastosFixos: [],
    pagamentosCartao: [],
    reembolsosCartao: [],
    ganhos: [],
    gastos: [],
    cartoes: [],
    comprasCartao: []
  };
}

export function readSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeState(JSON.parse(raw)) : null;
  } catch (error) {
    console.warn('Não foi possível carregar os dados salvos para migração.', error);
    return null;
  }
}

export function createInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return normalizeState(JSON.parse(raw));
    }
  } catch (error) {
    console.warn('Não foi possível carregar os dados salvos. Usando os dados de exemplo.', error);
  }
  return structuredClone(DEFAULT_STATE);
}

export function normalizeState(value) {
  if (!value || !Array.isArray(value.ganhos) || !Array.isArray(value.gastos) || !Array.isArray(value.cartoes) || !Array.isArray(value.comprasCartao)) {
    throw new Error('O arquivo não contém um backup válido da Conta A2.');
  }
  const parsed = structuredClone(value);
  parsed.gastosFixos = Array.isArray(parsed.gastosFixos) ? parsed.gastosFixos : [];
  parsed.pagamentosCartao = Array.isArray(parsed.pagamentosCartao) ? parsed.pagamentosCartao : [];
  parsed.reembolsosCartao = Array.isArray(parsed.reembolsosCartao) ? parsed.reembolsosCartao : [];
  parsed.gastosFixos.forEach(item => {
    if (!Array.isArray(item.pagamentos)) item.pagamentos = [];
  });
  const hasSavedPeople = Array.isArray(parsed.pessoas);
  const savedPeople = hasSavedPeople ? parsed.pessoas.filter(person => typeof person === 'string') : [];
  parsed.pessoas = [...new Set([
    'Jonnas',
    'Lídia',
    ...savedPeople,
    ...(hasSavedPeople ? [] : parsed.comprasCartao.map(item => item.usuario).filter(person => typeof person === 'string'))
  ])];
  return parsed;
}

export function formatBRL(value) {
  return (Number(value) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatDateBR(isoDate) {
  if (!isoDate) return '-';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

export function getTodayISO() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

export function generateId(prefix) {
  const randomId = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${randomId}`;
}

export function getPurchaseParticipants(purchase) {
  if (!purchase.divididoComLidia) return [{ usuario: purchase.usuario }];
  const otherPerson = purchase.usuario === 'Lídia' ? 'Jonnas' : 'Lídia';
  return [{ usuario: purchase.usuario }, { usuario: otherPerson }];
}

export function getPurchaseShareValue(purchase, amount, userFilter = 'Todos') {
  const numericAmount = Number(amount);
  const totalCents = Number.isFinite(numericAmount) ? Math.round(numericAmount * 100) : 0;
  if (userFilter === 'Todos') return totalCents / 100;

  const participants = getPurchaseParticipants(purchase);
  const centsPerPerson = Math.floor(totalCents / participants.length);
  const remainingCents = totalCents % participants.length;
  const shareForParticipant = index => centsPerPerson + (index < remainingCents ? 1 : 0);
  if (userFilter === OTHER_PEOPLE_FILTER) {
    return participants.reduce((sum, participant, index) => (
      sum + (isAdditionalPerson(participant.usuario) ? shareForParticipant(index) : 0)
    ), 0) / 100;
  }

  const participantIndex = participants.findIndex(participant => participant.usuario === userFilter);
  if (participantIndex === -1) return 0;

  return shareForParticipant(participantIndex) / 100;
}

export function getInstallmentForMonth(purchase, year, month) {
  if (!purchase.mesInicio) return null;
  const [startYear, startMonth] = purchase.mesInicio.split('-').map(Number);
  const monthDifference = (year - startYear) * 12 + (month - startMonth);
  if (monthDifference < 0) return null;
  const installmentNumber = purchase.parcelaInicial + monthDifference;
  if (installmentNumber > purchase.totalParcelas) return null;
  return { numero: installmentNumber, total: purchase.totalParcelas, valor: Number(purchase.valorParcela) || 0 };
}

export function matchesMonthYear(isoDate, year, month) {
  if (!isoDate) return false;
  const [dateYear, dateMonth] = isoDate.split('-').map(Number);
  return dateYear === year && dateMonth === month;
}

export function getFixedExpenseOccurrence(expense, todayISO = getTodayISO()) {
  const [todayYear, todayMonth, todayDay] = todayISO.split('-').map(Number);
  const currentMonthKey = `${todayYear}-${String(todayMonth).padStart(2, '0')}`;
  const payments = Array.isArray(expense.pagamentos) ? expense.pagamentos : [];
  const paidThisMonth = payments.some(payment => payment.mes === currentMonthKey);

  let dueYear = todayYear;
  let dueMonth = todayMonth;
  const monthIsPaid = monthKey => payments.some(payment => payment.mes === monthKey);
  while (monthIsPaid(`${dueYear}-${String(dueMonth).padStart(2, '0')}`)) {
    dueMonth += 1;
    if (dueMonth > 12) {
      dueMonth = 1;
      dueYear += 1;
    }
  }

  const dueDay = Math.min(Number(expense.diaVencimento), new Date(dueYear, dueMonth, 0).getDate());
  const dueDate = `${dueYear}-${String(dueMonth).padStart(2, '0')}-${String(dueDay).padStart(2, '0')}`;
  const [dueY, dueM, dueD] = dueDate.split('-').map(Number);
  const daysUntil = Math.round((Date.UTC(dueY, dueM - 1, dueD) - Date.UTC(todayYear, todayMonth - 1, todayDay)) / 86400000);

  return { monthKey: `${dueYear}-${String(dueMonth).padStart(2, '0')}`, dueDate, daysUntil, paidThisMonth };
}
