export type MonthReference = string

export interface RevenueEntry {
  id: number
  descricao: string
  categoria: string
  data: string
  valor: number
}

export type FixedExpenseStatus = 'Pago' | 'A pagar'

export interface FixedExpenseEntry {
  id: number
  descricao: string
  categoria: string
  vencimento: string
  valor: number
  status: FixedExpenseStatus
  statusByReference: Partial<Record<MonthReference, FixedExpenseStatus>>
}

export interface VariableExpenseEntry {
  id: number
  descricao: string
  categoria: string
  data: string
  vencimento: string
  valor: number
  status: FixedExpenseStatus
}

export interface DebtEntry {
  id: number
  descricao: string
  cartao: string
  categoria: string
  parcela: string
  valor: number
  status: FixedExpenseStatus
  referencia: MonthReference
}

export interface InvestmentEntry {
  id: number
  descricao: string
  corretora: string
  tipo: string
  valor: number
  referencia: MonthReference
}

export interface GoalEntry {
  id: number
  nome: string
  valorAtual: number
  metaFinal: number
  referencia: MonthReference
}

export interface AssetEntry {
  id: number
  descricao: string
  valor: number
  referencia: MonthReference
}

export interface FinanceState {
  receitas: RevenueEntry[]
  fixas: FixedExpenseEntry[]
  variaveis: VariableExpenseEntry[]
  dividas: DebtEntry[]
  investimentos: InvestmentEntry[]
  metas: GoalEntry[]
  bens: AssetEntry[]
}

export type FinanceTab = keyof FinanceState
export type FinanceItem = FinanceState[FinanceTab][number]

export const financeStorageKey = 'controle_financeiro_dashboard_state'

export const piePalette = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
  'hsl(var(--success))',
  'hsl(var(--warning))',
]

export const initialFinanceState: FinanceState = {
  receitas: [
    { id: 1, descricao: 'Salário Principal', categoria: 'Trabalho', data: '05/07/2026', valor: 8500 },
    { id: 2, descricao: 'Dividendos FIIs', categoria: 'Ativo Passivo', data: '12/07/2026', valor: 1450 },
    { id: 3, descricao: 'Freelance Desenvolvimento', categoria: 'Extra', data: '18/07/2026', valor: 2500 },
  ],
  fixas: [
    { id: 1, descricao: 'Aluguel', categoria: 'Casa', vencimento: '10/08/2026', valor: 1040, status: 'A pagar', statusByReference: {} },
    { id: 2, descricao: 'Água', categoria: 'Casa', vencimento: '25/08/2026', valor: 97, status: 'A pagar', statusByReference: {} },
    { id: 3, descricao: 'Luz', categoria: 'Casa', vencimento: '12/08/2026', valor: 290, status: 'A pagar', statusByReference: {} },
    { id: 4, descricao: 'Carro', categoria: 'Transporte', vencimento: '15/08/2026', valor: 695, status: 'A pagar', statusByReference: {} },
    { id: 5, descricao: 'Div Casa Antiga', categoria: 'Casa', vencimento: '05/08/2026', valor: 200, status: 'A pagar', statusByReference: {} },
    { id: 6, descricao: 'Internet', categoria: 'Casa', vencimento: '10/08/2026', valor: 100, status: 'A pagar', statusByReference: {} },
    { id: 7, descricao: 'Academia', categoria: 'Saúde e Farmácia', vencimento: '20/08/2026', valor: 160, status: 'A pagar', statusByReference: {} },
    { id: 8, descricao: 'YouTube Premium', categoria: 'Assinaturas', vencimento: '10/08/2026', valor: 27, status: 'A pagar', statusByReference: {} },
    { id: 9, descricao: 'Spotify Family', categoria: 'Assinaturas', vencimento: '18/08/2026', valor: 23, status: 'A pagar', statusByReference: {} },
    { id: 10, descricao: 'Amazon Prime', categoria: 'Assinaturas', vencimento: '22/08/2026', valor: 20, status: 'A pagar', statusByReference: {} },
  ],
  variaveis: [
    {
      id: 1,
      descricao: 'Supermercado Semanal',
      categoria: 'Alimentação',
      data: '02/07/2026',
      vencimento: '05/07/2026',
      valor: 350,
      status: 'A pagar',
    },
    {
      id: 2,
      descricao: 'Combustível Viagem',
      categoria: 'Transporte',
      data: '05/07/2026',
      vencimento: '07/07/2026',
      valor: 180,
      status: 'A pagar',
    },
    {
      id: 3,
      descricao: 'Jantar Fim de Semana',
      categoria: 'Lazer',
      data: '11/07/2026',
      vencimento: '12/07/2026',
      valor: 145,
      status: 'A pagar',
    },
  ],
  dividas: [
    {
      id: 1,
      descricao: 'Peças Carro',
      cartao: 'Sicredi',
      categoria: 'Manutenção',
      parcela: '8/12',
      valor: 176.04,
      status: 'A pagar',
      referencia: '2026-07',
    },
    {
      id: 2,
      descricao: 'Shopee',
      cartao: 'Sicredi',
      categoria: 'Casa',
      parcela: '2/2',
      valor: 129.96,
      status: 'A pagar',
      referencia: '2026-07',
    },
    {
      id: 3,
      descricao: 'Marineli',
      cartao: 'Sicredi',
      categoria: 'Lazer',
      parcela: '1/1',
      valor: 65.23,
      status: 'A pagar',
      referencia: '2026-07',
    },
    {
      id: 4,
      descricao: 'Mercado Livre',
      cartao: 'Sicredi',
      categoria: 'Casa',
      parcela: '1/1',
      valor: 78.16,
      status: 'A pagar',
      referencia: '2026-07',
    },
    {
      id: 5,
      descricao: 'Shein Vestuário',
      cartao: 'Sicredi',
      categoria: 'Roupas',
      parcela: '2/3',
      valor: 89.72,
      status: 'A pagar',
      referencia: '2026-07',
    },
    {
      id: 6,
      descricao: 'Shein Acessórios',
      cartao: 'Sicredi',
      categoria: 'Roupas',
      parcela: '1/1',
      valor: 69.49,
      status: 'A pagar',
      referencia: '2026-07',
    },
    {
      id: 7,
      descricao: 'Shein Calçados',
      cartao: 'Sicredi',
      categoria: 'Roupas',
      parcela: '3/3',
      valor: 76.84,
      status: 'A pagar',
      referencia: '2026-07',
    },
    {
      id: 8,
      descricao: 'Reneg Luz',
      cartao: 'N/A',
      categoria: 'Manutenção',
      parcela: '2/5',
      valor: 136.21,
      status: 'A pagar',
      referencia: '2026-07',
    },
  ],
  investimentos: [
    { id: 1, descricao: 'Sicredinvest CDB', corretora: 'Sicredi', tipo: 'CDB', valor: 3015.39, referencia: '2026-07' },
    { id: 2, descricao: 'Bolsa Ativos', corretora: 'Nubank', tipo: 'Ações', valor: 314.03, referencia: '2026-07' },
    {
      id: 3,
      descricao: 'Previdência Privada',
      corretora: 'Sicredi',
      tipo: 'Previdência',
      valor: 8807.16,
      referencia: '2026-07',
    },
    {
      id: 4,
      descricao: 'Capital Social Cooperativa',
      corretora: 'Sicredi',
      tipo: 'Previdência',
      valor: 992.9,
      referencia: '2026-07',
    },
    { id: 5, descricao: 'FGTS Retido', corretora: 'Caixa', tipo: 'Fundo Especial', valor: 5489.89, referencia: '2026-07' },
  ],
  metas: [
    { id: 1, nome: 'Reserva de Emergência', valorAtual: 3015.39, metaFinal: 15000, referencia: '2026-07' },
    { id: 2, nome: 'Viagem dos Sonhos', valorAtual: 4500, metaFinal: 10000, referencia: '2026-07' },
    { id: 3, nome: 'Troca do Carro', valorAtual: 12500, metaFinal: 50000, referencia: '2026-07' },
  ],
  bens: [
    { id: 1, descricao: 'Veículo', valor: 48500, referencia: '2026-07' },
    { id: 2, descricao: 'Notebook de trabalho', valor: 6500, referencia: '2026-07' },
  ],
}

type LegacyFixedExpenseEntry = Omit<FixedExpenseEntry, 'statusByReference'> & {
  statusByReference?: Partial<Record<MonthReference, FixedExpenseStatus>>
}

type LegacyVariableExpenseEntry = Omit<VariableExpenseEntry, 'vencimento' | 'status'> & {
  vencimento?: string
  status?: FixedExpenseStatus
}

type LegacyDebtEntry = Omit<DebtEntry, 'status' | 'referencia'> & {
  status?: FixedExpenseStatus
  referencia?: MonthReference
}

type LegacyInvestmentEntry = Omit<InvestmentEntry, 'referencia'> & {
  referencia?: MonthReference
}

type LegacyGoalEntry = Omit<GoalEntry, 'referencia'> & {
  referencia?: MonthReference
}

type LegacyAssetEntry = Omit<AssetEntry, 'referencia'> & {
  referencia?: MonthReference
}

export type LegacyFinanceState = Omit<FinanceState, 'fixas' | 'variaveis' | 'dividas' | 'investimentos' | 'metas' | 'bens'> & {
  fixas: LegacyFixedExpenseEntry[]
  variaveis: LegacyVariableExpenseEntry[]
  dividas: LegacyDebtEntry[]
  investimentos: LegacyInvestmentEntry[]
  metas: LegacyGoalEntry[]
  bens?: LegacyAssetEntry[]
}

export function normalizeFinanceState(state: FinanceState | LegacyFinanceState): FinanceState {
  const legacyState = state as LegacyFinanceState
  const defaultReference = inferSuggestedMonthReference(legacyState)

  return {
    receitas: legacyState.receitas.map((item) => ({ ...item })),
    fixas: legacyState.fixas.map((item) => ({
      ...item,
      statusByReference: normalizeFixedExpenseStatusByReference(item.statusByReference),
    })),
    variaveis: legacyState.variaveis.map((item) => ({
      ...item,
      vencimento: typeof item.vencimento === 'string' && item.vencimento.trim() ? item.vencimento : item.data,
      status: item.status ?? 'A pagar',
    })),
    dividas: legacyState.dividas.map((item) => ({
      ...item,
      status: item.status ?? 'A pagar',
      referencia: normalizeMonthReference(item.referencia, defaultReference),
    })),
    investimentos: legacyState.investimentos.map((item) => ({
      ...item,
      referencia: normalizeMonthReference(item.referencia, defaultReference),
    })),
    metas: legacyState.metas.map((item) => ({
      ...item,
      referencia: normalizeMonthReference(item.referencia, defaultReference),
    })),
    bens: (legacyState.bens ?? []).map((item) => ({
      ...item,
      referencia: normalizeMonthReference(item.referencia, defaultReference),
    })),
  }
}

function normalizeFixedExpenseStatusByReference(
  value: unknown
): Partial<Record<MonthReference, FixedExpenseStatus>> {
  if (!value || typeof value !== 'object') {
    return {}
  }

  const normalized: Partial<Record<MonthReference, FixedExpenseStatus>> = {}

  Object.entries(value as Record<string, unknown>).forEach(([reference, status]) => {
    if ((status === 'Pago' || status === 'A pagar') && parseMonthReference(reference)) {
      normalized[reference] = status
    }
  })

  return normalized
}

export function createInitialFinanceState(): FinanceState {
  return structuredClone(initialFinanceState)
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function parseBrazilianDate(value: string): Date {
  const [dayText = '1', monthText = '1', yearText = '1970'] = value.split('/')
  const day = Number(dayText)
  const month = Number(monthText)
  const year = Number(yearText)

  return new Date(year, month - 1, day)
}

export function getCurrentMonthReference(): MonthReference {
  const now = new Date()
  return formatMonthReference(now.getFullYear(), now.getMonth() + 1)
}

export function getMonthReferenceFromDate(value: string): MonthReference {
  const [_, monthText = '', yearText = ''] = value.split('/')
  const month = Number(monthText)
  const year = Number(yearText)

  if (!Number.isFinite(month) || !Number.isFinite(year) || month < 1 || month > 12 || year < 1900) {
    return getCurrentMonthReference()
  }

  return formatMonthReference(year, month)
}

export function shiftMonthReference(reference: MonthReference, amount: number): MonthReference {
  const parsed = parseMonthReference(reference)
  if (!parsed) {
    return getCurrentMonthReference()
  }

  const nextDate = new Date(parsed.getFullYear(), parsed.getMonth() + amount, 1)
  return formatMonthReference(nextDate.getFullYear(), nextDate.getMonth() + 1)
}

export function formatMonthReferenceLabel(reference: MonthReference): string {
  const parsed = parseMonthReference(reference)
  if (!parsed) {
    return reference
  }

  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(parsed)

  return `${label.charAt(0).toUpperCase()}${label.slice(1)}`
}

export function formatMonthReferenceShort(reference: MonthReference): string {
  const parsed = parseMonthReference(reference)
  if (!parsed) {
    return reference
  }

  const month = new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(parsed).replace('.', '')
  return `${month.charAt(0).toUpperCase()}${month.slice(1)}/${parsed.getFullYear().toString().slice(-2)}`
}

export function getSuggestedMonthReference(state: FinanceState | LegacyFinanceState): MonthReference {
  return inferSuggestedMonthReference(state)
}

export function isFinanceState(value: unknown): value is FinanceState | LegacyFinanceState {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<Record<FinanceTab, unknown>>

  return (
    Array.isArray(candidate.receitas) &&
    Array.isArray(candidate.fixas) &&
    Array.isArray(candidate.variaveis) &&
    Array.isArray(candidate.dividas) &&
    Array.isArray(candidate.investimentos) &&
    Array.isArray(candidate.metas) &&
    (candidate.bens === undefined || Array.isArray(candidate.bens))
  )
}

function inferSuggestedMonthReference(state: FinanceState | LegacyFinanceState): MonthReference {
  const references: MonthReference[] = []

  state.receitas.forEach((item) => {
    references.push(getMonthReferenceFromDate(item.data))
  })

  state.fixas.forEach((item) => {
    references.push(getMonthReferenceFromDate(item.vencimento))
  })

  state.variaveis.forEach((item) => {
    references.push(getMonthReferenceFromDate(item.vencimento ?? item.data))
  })

  state.dividas.forEach((item) => {
    references.push(normalizeMonthReference(item.referencia, getCurrentMonthReference()))
  })

  state.investimentos.forEach((item) => {
    references.push(normalizeMonthReference(item.referencia, getCurrentMonthReference()))
  })

  state.metas.forEach((item) => {
    references.push(normalizeMonthReference(item.referencia, getCurrentMonthReference()))
  })

  const assetEntries = 'bens' in state && Array.isArray(state.bens) ? state.bens : []
  assetEntries.forEach((item) => {
    references.push(normalizeMonthReference(item.referencia, getCurrentMonthReference()))
  })

  if (references.length === 0) {
    return getCurrentMonthReference()
  }

  const counts = new Map<MonthReference, number>()
  references.forEach((reference) => {
    counts.set(reference, (counts.get(reference) ?? 0) + 1)
  })

  let winner = references[0] ?? getCurrentMonthReference()
  let winnerCount = counts.get(winner) ?? 0

  counts.forEach((count, reference) => {
    if (count > winnerCount || (count === winnerCount && reference > winner)) {
      winner = reference
      winnerCount = count
    }
  })

  return winner
}

function normalizeMonthReference(reference: MonthReference | undefined, fallback: MonthReference): MonthReference {
  const parsed = typeof reference === 'string' ? parseMonthReference(reference) : null
  if (!parsed) {
    return fallback
  }

  return formatMonthReference(parsed.getFullYear(), parsed.getMonth() + 1)
}

function parseMonthReference(reference: MonthReference): Date | null {
  const [yearText = '', monthText = ''] = reference.split('-')
  const year = Number(yearText)
  const month = Number(monthText)

  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12 || year < 1900) {
    return null
  }

  return new Date(year, month - 1, 1)
}

function formatMonthReference(year: number, month: number): MonthReference {
  return `${String(year)}-${String(month).padStart(2, '0')}`
}
