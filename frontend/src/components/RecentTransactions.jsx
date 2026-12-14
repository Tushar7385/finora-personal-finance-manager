import { formatCurrency, formatDate } from '../utils/format.js'
import Icon from './Icon.jsx'

function RecentTransactions({
  transactions,
  loading,
  expanded = false,
  onViewAll,
  onAdd,
  onEdit,
  onDelete,
}) {
  const visibleTransactions = expanded ? transactions : transactions.slice(0, 5)

  return (
    <article className="panel transactions-panel">
      <div className="panel-heading">
        <div>
          <div className="panel-title-row"><h2>Recent transactions</h2></div>
          <p className="panel-subtitle">Your recorded income and expenses</p>
        </div>
        <div className="transaction-heading-actions">
          {!expanded && transactions.length > 5 && (
            <button className="text-button" type="button" onClick={onViewAll}>
              View all <Icon name="chevronRight" size={15} />
            </button>
          )}
          <button className="button button--primary button--small" disabled={loading} onClick={onAdd} type="button">
            <Icon name="plus" size={15} /> Add transaction
          </button>
        </div>
      </div>

      {loading ? (
        <div className="transactions-message" role="status">Loading transactions…</div>
      ) : transactions.length === 0 ? (
        <div className="transactions-message">
          <span>No transactions yet.</span>
          <button className="text-button" onClick={onAdd} type="button">Add your first transaction</button>
        </div>
      ) : (
        <div className="transaction-table-wrap">
          <table className="transaction-table">
            <thead>
              <tr><th>TRANSACTION</th><th>CATEGORY</th><th>DATE</th><th>AMOUNT</th><th>TYPE</th><th><span className="sr-only">ACTIONS</span></th></tr>
            </thead>
            <tbody>
              {visibleTransactions.map((transaction) => {
                const isIncome = transaction.type === 'income'
                return (
                  <tr key={transaction.id}>
                    <td>
                      <div className="transaction-name">
                        <span className={`transaction-icon transaction-icon--${isIncome ? 'income' : 'expense'}`}>
                          <Icon name={isIncome ? 'arrowDownRight' : 'arrowUpRight'} size={16} />
                        </span>
                        <span><strong>{transaction.description || transaction.category}</strong><small>{isIncome ? 'Income' : 'Expense'}</small></span>
                      </div>
                    </td>
                    <td><span className="table-category">{transaction.category}</span></td>
                    <td className="table-date">{formatDate(transaction.date)}</td>
                    <td className={`table-amount table-amount--${isIncome ? 'income' : 'expense'}`}>
                      {isIncome ? '+' : '−'}{formatCurrency(transaction.amount)}
                    </td>
                    <td><span className={`type-badge type-badge--${isIncome ? 'income' : 'expense'}`}>{isIncome ? 'Income' : 'Expense'}</span></td>
                    <td>
                      <div className="transaction-actions">
                        <button aria-label={`Edit ${transaction.description || transaction.category}`} className="icon-button" onClick={() => onEdit(transaction)} type="button">
                          <Icon name="edit" size={15} />
                        </button>
                        <button aria-label={`Delete ${transaction.description || transaction.category}`} className="icon-button transaction-delete" onClick={() => onDelete(transaction)} type="button">
                          <Icon name="trash" size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </article>
  )
}

export default RecentTransactions
