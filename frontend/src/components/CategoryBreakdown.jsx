import { formatCurrency } from '../utils/format.js'

const colors = ['#8fc9bc', '#d5ad78', '#94abc6', '#c7897e', '#79a99e', '#a28eb8', '#aaa99a']

function CategoryBreakdown({ analytics }) {
  const categories = analytics?.categories ?? []
  const { segments } = categories.reduce(
    (result, item, index) => {
      const end = result.position + Number(item.percent)
      return {
        segments: [...result.segments, `${colors[index % colors.length]} ${result.position}% ${end}%`],
        position: end,
      }
    },
    { segments: [], position: 0 },
  )
  const total = categories.reduce((sum, item) => sum + Number(item.amount), 0)

  return (
    <article className="panel category-panel">
      <div className="panel-heading">
        <div>
          <div className="panel-title-row"><h2>Spending by category</h2></div>
          <p className="panel-subtitle">Expenses this calendar month</p>
        </div>
        <span aria-hidden="true" className="category-options">···</span>
      </div>

      <div className="category-visual">
        <div className="donut-chart" style={{ '--donut-segments': segments || '#344039 0% 100%' }}>
          <div className="donut-chart__center">
            <span>THIS MONTH</span>
            <strong>{formatCurrency(total)}</strong>
            <small>recorded expenses</small>
          </div>
        </div>
      </div>

      {categories.length > 0 ? (
        <ul className="category-list">
          {categories.map((item, index) => (
            <li key={item.category}>
              <span className="category-name"><i style={{ backgroundColor: colors[index % colors.length] }} />{item.category}</span>
              <span className="category-amount">{formatCurrency(item.amount)}</span>
              <span className="category-percent">{Number(item.percent).toLocaleString()}%</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="chart-empty category-empty">No expenses recorded this month.</p>
      )}
      <p className="chart-footnote">Based on your recorded transactions.</p>
    </article>
  )
}

export default CategoryBreakdown
