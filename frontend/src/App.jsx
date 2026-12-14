import { useEffect, useRef, useState } from 'react'
import AuthRequired from './components/AuthRequired.jsx'
import BudgetModal from './components/BudgetModal.jsx'
import BudgetsPage from './components/BudgetsPage.jsx'
import CashflowChart from './components/CashflowChart.jsx'
import CategoryBreakdown from './components/CategoryBreakdown.jsx'
import Icon from './components/Icon.jsx'
import LoginModal from './components/LoginModal.jsx'
import RecentTransactions from './components/RecentTransactions.jsx'
import Sidebar from './components/Sidebar.jsx'
import StatCard from './components/StatCard.jsx'
import TransactionModal from './components/TransactionModal.jsx'
import {
  createTransaction,
  createBudget,
  deleteBudget,
  deleteTransaction,
  getBudgets,
  getCurrentUser,
  getDashboardSummary,
  getServiceStatus,
  getTransactionAnalytics,
  getTransactions,
  signOut,
  updateTransaction,
  updateBudget,
} from './services/api.js'
import { formatCurrency } from './utils/format.js'
import './App.css'

const pageDetails = {
  Dashboard: ['Your money, in perspective.', 'Here’s your financial snapshot.'],
  Transactions: ['Every move, accounted for.', 'Your transaction activity.'],
  Analytics: ['Understand your habits.', 'A closer look at your spending.'],
  Budgets: ['Plan with intention.', 'Keep your monthly goals in view.'],
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [range, setRange] = useState(6)
  const [showLogin, setShowLogin] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [showTransactionForm, setShowTransactionForm] = useState(false)
  const [showBudgetForm, setShowBudgetForm] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState(null)
  const [editingBudget, setEditingBudget] = useState(null)
  const [budgetMonth, setBudgetMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [authFailure, setAuthFailure] = useState('')
  const [authRetryKey, setAuthRetryKey] = useState(0)
  const [apiOnline, setApiOnline] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [summary, setSummary] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [budgets, setBudgets] = useState([])
  const [loadedKey, setLoadedKey] = useState(null)
  const [loadFailure, setLoadFailure] = useState(null)
  const [actionError, setActionError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const accountMenuRef = useRef(null)
  const accountButtonRef = useRef(null)
  const dataKey = user ? `${user.id}:${range}:${budgetMonth}:${refreshKey}` : null
  const loading = Boolean(authReady && user && loadedKey !== dataKey)
  const loadError = loadFailure?.key === dataKey ? loadFailure.message : ''

  useEffect(() => {
    let active = true
    Promise.all([getCurrentUser(), getServiceStatus()])
      .then(([currentUser, serviceOnline]) => {
        if (!active) return
        setUser(currentUser)
        setApiOnline(serviceOnline)
      })
      .catch((error) => {
        if (active) setAuthFailure(error.message)
      })
      .finally(() => {
        if (active) setAuthReady(true)
      })

    return () => {
      active = false
    }
  }, [authRetryKey])

  useEffect(() => {
    if (!accountMenuOpen) return undefined

    function closeOnOutsideClick(event) {
      if (!accountMenuRef.current?.contains(event.target)) {
        setAccountMenuOpen(false)
      }
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false)
        accountButtonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [accountMenuOpen])

  useEffect(() => {
    if (!authReady || !user) return undefined

    let active = true
    const requestKey = dataKey
    Promise.all([
      getTransactions(),
      getDashboardSummary(),
      getTransactionAnalytics(range),
      getBudgets(budgetMonth),
    ])
      .then(([transactionData, summaryData, analyticsData, budgetData]) => {
        if (!active) return
        setTransactions(transactionData)
        setSummary(summaryData)
        setAnalytics(analyticsData)
        setBudgets(budgetData)
      })
      .catch((error) => {
        if (active) setLoadFailure({ key: requestKey, message: error.message })
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey)
      })

    return () => {
      active = false
    }
  }, [authReady, user, range, budgetMonth, refreshKey, dataKey])

  const [eyebrow, subtitle] = pageDetails[activePage]

  async function saveTransaction(transactionData) {
    if (editingTransaction) {
      await updateTransaction(editingTransaction.id, transactionData)
    } else {
      await createTransaction(transactionData)
    }
    setActionError('')
    setRefreshKey((current) => current + 1)
  }

  async function saveBudget(budgetData) {
    if (editingBudget) {
      await updateBudget(editingBudget.id, budgetData)
    } else {
      await createBudget(budgetData)
    }
    setActionError('')
    setRefreshKey((current) => current + 1)
  }

  async function removeTransaction(transaction) {
    const label = transaction.description || transaction.category
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return
    try {
      await deleteTransaction(transaction.id)
      setActionError('')
      setRefreshKey((current) => current + 1)
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function removeBudget(budget) {
    if (!window.confirm(`Delete the ${budget.category} budget for ${budget.month}? This cannot be undone.`)) return
    try {
      await deleteBudget(budget.id)
      setActionError('')
      setRefreshKey((current) => current + 1)
    } catch (error) {
      setActionError(error.message)
    }
  }

  function openTransactionForm(transaction = null) {
    setEditingTransaction(transaction)
    setShowTransactionForm(true)
  }

  function openBudgetForm(budget = null) {
    setEditingBudget(budget)
    setShowBudgetForm(true)
  }

  function handleSignOut() {
    signOut()
    setAccountMenuOpen(false)
    setUser(null)
    setTransactions([])
    setBudgets([])
    setSummary(null)
    setAnalytics(null)
    setLoadedKey(null)
    setLoadFailure(null)
    setAuthFailure('')
    setActionError('')
    setActivePage('Dashboard')
    setShowLogin(true)
  }

  function renderFinanceContent() {
    if (!user) {
      return <AuthRequired onSignIn={() => setShowLogin(true)} />
    }

    if (loading && !summary) {
      return <div className="loading-panel" role="status">Loading your financial data…</div>
    }

    if (loadError) {
      return (
        <div className="error-panel" role="alert">
          <div><strong>Couldn’t load your financial data</strong><p>{loadError}</p></div>
          <button className="button button--outline button--small" onClick={() => setRefreshKey((current) => current + 1)} type="button">Try again</button>
        </div>
      )
    }

    if (activePage === 'Budgets') {
      return (
        <BudgetsPage
          budgets={budgets}
          error={actionError}
          loading={loading}
          month={budgetMonth}
          onAdd={() => openBudgetForm()}
          onDelete={removeBudget}
          onEdit={openBudgetForm}
          onMonthChange={setBudgetMonth}
        />
      )
    }

    if (activePage === 'Transactions') {
      return (
        <>
          {actionError && <p className="action-error" role="alert">{actionError}</p>}
          <section className="page-section">
            <RecentTransactions
              expanded
              loading={loading}
              onAdd={() => openTransactionForm()}
              onDelete={removeTransaction}
              onEdit={openTransactionForm}
              transactions={transactions}
            />
          </section>
        </>
      )
    }

    if (activePage === 'Analytics') {
      return (
        <>
          <section className="chart-grid page-section">
            <CashflowChart analytics={analytics} onRangeChange={setRange} range={range} />
            <CategoryBreakdown analytics={analytics} />
          </section>
        </>
      )
    }

    const metrics = [
      { label: 'Total balance', amount: formatCurrency(summary?.total_balance), note: 'Net recorded activity', tone: 'mint', icon: 'wallet' },
      { label: 'Monthly income', amount: formatCurrency(summary?.monthly_income), note: 'This calendar month', tone: 'blue', icon: 'arrowDownRight' },
      { label: 'Monthly expenses', amount: formatCurrency(summary?.monthly_expenses), note: 'This calendar month', tone: 'amber', icon: 'arrowUpRight' },
      { label: 'Savings', amount: formatCurrency(summary?.savings), note: 'Income less expenses this month', tone: 'purple', icon: 'trendUp' },
    ]

    return (
      <>
        {actionError && <p className="action-error" role="alert">{actionError}</p>}
        <section aria-label="Financial overview" className="stat-grid">
          {metrics.map((metric) => <StatCard key={metric.label} metric={metric} />)}
        </section>

        <section className="chart-grid">
          <CashflowChart analytics={analytics} onRangeChange={setRange} range={range} />
          <CategoryBreakdown analytics={analytics} />
        </section>

        <section className="page-section">
          <RecentTransactions
            loading={loading}
            onAdd={() => openTransactionForm()}
            onDelete={removeTransaction}
            onEdit={openTransactionForm}
            onViewAll={() => setActivePage('Transactions')}
            transactions={transactions}
          />
        </section>
      </>
    )
  }

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={setActivePage} user={user} />
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Finora</span>
            <Icon name="chevronRight" size={14} />
            <strong>{activePage}</strong>
          </div>
          <div className="topbar__actions">
            <div className={`service-status ${apiOnline ? 'is-online' : ''}`}>
              <span className="status-dot" />
              <span>{apiOnline === null ? 'Connecting' : apiOnline ? 'API connected' : 'API offline'}</span>
            </div>
            {user ? (
              <div className="account-menu" ref={accountMenuRef}>
                <button
                  aria-controls="account-menu"
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  className="account-chip"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  ref={accountButtonRef}
                  type="button"
                >
                  <span className="avatar">{user.username?.[0]?.toUpperCase() ?? 'U'}</span>
                  <span className="account-chip__name">{user.username}</span>
                  <Icon name="chevronDown" size={15} />
                </button>
                {accountMenuOpen && (
                  <div aria-label="Account options" className="account-menu__dropdown" id="account-menu" role="menu">
                    <div className="account-menu__identity">
                      <strong>{user.username}</strong>
                      <span>{user.email}</span>
                    </div>
                    <button className="account-menu__sign-out" onClick={handleSignOut} role="menuitem" type="button">
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button className="button button--outline button--small" onClick={() => setShowLogin(true)} type="button">
                <Icon name="user" size={16} />
                Sign in
              </button>
            )}
          </div>
        </header>

        <div className="content-wrap">
          <section className="page-heading">
            <div>
              <p className="eyebrow">{eyebrow}</p>
              <h1>{activePage === 'Dashboard' ? 'Good to see you' : activePage}</h1>
              <p className="page-heading__subtitle">{subtitle}</p>
            </div>
            {activePage === 'Dashboard' && (
              <button
                className="button button--primary"
                disabled={Boolean(user && loading)}
                onClick={() => user ? openTransactionForm() : setShowLogin(true)}
                type="button"
              >
                <Icon name={user ? 'plus' : 'user'} size={17} />
                {user ? 'Add transaction' : 'Sign in'}
              </button>
            )}
          </section>

          {!authReady ? (
            <div className="loading-panel" role="status">Checking your account…</div>
          ) : authFailure ? (
            <div className="error-panel" role="alert">
              <div><strong>Couldn’t check your account</strong><p>{authFailure}</p></div>
              <button
                className="button button--outline button--small"
                onClick={() => {
                  setAuthFailure('')
                  setAuthReady(false)
                  setAuthRetryKey((current) => current + 1)
                }}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : renderFinanceContent()}

          <footer className="page-footer">
            <span>Finora · Personal finance</span>
            <span><span className="footer-dot" /> Your records, in focus</span>
          </footer>
        </div>
      </main>
      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onSignedIn={(currentUser) => {
            setUser(currentUser)
            setAuthFailure('')
            setShowLogin(false)
          }}
        />
      )}
      {showTransactionForm && (
        <TransactionModal
          onClose={() => setShowTransactionForm(false)}
          onSave={saveTransaction}
          transaction={editingTransaction}
        />
      )}
      {showBudgetForm && (
        <BudgetModal
          budget={editingBudget}
          categories={[...new Set(transactions.map((transaction) => transaction.category))].sort((a, b) => a.localeCompare(b))}
          month={budgetMonth}
          onClose={() => {
            setShowBudgetForm(false)
            setEditingBudget(null)
          }}
          onSave={saveBudget}
        />
      )}
    </div>
  )
}

export default App
