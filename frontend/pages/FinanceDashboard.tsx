import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  Download,
  Edit,
  FileUp,
  Goal,
  House,
  Landmark,
  PiggyBank,
  Plus,
  Receipt,
  Trash2,
  Wallet,
} from 'lucide-react'

import { Badge } from '../lib/shadcn/badge'
import { Button } from '../lib/shadcn/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../lib/shadcn/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../lib/shadcn/dialog'
import { Input } from '../lib/shadcn/input'
import { Label } from '../lib/shadcn/label'
import { Progress } from '../lib/shadcn/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../lib/shadcn/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../lib/shadcn/table'
import { cn } from '../lib/shadcn/utils'
import {
  createInitialFinanceState,
  financeStorageKey,
  formatCurrency,
  formatMonthReferenceLabel,
  formatMonthReferenceShort,
  getCurrentMonthReference,
  getMonthReferenceFromDate,
  getSuggestedMonthReference,
  isFinanceState,
  normalizeFinanceState,
  parseBrazilianDate,
  piePalette,
  shiftMonthReference,
  type AssetEntry,
  type DebtEntry,
  type FinanceItem,
  type FinanceState,
  type FinanceTab,
  type FixedExpenseEntry,
  type FixedExpenseStatus,
  type GoalEntry,
  type InvestmentEntry,
  type MonthReference,
  type RevenueEntry,
  type VariableExpenseEntry,
} from './data/financeData'

type ViewTab = 'dashboard' | FinanceTab | 'config'
type ModalMode = 'create' | 'edit'
type PaymentStatusTab = 'fixas' | 'variaveis' | 'dividas'
type ExpenseStatusFilter = 'Todas' | FixedExpenseStatus

interface FormState {
  descricao: string
  categoria: string
  extra1: string
  extra2: string
  vencimento: string
  valor: string
  status: FixedExpenseStatus
  referencia: MonthReference
}

interface ModalState {
  open: boolean
  tab: FinanceTab
  mode: ModalMode
  itemId: number | null
}

interface SummaryCategory {
  categoria: string
  valor: number
  percentual: number
}

interface ConsolidatedSummaryItem {
  label: string
  valor: number
  helper: string
  valueClassName: string
}

interface UpcomingExpense {
  id: string
  descricao: string
  vencimento: string
  valor: number
  origem: 'Fixa' | 'Variável'
  status: FixedExpenseStatus
}

interface KpiCardProps {
  label: string
  value: string
  helper: string
  icon: ReactNode
  valueClassName: string
}

interface TableColumn {
  key: string
  label: string
  align?: 'left' | 'center' | 'right'
}

interface TableConfig {
  title: string
  description: string
  actionLabel: string
  actionClassName: string
  columns: TableColumn[]
}

interface MonthScopedFinanceData {
  receitas: RevenueEntry[]
  fixas: FixedExpenseEntry[]
  variaveis: VariableExpenseEntry[]
  dividas: DebtEntry[]
  investimentos: InvestmentEntry[]
  metas: GoalEntry[]
  bens: AssetEntry[]
}

interface MonthSummary {
  referencia: MonthReference
  label: string
  receitas: number
  despesas: number
  saldo: number
  patrimonio: number
}

interface SpendingInsight {
  categoria: string
  valor: number
  percentual: number
  potencialReducao: number
}

interface DebtReleaseInsight {
  id: string
  descricao: string
  cartao: string
  parcelaAtual: string
  valor: number
  ultimaParcelaEm: MonthReference
  recursoLivreEm: MonthReference
  mesesParaLiberar: number
}

interface ReleaseMonthSummary {
  referencia: MonthReference
  valor: number
  quantidade: number
}

const navigationItems: Array<{
  id: ViewTab
  label: string
  icon: ReactNode
  accentClass: string
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: <ChartNoAxesCombined className="h-4 w-4" />, accentClass: 'text-emerald-400' },
  { id: 'receitas', label: 'Receitas', icon: <Wallet className="h-4 w-4" />, accentClass: 'text-emerald-400' },
  { id: 'fixas', label: 'Despesas Fixas', icon: <Receipt className="h-4 w-4" />, accentClass: 'text-rose-400' },
  { id: 'variaveis', label: 'Despesas Variáveis', icon: <CircleDollarSign className="h-4 w-4" />, accentClass: 'text-amber-400' },
  { id: 'dividas', label: 'Dívidas / Cartões', icon: <CreditCard className="h-4 w-4" />, accentClass: 'text-violet-400' },
  { id: 'investimentos', label: 'Investimentos', icon: <PiggyBank className="h-4 w-4" />, accentClass: 'text-sky-400' },
  { id: 'bens', label: 'Bens', icon: <House className="h-4 w-4" />, accentClass: 'text-teal-400' },
  { id: 'metas', label: 'Metas Atuais', icon: <Goal className="h-4 w-4" />, accentClass: 'text-pink-400' },
  { id: 'config', label: 'Backup & Importar', icon: <Landmark className="h-4 w-4" />, accentClass: 'text-muted-foreground' },
]

export default function FinanceDashboard() {
  const initialStateRef = useRef<FinanceState | null>(null)
  if (!initialStateRef.current) {
    initialStateRef.current = loadInitialState()
  }

  const [financeState, setFinanceState] = useState<FinanceState>(initialStateRef.current)
  const [activeTab, setActiveTab] = useState<ViewTab>('dashboard')
  const [selectedMonthReference, setSelectedMonthReference] = useState<MonthReference>(() =>
    getSuggestedMonthReference(initialStateRef.current ?? createInitialFinanceState())
  )
  const [modalState, setModalState] = useState<ModalState>({
    open: false,
    tab: 'receitas',
    mode: 'create',
    itemId: null,
  })
  const [formState, setFormState] = useState<FormState>(() => getDefaultFormState('receitas', selectedMonthReference))
  const [statusFilters, setStatusFilters] = useState<Record<PaymentStatusTab, ExpenseStatusFilter>>({
    fixas: 'Todas',
    variaveis: 'Todas',
    dividas: 'Todas',
  })
  const [assetFilters, setAssetFilters] = useState({ descricao: '', valorMinimo: '' })
  const [importError, setImportError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    window.localStorage.setItem(financeStorageKey, JSON.stringify(financeState))
  }, [financeState])

  const availableMonthReferences = useMemo(
    () => getAvailableMonthReferences(financeState, selectedMonthReference),
    [financeState, selectedMonthReference]
  )

  const monthData = useMemo(
    () => getMonthScopedFinanceData(financeState, selectedMonthReference),
    [financeState, selectedMonthReference]
  )

  const totals = useMemo(() => {
    const totalReceitas = monthData.receitas.reduce((acc, item) => acc + item.valor, 0)
    const totalFixas = monthData.fixas.reduce((acc, item) => acc + item.valor, 0)
    const totalVariaveis = monthData.variaveis.reduce((acc, item) => acc + item.valor, 0)
    const totalDespesas = totalFixas + totalVariaveis
    const saldoMes = totalReceitas - totalDespesas
    const totalDividas =
      monthData.fixas.filter((item) => item.status === 'A pagar').reduce((acc, item) => acc + item.valor, 0) +
      monthData.variaveis.filter((item) => item.status === 'A pagar').reduce((acc, item) => acc + item.valor, 0) +
      monthData.dividas.filter((item) => item.status === 'A pagar').reduce((acc, item) => acc + item.valor, 0)
    const totalParcelamentos = monthData.dividas
      .filter((item) => item.status === 'A pagar')
      .reduce((acc, item) => acc + item.valor, 0)
    const totalInvestimentos = monthData.investimentos.reduce((acc, item) => acc + item.valor, 0)
    const totalBens = monthData.bens.reduce((acc, item) => acc + item.valor, 0)
    const patrimonioLiquido = totalInvestimentos + totalBens - totalParcelamentos + saldoMes

    return {
      totalReceitas,
      totalFixas,
      totalVariaveis,
      totalDespesas,
      saldoMes,
      totalDividas,
      totalInvestimentos,
      totalBens,
      patrimonioLiquido,
    }
  }, [monthData])

  const contasVencer = useMemo<UpcomingExpense[]>(() => {
    return [
      ...monthData.fixas
        .filter((item) => item.status === 'A pagar')
        .map((item) => ({
          id: `fixa-${item.id}`,
          descricao: item.descricao,
          vencimento: item.vencimento,
          valor: item.valor,
          origem: 'Fixa' as const,
          status: item.status,
        })),
      ...monthData.variaveis
        .filter((item) => item.status === 'A pagar')
        .map((item) => ({
          id: `variavel-${item.id}`,
          descricao: item.descricao,
          vencimento: item.vencimento,
          valor: item.valor,
          origem: 'Variável' as const,
          status: item.status,
        })),
    ]
      .sort((a, b) => parseBrazilianDate(a.vencimento).getTime() - parseBrazilianDate(b.vencimento).getTime())
      .slice(0, 5)
  }, [monthData.fixas, monthData.variaveis])

  const resumoCategorias = useMemo<SummaryCategory[]>(() => {
    const grouped = new Map<string, number>()

    monthData.fixas.forEach((item) => {
      grouped.set(item.categoria, (grouped.get(item.categoria) ?? 0) + item.valor)
    })

    monthData.variaveis.forEach((item) => {
      grouped.set(item.categoria, (grouped.get(item.categoria) ?? 0) + item.valor)
    })

    monthData.dividas.forEach((item) => {
      grouped.set(item.categoria, (grouped.get(item.categoria) ?? 0) + item.valor)
    })

    const total = [...grouped.values()].reduce((acc, value) => acc + value, 0)

    return [...grouped.entries()]
      .map(([categoria, valor]) => ({
        categoria,
        valor,
        percentual: total > 0 ? (valor / total) * 100 : 0,
      }))
      .sort((a, b) => b.valor - a.valor)
  }, [monthData.dividas, monthData.fixas, monthData.variaveis])

  const metas = useMemo(
    () =>
      monthData.metas.map((meta) => ({
        ...meta,
        percentual: meta.metaFinal > 0 ? Math.min((meta.valorAtual / meta.metaFinal) * 100, 100) : 0,
      })),
    [monthData.metas]
  )

  const resumoConsolidado = useMemo<ConsolidatedSummaryItem[]>(() => {
    const totalDividasCartoes = monthData.dividas.reduce((acc, item) => acc + item.valor, 0)

    return [
      {
        label: 'Despesas Fixas',
        valor: totals.totalFixas,
        helper: 'Custos recorrentes considerados na referência atual',
        valueClassName: 'text-rose-400',
      },
      {
        label: 'Despesas Variáveis do mês',
        valor: totals.totalVariaveis,
        helper: formatMonthReferenceLabel(selectedMonthReference),
        valueClassName: 'text-amber-400',
      },
      {
        label: 'Dívidas / Cartões',
        valor: totalDividasCartoes,
        helper: 'Soma dos lançamentos da aba no mês selecionado',
        valueClassName: 'text-violet-400',
      },
    ]
  }, [monthData.dividas, selectedMonthReference, totals.totalFixas, totals.totalVariaveis])

  const monthlySummaries = useMemo<MonthSummary[]>(() => {
    return availableMonthReferences.map((referencia) => buildMonthSummary(financeState, referencia))
  }, [availableMonthReferences, financeState])

  const pieChartData = useMemo(() => {
    if (resumoCategorias.length === 0) {
      return [{ categoria: 'Sem gastos', valor: 1 }]
    }

    return resumoCategorias.map((item) => ({ categoria: item.categoria, valor: item.valor }))
  }, [resumoCategorias])

  const spendingInsights = useMemo<SpendingInsight[]>(() => {
    if (resumoCategorias.length === 0) {
      return []
    }

    const totalMonitorado = resumoCategorias.reduce((acc, item) => acc + item.valor, 0)
    const mediaPorCategoria = totalMonitorado / resumoCategorias.length
    const highlightedCategories = resumoCategorias.filter(
      (item) => item.valor >= mediaPorCategoria * 1.35 || item.percentual >= 25
    )
    const selectedCategories = highlightedCategories.length > 0 ? highlightedCategories : resumoCategorias.filter((item) => item.percentual >= 18)

    return selectedCategories.slice(0, 3).map((item) => ({
      categoria: item.categoria,
      valor: item.valor,
      percentual: item.percentual,
      potencialReducao: item.valor * 0.1,
    }))
  }, [resumoCategorias])

  const allDebtReleaseInsights = useMemo<DebtReleaseInsight[]>(() => {
    return monthData.dividas
      .filter((item) => item.status === 'A pagar')
      .map((item) => {
        const installmentPlan = parseInstallmentPlan(item.parcela)
        if (!installmentPlan) {
          return null
        }

        const remainingInstallments = installmentPlan.totalInstallments - installmentPlan.currentInstallment
        const mesesParaLiberar = remainingInstallments + 1

        return {
          id: `${item.id}-${item.referencia}`,
          descricao: item.descricao,
          cartao: item.cartao,
          parcelaAtual: item.parcela,
          valor: item.valor,
          ultimaParcelaEm: shiftMonthReference(item.referencia, remainingInstallments),
          recursoLivreEm: shiftMonthReference(item.referencia, mesesParaLiberar),
          mesesParaLiberar,
        }
      })
      .filter((item): item is DebtReleaseInsight => item !== null && item.mesesParaLiberar <= 6)
      .sort((a, b) => a.mesesParaLiberar - b.mesesParaLiberar || b.valor - a.valor)
  }, [monthData.dividas])

  const debtReleaseInsights = useMemo(() => allDebtReleaseInsights.slice(0, 4), [allDebtReleaseInsights])

  const releaseMonthSummaries = useMemo<ReleaseMonthSummary[]>(() => {
    const grouped = new Map<MonthReference, ReleaseMonthSummary>()

    allDebtReleaseInsights.forEach((item) => {
      const current = grouped.get(item.recursoLivreEm)
      if (current) {
        grouped.set(item.recursoLivreEm, {
          ...current,
          valor: current.valor + item.valor,
          quantidade: current.quantidade + 1,
        })
        return
      }

      grouped.set(item.recursoLivreEm, {
        referencia: item.recursoLivreEm,
        valor: item.valor,
        quantidade: 1,
      })
    })

    return [...grouped.values()].sort((a, b) => a.referencia.localeCompare(b.referencia)).slice(0, 3)
  }, [allDebtReleaseInsights])

  const currentTableData = useMemo<FinanceItem[]>(() => {
    if (activeTab === 'dashboard' || activeTab === 'config') {
      return []
    }

    return monthData[activeTab]
  }, [activeTab, monthData])

  const filteredTableData = useMemo<FinanceItem[]>(() => {
    if (activeTab === 'dashboard' || activeTab === 'config') {
      return []
    }

    if (activeTab === 'fixas' || activeTab === 'variaveis' || activeTab === 'dividas') {
      const selectedFilter = statusFilters[activeTab]
      if (selectedFilter === 'Todas') {
        return currentTableData
      }

      return currentTableData.filter((item) => {
        const typedItem = item as FixedExpenseEntry | VariableExpenseEntry | DebtEntry
        return typedItem.status === selectedFilter
      })
    }

    if (activeTab === 'bens') {
      const descricaoFiltro = assetFilters.descricao.trim().toLowerCase()
      const valorMinimo = Number(assetFilters.valorMinimo)
      const hasMinValue = assetFilters.valorMinimo.trim() !== '' && !Number.isNaN(valorMinimo)

      return currentTableData.filter((item) => {
        const typedItem = item as AssetEntry
        const matchesDescription =
          descricaoFiltro.length === 0 || typedItem.descricao.toLowerCase().includes(descricaoFiltro)
        const matchesValue = !hasMinValue || typedItem.valor >= valorMinimo
        return matchesDescription && matchesValue
      })
    }

    return currentTableData
  }, [activeTab, assetFilters.descricao, assetFilters.valorMinimo, currentTableData, statusFilters])

  const tableConfig = activeTab !== 'dashboard' && activeTab !== 'config' ? getTableConfig(activeTab) : null
  const modalLabels = getModalLabels(modalState.tab)
  const modalItem = useMemo(() => {
    if (!modalState.itemId) {
      return null
    }

    return financeState[modalState.tab].find((item) => item.id === modalState.itemId) ?? null
  }, [financeState, modalState])

  useEffect(() => {
    if (!modalState.open) {
      return
    }

    if (modalState.mode === 'create') {
      setFormState(getDefaultFormState(modalState.tab, selectedMonthReference))
      return
    }

    if (modalItem) {
      setFormState(getFormStateFromItem(modalState.tab, modalItem, selectedMonthReference))
    }
  }, [modalItem, modalState, selectedMonthReference])

  const kpiCards: KpiCardProps[] = [
    {
      label: 'Receitas Totais',
      value: formatCurrency(totals.totalReceitas),
      helper: 'Entradas do mês de referência',
      icon: <ArrowUpRight className="h-4 w-4" />,
      valueClassName: 'text-emerald-400',
    },
    {
      label: 'Despesas Totais',
      value: formatCurrency(totals.totalDespesas),
      helper: 'Fixas + variáveis',
      icon: <ArrowDownRight className="h-4 w-4" />,
      valueClassName: 'text-rose-400',
    },
    {
      label: 'Saldo do Mês',
      value: formatCurrency(totals.saldoMes),
      helper: 'Receitas menos despesas',
      icon: <Wallet className="h-4 w-4" />,
      valueClassName: totals.saldoMes < 0 ? 'text-rose-400' : 'text-sky-400',
    },
    {
      label: 'Investimentos',
      value: formatCurrency(totals.totalInvestimentos),
      helper: 'Ativos financeiros do mês',
      icon: <PiggyBank className="h-4 w-4" />,
      valueClassName: 'text-violet-400',
    },
    {
      label: 'Bens',
      value: formatCurrency(totals.totalBens),
      helper: 'Patrimônio físico e bens declarados',
      icon: <House className="h-4 w-4" />,
      valueClassName: 'text-amber-400',
    },
    {
      label: 'Dívidas em Aberto',
      value: formatCurrency(totals.totalDividas),
      helper: 'Fixas, variáveis e parcelamentos pendentes do mês',
      icon: <CreditCard className="h-4 w-4" />,
      valueClassName: 'text-muted-foreground',
    },
    {
      label: 'Patrimônio Líquido',
      value: formatCurrency(totals.patrimonioLiquido),
      helper: 'Investimentos + bens - dívidas + saldo',
      icon: <Landmark className="h-4 w-4" />,
      valueClassName: 'text-teal-400',
    },
  ]

  function handleOpenCreate(tab: FinanceTab) {
    setModalState({ open: true, tab, mode: 'create', itemId: null })
  }

  function handleOpenEdit(tab: FinanceTab, itemId: number) {
    setModalState({ open: true, tab, mode: 'edit', itemId, })
  }

  function handleDelete(tab: FinanceTab, itemId: number) {
    setFinanceState((current) => ({
      ...current,
      [tab]: current[tab].filter((item) => item.id !== itemId),
    }))
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(financeState, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'financeiro_backup_custom.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleImportClick() {
    fileInputRef.current?.click()
  }

  function handleImportChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : ''
        const parsed = JSON.parse(text) as unknown

        if (!isFinanceState(parsed)) {
          setImportError('Estrutura de arquivo inválida.')
          return
        }

        const nextState = normalizeFinanceState(parsed)
        setFinanceState(nextState)
        setSelectedMonthReference(getSuggestedMonthReference(nextState))
        setImportError(null)
      } catch {
        setImportError('Erro ao ler o arquivo JSON.')
      } finally {
        event.target.value = ''
      }
    }

    reader.readAsText(file)
  }

  function handleFormChange(field: keyof FormState, value: string) {
    setFormState((current) => ({
      ...current,
      [field]: field === 'status' ? (value as FixedExpenseStatus) : value,
    }))
  }

  function handleSubmit() {
    const tab = modalState.tab
    const descricao = formState.descricao.trim()
    const categoria = formState.categoria.trim()
    const extra1 = formState.extra1.trim()
    const extra2 = formState.extra2.trim()
    const vencimento = formState.vencimento.trim()
    const referencia = formState.referencia.trim() || selectedMonthReference
    const valor = Number(formState.valor)

    if (!descricao || Number.isNaN(valor)) {
      return
    }

    if ((tab === 'receitas' || tab === 'fixas' || tab === 'variaveis') && (!extra1 || !extra2)) {
      return
    }

    if (tab === 'variaveis' && !vencimento) {
      return
    }

    if (tab === 'dividas' && (!categoria || !extra1 || !extra2 || !referencia)) {
      return
    }

    if (tab === 'investimentos' && (!extra1 || !extra2 || !referencia)) {
      return
    }

    if (tab === 'metas' && (Number.isNaN(Number(extra1)) || !referencia)) {
      return
    }

    if (tab === 'bens' && !referencia) {
      return
    }

    setFinanceState((current) => {
      const nextEntries = [...current[tab]]
      const nextId = nextEntries.length > 0 ? Math.max(...nextEntries.map((entry) => entry.id)) + 1 : 1

      if (tab === 'dividas' && modalState.mode === 'create') {
        const newItems = buildDebtInstallmentItems({
          startingId: nextId,
          formState: { ...formState, referencia },
        })

        return {
          ...current,
          dividas: [...current.dividas, ...newItems],
        }
      }

      if (tab === 'fixas') {
        const itemId = modalState.mode === 'edit' && modalState.itemId ? modalState.itemId : nextId
        const existingItem = modalState.mode === 'edit' ? current.fixas.find((entry) => entry.id === itemId) ?? null : null
        const baseItem = buildItemFromForm('fixas', {
          id: itemId,
          formState: { ...formState, referencia },
        }) as FixedExpenseEntry
        const nextItem: FixedExpenseEntry = {
          ...baseItem,
          status: existingItem?.status ?? baseItem.status,
          statusByReference: mergeFixedExpenseStatusByReference(existingItem ?? baseItem, referencia, formState.status),
        }

        if (modalState.mode === 'edit' && modalState.itemId) {
          const itemIndex = nextEntries.findIndex((entry) => entry.id === modalState.itemId)
          if (itemIndex >= 0) {
            nextEntries[itemIndex] = nextItem
          }
        } else {
          nextEntries.push(nextItem)
        }

        return {
          ...current,
          fixas: nextEntries as FixedExpenseEntry[],
        }
      }

      const item = buildItemFromForm(tab, {
        id: modalState.mode === 'edit' && modalState.itemId ? modalState.itemId : nextId,
        formState: { ...formState, referencia },
      })

      if (modalState.mode === 'edit' && modalState.itemId) {
        const itemIndex = nextEntries.findIndex((entry) => entry.id === modalState.itemId)
        if (itemIndex >= 0) {
          nextEntries[itemIndex] = item
        }
      } else {
        nextEntries.push(item)
      }

      return {
        ...current,
        [tab]: nextEntries,
      }
    })

    if (tab === 'dividas' || tab === 'investimentos' || tab === 'metas' || tab === 'bens') {
      setSelectedMonthReference(referencia)
    } else if (tab === 'receitas' || tab === 'variaveis') {
      setSelectedMonthReference(getMonthReferenceFromDate(extra2))
    } else if (tab === 'fixas') {
      setSelectedMonthReference(referencia)
    }

    setModalState((current) => ({ ...current, open: false }))
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="border-b border-border bg-card/70 lg:min-h-screen lg:w-72 lg:border-b-0 lg:border-r">
          <div className="flex h-full flex-col justify-between">
            <div>
              <div className="border-b border-border px-6 py-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-success/15 p-3 text-success">
                    <ChartNoAxesCombined className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="text-sm font-bold tracking-[0.24em] text-foreground">CONTROLE</h1>
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-success">Financeiro</p>
                  </div>
                </div>
              </div>

              <nav className="space-y-1 p-4">
                {navigationItems.map((item) => {
                  const isActive = activeTab === item.id

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-retool-sm'
                          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                      )}
                    >
                      <span className={cn('shrink-0', isActive ? 'text-primary-foreground' : item.accentClass)}>{item.icon}</span>
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </nav>
            </div>

            <div className="border-t border-border p-4">
              <div className="rounded-2xl border border-border bg-muted/40 p-4">
                <p className="text-xs italic text-muted-foreground">
                  "Não é sobre ter mais dinheiro, é sobre fazer melhor com o que você já tem."
                </p>
              </div>
            </div>
          </div>
        </aside>

        <main className="flex-1">
          <header className="border-b border-border px-6 py-5 lg:px-8">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-col gap-3">
                <Badge variant="secondary" className="w-fit gap-2 rounded-full px-3 py-1.5 text-xs font-medium">
                  <CalendarDays className="h-3.5 w-3.5 text-sky-400" />
                  Referência atual: <strong className="text-foreground">{formatMonthReferenceLabel(selectedMonthReference)}</strong>
                </Badge>
                <p className="text-xs text-muted-foreground">
                  O Salário Principal, as despesas fixas, investimentos, bens e metas permanecem visíveis em todos os meses. Receitas adicionais, despesas variáveis e dívidas continuam separadas pela referência escolhida.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Mês anterior"
                    onClick={() => setSelectedMonthReference((current) => shiftMonthReference(current, -1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Select value={selectedMonthReference} onValueChange={setSelectedMonthReference}>
                    <SelectTrigger className="w-[220px]">
                      <SelectValue placeholder="Selecione o mês" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableMonthReferences.map((reference) => (
                        <SelectItem key={reference} value={reference}>
                          {formatMonthReferenceLabel(reference)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Próximo mês"
                    onClick={() => setSelectedMonthReference((current) => shiftMonthReference(current, 1))}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedMonthReference(getCurrentMonthReference())}
                >
                  Ir para mês atual
                </Button>
              </div>
            </div>
          </header>

          <div className="space-y-8 p-6 lg:p-8">
            {activeTab === 'dashboard' && (
              <>
                <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
                  {kpiCards.map((card) => (
                    <KpiCard
                      key={card.label}
                      label={card.label}
                      value={card.value}
                      helper={card.helper}
                      icon={card.icon}
                      valueClassName={card.valueClassName}
                    />
                  ))}
                </section>

                <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                  <Card className="xl:col-span-2">
                    <CardHeader>
                      <CardTitle className="text-base">Fluxo mensal</CardTitle>
                      <CardDescription>Receitas e despesas por mês de referência</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={monthlySummaries} barGap={10}>
                            <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                            <YAxis
                              tickLine={false}
                              axisLine={false}
                              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                              tickFormatter={(value: number) => formatCompactCurrency(value)}
                            />
                            <Tooltip
                              formatter={(value) => formatTooltipValue(value)}
                              contentStyle={{
                                borderRadius: 12,
                                border: '1px solid hsl(var(--border))',
                                background: 'hsl(var(--card))',
                                color: 'hsl(var(--card-foreground))',
                              }}
                            />
                            <Bar dataKey="receitas" fill="#10b981" radius={[8, 8, 0, 0]} />
                            <Bar dataKey="despesas" fill="#ef4444" radius={[8, 8, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Gastos por categoria</CardTitle>
                      <CardDescription>Fixas, variáveis e dívidas de {formatMonthReferenceLabel(selectedMonthReference)}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={pieChartData}
                              cx="50%"
                              cy="50%"
                              innerRadius={70}
                              outerRadius={100}
                              dataKey="valor"
                              nameKey="categoria"
                              paddingAngle={3}
                            >
                              {pieChartData.map((entry, index) => (
                                <Cell key={`${entry.categoria}-${index}`} fill={piePalette[index % piePalette.length] ?? 'hsl(var(--chart-1))'} />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(value) => formatTooltipValue(value)}
                              contentStyle={{
                                borderRadius: 12,
                                border: '1px solid hsl(var(--border))',
                                background: 'hsl(var(--card))',
                                color: 'hsl(var(--card-foreground))',
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </section>

                <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Contas a vencer</CardTitle>
                      <CardDescription>Fixas e variáveis pendentes do mês</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {contasVencer.length === 0 ? (
                        <EmptyState message="Nenhuma conta pendente para esta referência." />
                      ) : (
                        contasVencer.map((item) => (
                          <div key={item.id} className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-4">
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-card-foreground">{item.descricao}</p>
                                <Badge variant={item.origem === 'Fixa' ? 'secondary' : 'warning'} className="text-[10px] uppercase">
                                  {item.origem}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground">Vence em: {item.vencimento}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold text-rose-400">{formatCurrency(item.valor)}</p>
                              <Badge variant={item.status === 'Pago' ? 'success' : 'warning'} className="mt-1 text-[10px] uppercase">
                                {item.status}
                              </Badge>
                            </div>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Resumo consolidado</CardTitle>
                      <CardDescription>Totais do mês e equivalência percentual por categoria</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        {resumoConsolidado.map((item) => (
                          <div key={item.label} className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-4">
                            <div>
                              <p className="text-sm font-semibold text-card-foreground">{item.label}</p>
                              <p className="text-xs text-muted-foreground">{item.helper}</p>
                            </div>
                            <p className={cn('text-sm font-bold', item.valueClassName)}>{formatCurrency(item.valor)}</p>
                          </div>
                        ))}
                      </div>

                      {resumoCategorias.length === 0 ? (
                        <EmptyState message="Sem despesas por categoria nesta referência." />
                      ) : (
                        <div className="space-y-4 border-t border-border pt-4">
                          {resumoCategorias.map((item) => (
                            <div key={item.categoria} className="rounded-xl border border-border bg-muted/30 p-4">
                              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                                <span className="font-semibold text-card-foreground">{item.categoria}</span>
                                <span className="font-medium text-muted-foreground">
                                  {formatCurrency(item.valor)} ({item.percentual.toFixed(1)}%)
                                </span>
                              </div>
                              <Progress value={item.percentual} className="h-2 bg-secondary [&_[data-slot=progress-indicator]]:bg-warning" />
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Metas financeiras</CardTitle>
                      <CardDescription>Progresso das metas na referência atual</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      {metas.length === 0 ? (
                        <EmptyState message="Nenhuma meta cadastrada para este mês." />
                      ) : (
                        metas.map((meta) => (
                          <div key={meta.id} className="space-y-2">
                            <div className="flex items-center justify-between gap-3 text-sm">
                              <span className="font-semibold text-card-foreground">{meta.nome}</span>
                              <span className="text-muted-foreground">
                                {formatCurrency(meta.valorAtual)} /{' '}
                                <strong className="text-card-foreground">{formatCurrency(meta.metaFinal)}</strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <Progress value={meta.percentual} className="h-2.5 flex-1" />
                              <span className="text-xs font-bold text-success">{meta.percentual.toFixed(0)}%</span>
                            </div>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                </section>

                <section>
                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Alertas de gastos em excesso</CardTitle>
                        <CardDescription>Onde o orçamento está mais concentrado em {formatMonthReferenceLabel(selectedMonthReference)}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {spendingInsights.length === 0 ? (
                          <EmptyState message="Sem gastos suficientes para gerar alertas nesta referência." />
                        ) : (
                          spendingInsights.map((item) => (
                            <div key={item.categoria} className="rounded-xl border border-border bg-muted/30 p-4">
                              <div className="flex items-start justify-between gap-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <div className="rounded-lg bg-warning/15 p-2 text-warning">
                                      <ArrowDownRight className="h-4 w-4" />
                                    </div>
                                    <p className="text-sm font-semibold text-card-foreground">{item.categoria}</p>
                                  </div>
                                  <p className="text-sm text-muted-foreground">
                                    Concentra {item.percentual.toFixed(1)}% das saídas monitoradas do mês.
                                  </p>
                                </div>
                                <p className="text-sm font-bold text-warning">{formatCurrency(item.valor)}</p>
                              </div>
                              <div className="mt-3 space-y-2">
                                <Progress
                                  value={Math.min(item.percentual, 100)}
                                  className="h-2 bg-secondary [&_[data-slot=progress-indicator]]:bg-warning"
                                />
                                <p className="text-xs text-muted-foreground">
                                  Se houver redução de cerca de 10%, você pode liberar {formatCurrency(item.potencialReducao)} já no próximo ciclo.
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Recursos que serão liberados</CardTitle>
                        <CardDescription>Parcelas próximas do fim e valores que tendem a sobrar nos próximos meses</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-5">
                        {debtReleaseInsights.length === 0 ? (
                          <EmptyState message="Nenhuma parcela com término próximo foi encontrada para esta referência." />
                        ) : (
                          <>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                              {releaseMonthSummaries.map((item) => (
                                <div key={item.referencia} className="rounded-xl border border-border bg-muted/30 p-4">
                                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                                    {formatMonthReferenceLabel(item.referencia)}
                                  </p>
                                  <p className="mt-2 text-xl font-bold text-success">{formatCurrency(item.valor)}</p>
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    {item.quantidade} {item.quantidade === 1 ? 'parcela termina' : 'parcelas terminam'}
                                  </p>
                                </div>
                              ))}
                            </div>

                            <div className="space-y-3 border-t border-border pt-4">
                              {debtReleaseInsights.map((item) => (
                                <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 p-4">
                                  <div>
                                    <p className="text-sm font-semibold text-card-foreground">{item.descricao}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {item.cartao} • parcela atual {item.parcelaAtual}
                                    </p>
                                    <p className="mt-1 text-xs text-success">
                                      Última cobrança em {formatMonthReferenceLabel(item.ultimaParcelaEm)}. Recurso disponível em{' '}
                                      {formatMonthReferenceLabel(item.recursoLivreEm)}.
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-sm font-bold text-success">{formatCurrency(item.valor)}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {item.mesesParaLiberar === 1 ? 'Libera no próximo mês' : `Libera em ${item.mesesParaLiberar} meses`}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </section>
              </>
            )}

            {activeTab !== 'dashboard' && activeTab !== 'config' && tableConfig ? (
              <section className="space-y-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">{tableConfig.title}</h2>
                    <p className="text-sm text-muted-foreground">{tableConfig.description}</p>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    {(activeTab === 'fixas' || activeTab === 'variaveis' || activeTab === 'dividas') && (
                      <div className="flex items-center gap-2">
                        <Label htmlFor="payment-status-filter" className="text-sm text-muted-foreground">
                          Status
                        </Label>
                        <Select
                          value={statusFilters[activeTab]}
                          onValueChange={(value) =>
                            setStatusFilters((current) => ({
                              ...current,
                              [activeTab]: value as ExpenseStatusFilter,
                            }))
                          }
                        >
                          <SelectTrigger id="payment-status-filter" className="w-[180px]">
                            <SelectValue placeholder="Filtrar status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Todas">Todas</SelectItem>
                            <SelectItem value="A pagar">A pagar</SelectItem>
                            <SelectItem value="Pago">Pago</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {activeTab === 'bens' && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="asset-description-filter">Descrição do bem</Label>
                          <Input
                            id="asset-description-filter"
                            value={assetFilters.descricao}
                            onChange={(event) =>
                              setAssetFilters((current) => ({ ...current, descricao: event.target.value }))
                            }
                            placeholder="Filtrar por descrição"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="asset-min-value-filter">Valor mínimo</Label>
                          <Input
                            id="asset-min-value-filter"
                            type="number"
                            step="0.01"
                            value={assetFilters.valorMinimo}
                            onChange={(event) =>
                              setAssetFilters((current) => ({ ...current, valorMinimo: event.target.value }))
                            }
                            placeholder="0,00"
                          />
                        </div>
                      </div>
                    )}

                    <Button
                      type="button"
                      onClick={() => handleOpenCreate(activeTab)}
                      className={cn('gap-2 text-sm font-semibold', tableConfig.actionClassName)}
                    >
                      <Plus className="h-4 w-4" />
                      {tableConfig.actionLabel}
                    </Button>
                  </div>
                </div>

                <Card>
                  <CardHeader className="pb-0">
                    <CardDescription>Exibindo dados de {formatMonthReferenceLabel(selectedMonthReference)}</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <FinanceTable
                      tab={activeTab}
                      data={filteredTableData}
                      columns={tableConfig.columns}
                      onEdit={handleOpenEdit}
                      onDelete={handleDelete}
                    />
                  </CardContent>
                </Card>
              </section>
            ) : null}

            {activeTab === 'config' && (
              <section className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Configurações & Gestão de Dados</h2>
                  <p className="text-sm text-muted-foreground">
                    Salve o seu progresso localmente ou faça o backup completo de todas as referências mensais.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Download className="h-5 w-5 text-success" /> Exportar Dados
                      </CardTitle>
                      <CardDescription>
                        Gere um arquivo JSON com todas as suas informações atuais para guardar no seu computador.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button type="button" variant="secondary" onClick={handleExport} className="gap-2">
                        <Download className="h-4 w-4" /> Fazer Backup
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <FileUp className="h-5 w-5 text-sky-400" /> Restaurar / Importar Dados
                      </CardTitle>
                      <CardDescription>
                        Selecione um arquivo exportado anteriormente para recuperar seus lançamentos.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json"
                        onChange={handleImportChange}
                        className="hidden"
                      />
                      <Button type="button" onClick={handleImportClick} className="gap-2">
                        <FileUp className="h-4 w-4" /> Importar Backup
                      </Button>
                      {importError ? <p className="text-sm text-destructive">{importError}</p> : null}
                    </CardContent>
                  </Card>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>

      <Dialog
        open={modalState.open}
        onOpenChange={(open) => {
          setModalState((current) => ({ ...current, open }))
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{modalState.mode === 'create' ? 'Adicionar lançamento' : 'Editar lançamento'}</DialogTitle>
            <DialogDescription>Preencha os campos abaixo para atualizar o controle financeiro.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="descricao">Descrição / Nome</Label>
              <Input
                id="descricao"
                value={formState.descricao}
                onChange={(event) => handleFormChange('descricao', event.target.value)}
                placeholder="Digite a descrição"
              />
            </div>

            {modalLabels.showExtraFields ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="extra1">{modalLabels.extra1}</Label>
                  <Input
                    id="extra1"
                    value={formState.extra1}
                    onChange={(event) => handleFormChange('extra1', event.target.value)}
                    placeholder={modalLabels.extra1Placeholder}
                    disabled={modalLabels.disableExtra1}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="extra2">{modalLabels.extra2}</Label>
                  <Input
                    id="extra2"
                    value={formState.extra2}
                    onChange={(event) => handleFormChange('extra2', event.target.value)}
                    placeholder={modalLabels.extra2Placeholder}
                    disabled={modalLabels.disableExtra2}
                  />
                </div>
              </div>
            ) : null}

            {modalState.tab === 'dividas' ? (
              <div className="space-y-2">
                <Label htmlFor="categoria-divida">Categoria</Label>
                <Input
                  id="categoria-divida"
                  value={formState.categoria}
                  onChange={(event) => handleFormChange('categoria', event.target.value)}
                  placeholder="Ex.: Casa, Lazer, Transporte"
                />
              </div>
            ) : null}

            {modalState.tab === 'variaveis' ? (
              <div className="space-y-2">
                <Label htmlFor="vencimento">Data de vencimento (DD/MM/AAAA)</Label>
                <Input
                  id="vencimento"
                  value={formState.vencimento}
                  onChange={(event) => handleFormChange('vencimento', event.target.value)}
                  placeholder="10/08/2026"
                />
              </div>
            ) : null}

            {modalLabels.showReferenceField ? (
              <div className="space-y-2">
                <Label htmlFor="referencia">Mês de referência</Label>
                <Input
                  id="referencia"
                  type="month"
                  value={formState.referencia}
                  onChange={(event) => handleFormChange('referencia', event.target.value)}
                />
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="valor">{modalLabels.valueLabel}</Label>
              <Input
                id="valor"
                type="number"
                step="0.01"
                value={formState.valor}
                onChange={(event) => handleFormChange('valor', event.target.value)}
                placeholder="0.00"
              />
            </div>

            {modalState.tab === 'fixas' || modalState.tab === 'variaveis' || modalState.tab === 'dividas' ? (
              <div className="space-y-2">
                <Label htmlFor="status">Status do pagamento</Label>
                <Select value={formState.status} onValueChange={(value) => handleFormChange('status', value)}>
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Selecione o status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pago">Pago</SelectItem>
                    <SelectItem value="A pagar">A pagar</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setModalState((current) => ({ ...current, open: false }))}>
              Cancelar
            </Button>
            <Button type="button" onClick={handleSubmit}>
              Confirmar lançamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function loadInitialState(): FinanceState {
  const saved = window.localStorage.getItem(financeStorageKey)
  if (!saved) {
    return createInitialFinanceState()
  }

  try {
    const parsed = JSON.parse(saved) as unknown
    return isFinanceState(parsed) ? normalizeFinanceState(parsed) : createInitialFinanceState()
  } catch {
    return createInitialFinanceState()
  }
}

function getDefaultFormState(tab: FinanceTab, selectedMonthReference: MonthReference): FormState {
  const defaultDate = formatReferenceAsBrazilianDate(selectedMonthReference, 1)

  if (tab === 'receitas') {
    return {
      descricao: '',
      categoria: '',
      extra1: '',
      extra2: defaultDate,
      vencimento: '',
      valor: '',
      status: 'A pagar',
      referencia: selectedMonthReference,
    }
  }

  if (tab === 'fixas') {
    return {
      descricao: '',
      categoria: '',
      extra1: '',
      extra2: defaultDate,
      vencimento: '',
      valor: '',
      status: 'A pagar',
      referencia: selectedMonthReference,
    }
  }

  if (tab === 'variaveis') {
    return {
      descricao: '',
      categoria: '',
      extra1: '',
      extra2: defaultDate,
      vencimento: defaultDate,
      valor: '',
      status: 'A pagar',
      referencia: selectedMonthReference,
    }
  }

  if (tab === 'metas') {
    return {
      descricao: '',
      categoria: '',
      extra1: '0',
      extra2: '',
      vencimento: '',
      valor: '',
      status: 'A pagar',
      referencia: selectedMonthReference,
    }
  }

  return {
    descricao: '',
    categoria: '',
    extra1: '',
    extra2: '',
    vencimento: '',
    valor: '',
    status: 'A pagar',
    referencia: selectedMonthReference,
  }
}

function getFormStateFromItem(tab: FinanceTab, item: FinanceItem, selectedMonthReference: MonthReference): FormState {
  if (tab === 'receitas') {
    const typedItem = item as RevenueEntry
    const isRecurringRevenue = isRecurringRevenueEntry(typedItem)
    return {
      descricao: typedItem.descricao,
      categoria: '',
      extra1: typedItem.categoria,
      extra2: isRecurringRevenue ? buildRecurringRevenueDate(typedItem.data, selectedMonthReference) : typedItem.data,
      vencimento: '',
      valor: String(typedItem.valor),
      status: 'A pagar',
      referencia: isRecurringRevenue ? selectedMonthReference : getMonthReferenceFromDate(typedItem.data),
    }
  }

  if (tab === 'fixas') {
    const typedItem = item as FixedExpenseEntry
    return {
      descricao: typedItem.descricao,
      categoria: '',
      extra1: typedItem.categoria,
      extra2: typedItem.vencimento,
      vencimento: '',
      valor: String(typedItem.valor),
      status: getFixedExpenseStatusForReference(typedItem, selectedMonthReference),
      referencia: selectedMonthReference,
    }
  }

  if (tab === 'variaveis') {
    const typedItem = item as VariableExpenseEntry
    return {
      descricao: typedItem.descricao,
      categoria: '',
      extra1: typedItem.categoria,
      extra2: typedItem.data,
      vencimento: typedItem.vencimento,
      valor: String(typedItem.valor),
      status: typedItem.status,
      referencia: getMonthReferenceFromDate(typedItem.vencimento),
    }
  }

  if (tab === 'dividas') {
    const typedItem = item as DebtEntry
    return {
      descricao: typedItem.descricao,
      categoria: typedItem.categoria,
      extra1: typedItem.cartao,
      extra2: typedItem.parcela,
      vencimento: '',
      valor: String(typedItem.valor),
      status: typedItem.status,
      referencia: typedItem.referencia,
    }
  }

  if (tab === 'investimentos') {
    const typedItem = item as InvestmentEntry
    return {
      descricao: typedItem.descricao,
      categoria: '',
      extra1: typedItem.corretora,
      extra2: typedItem.tipo,
      vencimento: '',
      valor: String(typedItem.valor),
      status: 'A pagar',
      referencia: typedItem.referencia,
    }
  }

  if (tab === 'metas') {
    const typedItem = item as GoalEntry
    return {
      descricao: typedItem.nome,
      categoria: '',
      extra1: String(typedItem.valorAtual),
      extra2: '',
      vencimento: '',
      valor: String(typedItem.metaFinal),
      status: 'A pagar',
      referencia: typedItem.referencia,
    }
  }

  const typedItem = item as AssetEntry
  return {
    descricao: typedItem.descricao,
    categoria: '',
    extra1: '',
    extra2: '',
    vencimento: '',
    valor: String(typedItem.valor),
    status: 'A pagar',
    referencia: typedItem.referencia,
  }
}

function buildItemFromForm(tab: FinanceTab, payload: { id: number; formState: FormState }): FinanceItem {
  const { id, formState } = payload
  const value = Number(formState.valor)

  if (tab === 'receitas') {
    return {
      id,
      descricao: formState.descricao.trim(),
      categoria: formState.extra1.trim(),
      data: formState.extra2.trim(),
      valor: value,
    }
  }

  if (tab === 'fixas') {
    return {
      id,
      descricao: formState.descricao.trim(),
      categoria: formState.extra1.trim(),
      vencimento: formState.extra2.trim(),
      valor: value,
      status: 'A pagar',
      statusByReference: {},
    }
  }

  if (tab === 'variaveis') {
    return {
      id,
      descricao: formState.descricao.trim(),
      categoria: formState.extra1.trim(),
      data: formState.extra2.trim(),
      vencimento: formState.vencimento.trim(),
      valor: value,
      status: formState.status,
    }
  }

  if (tab === 'dividas') {
    return {
      id,
      descricao: formState.descricao.trim(),
      cartao: formState.extra1.trim(),
      categoria: formState.categoria.trim(),
      parcela: formState.extra2.trim(),
      valor: value,
      status: formState.status,
      referencia: formState.referencia,
    }
  }

  if (tab === 'investimentos') {
    return {
      id,
      descricao: formState.descricao.trim(),
      corretora: formState.extra1.trim(),
      tipo: formState.extra2.trim(),
      valor: value,
      referencia: formState.referencia,
    }
  }

  if (tab === 'metas') {
    return {
      id,
      nome: formState.descricao.trim(),
      valorAtual: Number(formState.extra1),
      metaFinal: value,
      referencia: formState.referencia,
    }
  }

  return {
    id,
    descricao: formState.descricao.trim(),
    valor: value,
    referencia: formState.referencia,
  }
}

interface InstallmentPlan {
  currentInstallment: number
  totalInstallments: number
}

function parseInstallmentPlan(value: string): InstallmentPlan | null {
  const match = value.trim().match(/^(\d+)\s*\/\s*(\d+)$/)
  if (!match) {
    return null
  }

  const currentInstallment = Number(match[1])
  const totalInstallments = Number(match[2])

  if (
    !Number.isInteger(currentInstallment) ||
    !Number.isInteger(totalInstallments) ||
    currentInstallment < 1 ||
    totalInstallments < 1 ||
    currentInstallment > totalInstallments
  ) {
    return null
  }

  return {
    currentInstallment,
    totalInstallments,
  }
}

function buildDebtInstallmentItems(payload: { startingId: number; formState: FormState }): DebtEntry[] {
  const { startingId, formState } = payload
  const baseItem = buildItemFromForm('dividas', { id: startingId, formState }) as DebtEntry
  const installmentPlan = parseInstallmentPlan(formState.extra2)

  if (!installmentPlan) {
    return [baseItem]
  }

  const items: DebtEntry[] = []

  for (
    let installmentNumber = installmentPlan.currentInstallment;
    installmentNumber <= installmentPlan.totalInstallments;
    installmentNumber += 1
  ) {
    const monthOffset = installmentNumber - installmentPlan.currentInstallment

    items.push({
      ...baseItem,
      id: startingId + monthOffset,
      parcela: `${installmentNumber}/${installmentPlan.totalInstallments}`,
      referencia: shiftMonthReference(formState.referencia, monthOffset),
    })
  }

  return items
}

function getModalLabels(tab: FinanceTab) {
  if (tab === 'receitas') {
    return {
      showExtraFields: true,
      showReferenceField: false,
      extra1: 'Categoria',
      extra2: 'Data de recebimento (DD/MM/AAAA)',
      extra1Placeholder: 'Ex.: Trabalho',
      extra2Placeholder: '05/07/2026',
      valueLabel: 'Valor (R$)',
      disableExtra1: false,
      disableExtra2: false,
    }
  }

  if (tab === 'fixas') {
    return {
      showExtraFields: true,
      showReferenceField: false,
      extra1: 'Categoria',
      extra2: 'Vencimento (DD/MM/AAAA)',
      extra1Placeholder: 'Ex.: Casa',
      extra2Placeholder: '10/08/2026',
      valueLabel: 'Valor (R$)',
      disableExtra1: false,
      disableExtra2: false,
    }
  }

  if (tab === 'variaveis') {
    return {
      showExtraFields: true,
      showReferenceField: false,
      extra1: 'Categoria',
      extra2: 'Data da compra (DD/MM/AAAA)',
      extra1Placeholder: 'Ex.: Alimentação',
      extra2Placeholder: '05/07/2026',
      valueLabel: 'Valor (R$)',
      disableExtra1: false,
      disableExtra2: false,
    }
  }

  if (tab === 'dividas') {
    return {
      showExtraFields: true,
      showReferenceField: true,
      extra1: 'Cartão / Credor',
      extra2: 'Parcela (ex.: 3/10)',
      extra1Placeholder: 'Ex.: Sicredi',
      extra2Placeholder: '3/10',
      valueLabel: 'Valor da parcela (R$)',
      disableExtra1: false,
      disableExtra2: false,
    }
  }

  if (tab === 'investimentos') {
    return {
      showExtraFields: true,
      showReferenceField: true,
      extra1: 'Instituição / Corretora',
      extra2: 'Tipo de ativo',
      extra1Placeholder: 'Ex.: Nubank',
      extra2Placeholder: 'CDB, Ações, FIIs...',
      valueLabel: 'Valor acumulado (R$)',
      disableExtra1: false,
      disableExtra2: false,
    }
  }

  if (tab === 'metas') {
    return {
      showExtraFields: true,
      showReferenceField: true,
      extra1: 'Valor atual guardado',
      extra2: 'Observação',
      extra1Placeholder: '4500',
      extra2Placeholder: 'Opcional',
      valueLabel: 'Meta final (R$)',
      disableExtra1: false,
      disableExtra2: true,
    }
  }

  return {
    showExtraFields: false,
    showReferenceField: true,
    extra1: '',
    extra2: '',
    extra1Placeholder: '',
    extra2Placeholder: '',
    valueLabel: 'Valor do bem (R$)',
    disableExtra1: true,
    disableExtra2: true,
  }
}

function getTableConfig(tab: FinanceTab): TableConfig {
  const configs: Record<FinanceTab, TableConfig> = {
    receitas: {
      title: 'Gestão de Receitas',
      description: 'Controle seus ganhos ativos, passivos e extras por mês de referência.',
      actionLabel: 'Nova Receita',
      actionClassName: 'bg-emerald-500 text-black hover:bg-emerald-400',
      columns: [
        { key: 'descricao', label: 'Descrição' },
        { key: 'categoria', label: 'Categoria' },
        { key: 'data', label: 'Data de recebimento' },
        { key: 'valor', label: 'Valor', align: 'right' },
      ],
    },
    fixas: {
      title: 'Despesas Fixas',
      description: 'Custos recorrentes que mantêm sua estrutura funcionando.',
      actionLabel: 'Nova Despesa Fixa',
      actionClassName: 'bg-rose-500 text-white hover:bg-rose-400',
      columns: [
        { key: 'descricao', label: 'Descrição' },
        { key: 'categoria', label: 'Categoria' },
        { key: 'vencimento', label: 'Vencimento' },
        { key: 'valor', label: 'Valor', align: 'right' },
        { key: 'status', label: 'Status', align: 'center' },
      ],
    },
    variaveis: {
      title: 'Despesas Variáveis',
      description: 'Custos flutuantes, compras pontuais e estilo de vida.',
      actionLabel: 'Nova Despesa Variável',
      actionClassName: 'bg-amber-500 text-black hover:bg-amber-400',
      columns: [
        { key: 'descricao', label: 'Descrição' },
        { key: 'categoria', label: 'Categoria' },
        { key: 'data', label: 'Data da compra' },
        { key: 'vencimento', label: 'Vencimento' },
        { key: 'valor', label: 'Valor', align: 'right' },
        { key: 'status', label: 'Status', align: 'center' },
      ],
    },
    dividas: {
      title: 'Dívidas e Parcelamentos',
      description: 'Acompanhe compras parceladas e compromissos financeiros por referência.',
      actionLabel: 'Adicionar Dívida',
      actionClassName: 'bg-violet-500 text-white hover:bg-violet-400',
      columns: [
        { key: 'descricao', label: 'Descrição' },
        { key: 'cartao', label: 'Cartão / Credor' },
        { key: 'categoria', label: 'Categoria' },
        { key: 'parcela', label: 'Parcela', align: 'center' },
        { key: 'valor', label: 'Valor', align: 'right' },
        { key: 'status', label: 'Status', align: 'center' },
      ],
    },
    investimentos: {
      title: 'Carteira de Investimentos',
      description: 'Seu patrimônio alocado em ativos e aplicações por mês de referência.',
      actionLabel: 'Novo Investimento',
      actionClassName: 'bg-sky-500 text-white hover:bg-sky-400',
      columns: [
        { key: 'descricao', label: 'Descrição' },
        { key: 'corretora', label: 'Instituição / Corretora' },
        { key: 'tipo', label: 'Tipo de ativo' },
        { key: 'valor', label: 'Valor acumulado', align: 'right' },
      ],
    },
    metas: {
      title: 'Metas Financeiras',
      description: 'Acompanhe a evolução das metas por mês de referência.',
      actionLabel: 'Nova Meta',
      actionClassName: 'bg-pink-500 text-white hover:bg-pink-400',
      columns: [
        { key: 'nome', label: 'Meta' },
        { key: 'valorAtual', label: 'Valor Atual', align: 'right' },
        { key: 'metaFinal', label: 'Meta Final', align: 'right' },
        { key: 'progresso', label: 'Progresso', align: 'center' },
      ],
    },
    bens: {
      title: 'Bens',
      description: 'Cadastre seus bens para compor o patrimônio líquido do dashboard.',
      actionLabel: 'Novo Bem',
      actionClassName: 'bg-teal-500 text-white hover:bg-teal-400',
      columns: [
        { key: 'descricao', label: 'Descrição do bem' },
        { key: 'valor', label: 'Valor', align: 'right' },
      ],
    },
  }

  return configs[tab]
}

function KpiCard({ label, value, helper, icon, valueClassName }: KpiCardProps) {
  return (
    <Card className="border-border/80 bg-card/90">
      <CardContent className="flex h-full flex-col justify-between p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
          <div className="rounded-lg bg-muted p-2 text-muted-foreground">{icon}</div>
        </div>
        <div className="mt-4">
          <h3 className={cn('text-2xl font-bold', valueClassName)}>{value}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{helper}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
      {message}
    </div>
  )
}

interface FinanceTableProps {
  tab: FinanceTab
  data: FinanceItem[]
  columns: TableColumn[]
  onEdit: (tab: FinanceTab, itemId: number) => void
  onDelete: (tab: FinanceTab, itemId: number) => void
}

function FinanceTable({ tab, data, columns, onEdit, onDelete }: FinanceTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column.key} className={getAlignmentClass(column.align)}>
              {column.label}
            </TableHead>
          ))}
          <TableHead className="text-center">Ações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.length === 0 ? (
          <TableRow>
            <TableCell colSpan={columns.length + 1} className="py-10 text-center text-sm text-muted-foreground">
              Nenhum lançamento encontrado para esta referência.
            </TableCell>
          </TableRow>
        ) : (
          data.map((item) => (
            <TableRow key={item.id}>
              {columns.map((column) => (
                <TableCell key={column.key} className={cn('text-sm', getAlignmentClass(column.align))}>
                  {renderCell(tab, item, column.key)}
                </TableCell>
              ))}
              <TableCell className="text-center">
                <div className="flex items-center justify-center gap-2">
                  <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => onEdit(tab, item.id)}>
                    <Edit className="h-4 w-4 text-sky-400" />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Excluir" onClick={() => onDelete(tab, item.id)}>
                    <Trash2 className="h-4 w-4 text-rose-400" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}

function renderCell(tab: FinanceTab, item: FinanceItem, key: string): ReactNode {
  if (tab === 'receitas') {
    const revenue = item as RevenueEntry
    if (key === 'descricao') return <span className="font-medium text-card-foreground">{revenue.descricao}</span>
    if (key === 'categoria') return revenue.categoria
    if (key === 'data') return revenue.data
    if (key === 'valor') return <span className="font-bold text-emerald-400">{formatCurrency(revenue.valor)}</span>
  }

  if (tab === 'fixas') {
    const fixedItem = item as FixedExpenseEntry
    if (key === 'descricao') return <span className="font-medium text-card-foreground">{fixedItem.descricao}</span>
    if (key === 'categoria') return fixedItem.categoria
    if (key === 'vencimento') return fixedItem.vencimento
    if (key === 'valor') return <span className="font-bold text-rose-400">{formatCurrency(fixedItem.valor)}</span>
    if (key === 'status') return <Badge variant={fixedItem.status === 'Pago' ? 'success' : 'warning'}>{fixedItem.status}</Badge>
  }

  if (tab === 'variaveis') {
    const variable = item as VariableExpenseEntry
    if (key === 'descricao') return <span className="font-medium text-card-foreground">{variable.descricao}</span>
    if (key === 'categoria') return variable.categoria
    if (key === 'data') return variable.data
    if (key === 'vencimento') return variable.vencimento
    if (key === 'valor') return <span className="font-bold text-amber-400">{formatCurrency(variable.valor)}</span>
    if (key === 'status') return <Badge variant={variable.status === 'Pago' ? 'success' : 'warning'}>{variable.status}</Badge>
  }

  if (tab === 'dividas') {
    const debt = item as DebtEntry
    if (key === 'descricao') return <span className="font-medium text-card-foreground">{debt.descricao}</span>
    if (key === 'cartao') return debt.cartao
    if (key === 'categoria') return debt.categoria
    if (key === 'parcela') return <span className="font-semibold text-muted-foreground">{debt.parcela}</span>
    if (key === 'valor') return <span className="font-bold text-violet-400">{formatCurrency(debt.valor)}</span>
    if (key === 'status') return <Badge variant={debt.status === 'Pago' ? 'success' : 'warning'}>{debt.status}</Badge>
  }

  if (tab === 'investimentos') {
    const investment = item as InvestmentEntry
    if (key === 'descricao') return <span className="font-medium text-card-foreground">{investment.descricao}</span>
    if (key === 'corretora') return investment.corretora
    if (key === 'tipo') return <span className="font-semibold text-sky-400">{investment.tipo}</span>
    if (key === 'valor') return <span className="font-bold text-emerald-400">{formatCurrency(investment.valor)}</span>
  }

  if (tab === 'metas') {
    const meta = item as GoalEntry
    if (key === 'nome') return <span className="font-medium text-card-foreground">{meta.nome}</span>
    if (key === 'valorAtual') return <span className="text-muted-foreground">{formatCurrency(meta.valorAtual)}</span>
    if (key === 'metaFinal') return <span className="font-semibold text-card-foreground">{formatCurrency(meta.metaFinal)}</span>
    if (key === 'progresso') {
      const percentual = meta.metaFinal > 0 ? Math.min((meta.valorAtual / meta.metaFinal) * 100, 100) : 0
      return <span className="font-bold text-success">{percentual.toFixed(0)}%</span>
    }
  }

  if (tab === 'bens') {
    const asset = item as AssetEntry
    if (key === 'descricao') return <span className="font-medium text-card-foreground">{asset.descricao}</span>
    if (key === 'valor') return <span className="font-bold text-teal-400">{formatCurrency(asset.valor)}</span>
  }

  return ''
}

function getFixedExpenseStatusForReference(item: FixedExpenseEntry, reference: MonthReference): FixedExpenseStatus {
  return item.statusByReference[reference] ?? item.status
}

function mergeFixedExpenseStatusByReference(
  item: FixedExpenseEntry,
  reference: MonthReference,
  status: FixedExpenseStatus
): Partial<Record<MonthReference, FixedExpenseStatus>> {
  const nextStatusByReference = { ...item.statusByReference }

  if (status === item.status) {
    delete nextStatusByReference[reference]
  } else {
    nextStatusByReference[reference] = status
  }

  return nextStatusByReference
}

function shouldKeepEntriesAcrossAllMonths(tab: FinanceTab): boolean {
  return tab === 'fixas' || tab === 'investimentos' || tab === 'bens' || tab === 'metas'
}

function isRecurringRevenueEntry(item: RevenueEntry): boolean {
  return normalizeComparableText(item.descricao) === 'salario principal'
}

function normalizeComparableText(value: string): string {
  return value
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

function buildRecurringRevenueDate(date: string, reference: MonthReference): string {
  const [dayText = '1'] = date.split('/')
  const parsedDay = Number(dayText)
  const safeDay = Number.isInteger(parsedDay) && parsedDay >= 1 && parsedDay <= 31 ? parsedDay : 1

  return formatReferenceAsBrazilianDate(reference, safeDay)
}

function getRevenueEntriesForMonth(entries: RevenueEntry[], reference: MonthReference): RevenueEntry[] {
  return entries.flatMap((item) => {
    if (isRecurringRevenueEntry(item)) {
      return [
        {
          ...item,
          data: buildRecurringRevenueDate(item.data, reference),
        },
      ]
    }

    return getMonthReferenceFromDate(item.data) === reference ? [item] : []
  })
}

function filterEntriesForMonth<T>(
  tab: FinanceTab,
  entries: T[],
  reference: MonthReference,
  getReference: (item: T) => MonthReference
): T[] {
  if (shouldKeepEntriesAcrossAllMonths(tab)) {
    return entries
  }

  return entries.filter((item) => getReference(item) === reference)
}

function getMonthScopedFinanceData(state: FinanceState, reference: MonthReference): MonthScopedFinanceData {
  return {
    receitas: getRevenueEntriesForMonth(state.receitas, reference),
    fixas: filterEntriesForMonth('fixas', state.fixas, reference, (item) => getMonthReferenceFromDate(item.vencimento)).map((item) => ({
      ...item,
      status: getFixedExpenseStatusForReference(item, reference),
    })),
    variaveis: filterEntriesForMonth('variaveis', state.variaveis, reference, (item) => getMonthReferenceFromDate(item.vencimento)),
    dividas: filterEntriesForMonth('dividas', state.dividas, reference, (item) => item.referencia),
    investimentos: filterEntriesForMonth('investimentos', state.investimentos, reference, (item) => item.referencia),
    metas: filterEntriesForMonth('metas', state.metas, reference, (item) => item.referencia),
    bens: filterEntriesForMonth('bens', state.bens, reference, (item) => item.referencia),
  }
}

function getAvailableMonthReferences(state: FinanceState, selectedMonthReference: MonthReference): MonthReference[] {
  const references = new Set<MonthReference>([selectedMonthReference])

  state.receitas.forEach((item) => {
    references.add(getMonthReferenceFromDate(item.data))
  })
  state.fixas.forEach((item) => {
    references.add(getMonthReferenceFromDate(item.vencimento))
  })
  state.variaveis.forEach((item) => {
    references.add(getMonthReferenceFromDate(item.vencimento))
  })
  state.dividas.forEach((item) => {
    references.add(item.referencia)
  })
  state.investimentos.forEach((item) => {
    references.add(item.referencia)
  })
  state.metas.forEach((item) => {
    references.add(item.referencia)
  })
  state.bens.forEach((item) => {
    references.add(item.referencia)
  })

  return [...references].sort((a, b) => a.localeCompare(b))
}

function buildMonthSummary(state: FinanceState, reference: MonthReference): MonthSummary {
  const monthData = getMonthScopedFinanceData(state, reference)
  const receitas = monthData.receitas.reduce((acc, item) => acc + item.valor, 0)
  const despesas =
    monthData.fixas.reduce((acc, item) => acc + item.valor, 0) +
    monthData.variaveis.reduce((acc, item) => acc + item.valor, 0)
  const saldo = receitas - despesas
  const totalInvestimentos = monthData.investimentos.reduce((acc, item) => acc + item.valor, 0)
  const totalBens = monthData.bens.reduce((acc, item) => acc + item.valor, 0)
  const totalParcelamentos = monthData.dividas
    .filter((item) => item.status === 'A pagar')
    .reduce((acc, item) => acc + item.valor, 0)

  return {
    referencia: reference,
    label: formatMonthReferenceShort(reference),
    receitas,
    despesas,
    saldo,
    patrimonio: totalInvestimentos + totalBens - totalParcelamentos + saldo,
  }
}

function getAlignmentClass(align: TableColumn['align']): string {
  if (align === 'center') {
    return 'text-center'
  }

  if (align === 'right') {
    return 'text-right'
  }

  return 'text-left'
}

function formatCompactCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(value)
}

function formatTooltipValue(value: unknown): string {
  return typeof value === 'number' ? formatCurrency(value) : String(value ?? '')
}

function formatReferenceAsBrazilianDate(reference: MonthReference, day: number): string {
  const [yearText = '1970', monthText = '01'] = reference.split('-')
  return `${String(day).padStart(2, '0')}/${monthText}/${yearText}`
}
