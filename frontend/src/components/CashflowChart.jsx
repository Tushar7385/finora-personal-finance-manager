import { useId } from 'react'
import Icon from './Icon.jsx'

const chartWidth = 680
const chartHeight = 220
const left = 74
const right = 12
const top = 14
const bottom = 32
const axisCurrency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const gridRatios = [1, 2 / 3, 1 / 3, 0]

function linePath(values, maxValue) {
  const scale = maxValue || 1
  const xStep = (chartWidth - left - right) / Math.max(values.length - 1, 1)
  return values.map((value, index) => {
    const x = left + xStep * index
    const y = top + (chartHeight - top - bottom) * (1 - Number(value) / scale)
    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`
  }).join(' ')
}

function areaPath(values, maxValue) {
  const line = linePath(values, maxValue)
  const xEnd = chartWidth - right
  const yBase = chartHeight - bottom
  return `${line} L ${xEnd} ${yBase} L ${left} ${yBase} Z`
}

function CashflowChart({ range, onRangeChange, analytics }) {
  const gradientId = useId()
  const months = analytics?.months ?? []
  const income = months.map((item) => Number(item.income))
  const expenses = months.map((item) => Number(item.expenses))
  const maxValue = Math.max(...income, ...expenses, 0) * 1.15
  const incomePath = income.length ? linePath(income, maxValue) : ''
  const expensePath = expenses.length ? linePath(expenses, maxValue) : ''
  const hasActivity = income.some(Boolean) || expenses.some(Boolean)

  return (
    <article className="panel cashflow-panel">
      <div className="panel-heading">
        <div>
          <div className="panel-title-row"><h2>Income vs. expenses</h2></div>
          <p className="panel-subtitle">Monthly totals from your transactions</p>
        </div>
        <label className="select-wrap">
          <Icon name="calendar" size={15} />
          <select aria-label="Chart range" value={`${range} months`} onChange={(event) => onRangeChange(Number.parseInt(event.target.value, 10))}>
            <option value="6 months">6 months</option>
            <option value="12 months">12 months</option>
          </select>
          <Icon name="chevronDown" size={14} />
        </label>
      </div>

      <div className="chart-legend">
        <span><i className="legend-dot legend-dot--income" />Income</span>
        <span><i className="legend-dot legend-dot--expense" />Expenses</span>
      </div>

      <div className="chart-scroll">
        <svg className="cashflow-chart" viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label="Income and expenses by month">
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#92e5c4" stopOpacity=".17" />
              <stop offset="100%" stopColor="#92e5c4" stopOpacity="0" />
            </linearGradient>
          </defs>
          {gridRatios.map((ratio, index) => {
            const y = top + ((chartHeight - top - bottom) / 3) * index
            return (
              <g key={ratio}>
                <line className="chart-gridline" x1={left} x2={chartWidth - right} y1={y} y2={y} />
                {hasActivity && (
                  <text className="chart-value-label" x={left - 10} y={y + 3} textAnchor="end">
                    {axisCurrency.format(maxValue * ratio)}
                  </text>
                )}
              </g>
            )
          })}
          {income.length > 0 && <path d={areaPath(income, maxValue)} fill={`url(#${gradientId})`} />}
          {income.length > 0 && <path d={incomePath} className="chart-line chart-line--income" />}
          {expenses.length > 0 && <path d={expensePath} className="chart-line chart-line--expense" />}
          {income.map((value, index) => {
            const x = left + ((chartWidth - left - right) / Math.max(income.length - 1, 1)) * index
            const y = top + (chartHeight - top - bottom) * (1 - value / (maxValue || 1))
            return <circle className="chart-point chart-point--income" key={`${months[index].month}-income`} cx={x} cy={y} r="3.5" />
          })}
          {expenses.map((value, index) => {
            const x = left + ((chartWidth - left - right) / Math.max(expenses.length - 1, 1)) * index
            const y = top + (chartHeight - top - bottom) * (1 - value / (maxValue || 1))
            return <circle className="chart-point chart-point--expense" key={`${months[index].month}-expense`} cx={x} cy={y} r="3.5" />
          })}
          {months.map(({ month }, index) => {
            const x = left + ((chartWidth - left - right) / Math.max(months.length - 1, 1)) * index
            return <text className="chart-label" key={`${month}-${index}`} x={x} y={chartHeight - 8} textAnchor="middle">{month}</text>
          })}
        </svg>
      </div>
      {!hasActivity && <p className="chart-empty">Add transactions to see your monthly cashflow.</p>}
      <p className="chart-footnote">Based on your recorded transactions.</p>
    </article>
  )
}

export default CashflowChart
