import { formatCurrency } from '../utils/format.js'
import Icon from './Icon.jsx'

const monthFormatter = new Intl.DateTimeFormat('en-IN', {
  month: 'long',
  year: 'numeric',
})

function monthLabel(month) {
  return monthFormatter.format(new Date(`${month}-01T00:00:00`))
}

function monthSummary(budgets) {
  const cents = budgets.reduce(
    (summary, budget) => ({
      allocated: summary.allocated + Math.round(Number(budget.amount) * 100),
      spent: summary.spent + Math.round(Number(budget.spent_amount) * 100),
      remaining: summary.remaining + Math.round(Number(budget.remaining_amount) * 100),
    }),
    { allocated: 0, spent: 0, remaining: 0 },
  )
  return {
    allocated: cents.allocated / 100,
    spent: cents.spent / 100,
    remaining: cents.remaining / 100,
  }
}

function BudgetsPage({ budgets, error, loading, month, onAdd, onDelete, onEdit, onMonthChange }) {
  const totals = monthSummary(budgets)

  return (
    <section aria-label="Monthly budgets" className="budgets-page page-section">
      <div className="budgets-toolbar">
        <div>
          <p className="eyebrow">MONTHLY PLAN</p>
          <h2>{monthLabel(month)}</h2>
          <p className="panel-subtitle">Budget progress uses your recorded expenses for each category.</p>
        </div>
        <div className="budgets-toolbar__actions">
          <label className="month-picker">
            <span className="sr-only">Select budget month</span>
            <input
              aria-label="Select budget month"
              onChange={(event) => {
                if (event.target.value) onMonthChange(event.target.value)
              }}
              type="month"
              value={month}
            />
          </label>
          <button className="button button--primary" disabled={loading} onClick={onAdd} type="button">
            <Icon name="plus" size={16} /> New budget
          </button>
        </div>
      </div>

      {error && <p className="action-error" role="alert">{error}</p>}

      {loading ? (
        <div className="loading-panel" role="status">Loading budgets…</div>
      ) : budgets.length === 0 ? (
        <div className="empty-panel budgets-empty">
          <div className="empty-panel__icon"><Icon name="target" size={23} /></div>
          <span className="eyebrow">A PLAN THAT FITS</span>
          <h2>No budgets for {monthLabel(month)}</h2>
          <p>Create a category limit to compare your plan with actual expenses.</p>
          <button className="button button--primary" onClick={onAdd} type="button">
            <Icon name="plus" size={16} /> Create a budget
          </button>
        </div>
      ) : (
        <>
          <div aria-label="Budget totals" className="budget-totals">
            <article className="budget-total">
              <span>Allocated</span>
              <strong>{formatCurrency(totals.allocated)}</strong>
            </article>
            <article className="budget-total">
              <span>Recorded spend</span>
              <strong>{formatCurrency(totals.spent)}</strong>
            </article>
            <article className={`budget-total ${totals.remaining < 0 ? 'is-over' : ''}`}>
              <span>{totals.remaining < 0 ? 'Over plan' : 'Available'}</span>
              <strong>{formatCurrency(Math.abs(totals.remaining))}</strong>
            </article>
          </div>
          <div className="budget-list">
            {budgets.map((budget) => {
              const over = Number(budget.remaining_amount) < 0
              const progress = Math.min(Math.max(Number(budget.percent_used), 0), 100)
              return (
                <article className={`budget-card ${over ? 'is-over' : ''}`} key={budget.id}>
                  <div className="budget-card__top">
                    <div className="budget-card__identity">
                      <span className="budget-card__icon"><Icon name="target" size={18} /></span>
                      <div><h3>{budget.category}</h3><span>{monthLabel(budget.month)}</span></div>
                    </div>
                    <div className="budget-card__actions">
                      <button aria-label={`Edit ${budget.category} budget`} className="icon-button" onClick={() => onEdit(budget)} type="button">
                        <Icon name="edit" size={15} />
                      </button>
                      <button aria-label={`Delete ${budget.category} budget`} className="icon-button" onClick={() => onDelete(budget)} type="button">
                        <Icon name="trash" size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="budget-card__amounts">
                    <strong>{formatCurrency(budget.spent_amount)}</strong>
                    <span>of {formatCurrency(budget.amount)}</span>
                  </div>
                  <div
                    aria-label={`${budget.category} budget ${budget.percent_used}% used`}
                    aria-valuemax={100}
                    aria-valuemin={0}
                    aria-valuenow={progress}
                    className="budget-progress"
                    role="progressbar"
                  >
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <div className="budget-card__foot">
                    <span className={over ? 'is-over' : ''}>{budget.percent_used}% used</span>
                    <span className={over ? 'is-over' : ''}>
                      {over
                        ? `Over by ${formatCurrency(Math.abs(budget.remaining_amount))}`
                        : `${formatCurrency(budget.remaining_amount)} available`}
                    </span>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

export default BudgetsPage
