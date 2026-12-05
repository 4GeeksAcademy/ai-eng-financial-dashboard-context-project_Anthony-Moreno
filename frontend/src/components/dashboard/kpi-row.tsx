import { KPICard } from './kpi-card'
import { type KPIMetrics } from '@/lib/financial-types'
import { formatCurrency, formatPercent } from '@/lib/financial-utils'
import { TrendingUp, TrendingDown, DollarSign, BarChart2 } from 'lucide-react'
import {
  KPI_INCOME_LABEL,
  KPI_INCOME_HELPER,
  KPI_OUTCOME_LABEL,
  KPI_OUTCOME_HELPER,
  KPI_PROFIT_LABEL,
  KPI_PROFIT_HELPER,
  KPI_MARGIN_LABEL,
  KPI_MARGIN_HELPER,
  EMPTY_VALUE_PLACEHOLDER,
} from '@/lib/constants'

interface KPIRowProps {
  metrics: KPIMetrics | null
  loading?: boolean
}

export function KPIRow({ metrics, loading }: KPIRowProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <KPICard
        label={KPI_INCOME_LABEL}
        value={metrics ? formatCurrency(metrics.totalIncome) : EMPTY_VALUE_PLACEHOLDER}
        helperText={KPI_INCOME_HELPER}
        icon={TrendingUp}
        variant="income"
        loading={loading}
      />
      <KPICard
        label={KPI_OUTCOME_LABEL}
        value={metrics ? formatCurrency(metrics.totalOutcome) : EMPTY_VALUE_PLACEHOLDER}
        helperText={KPI_OUTCOME_HELPER}
        icon={TrendingDown}
        variant="outcome"
        loading={loading}
      />
      <KPICard
        label={KPI_PROFIT_LABEL}
        value={metrics ? formatCurrency(metrics.profit) : EMPTY_VALUE_PLACEHOLDER}
        helperText={KPI_PROFIT_HELPER}
        icon={DollarSign}
        variant="profit"
        loading={loading}
      />
      <KPICard
        label={KPI_MARGIN_LABEL}
        value={metrics ? formatPercent(metrics.profitPercent) : EMPTY_VALUE_PLACEHOLDER}
        helperText={KPI_MARGIN_HELPER}
        icon={BarChart2}
        variant="profitPercent"
        loading={loading}
      />
    </div>
  )
}
