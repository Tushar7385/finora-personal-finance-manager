import { useState } from 'react'
import Icon from './Icon.jsx'

function BudgetModal({ budget, categories, month, onClose, onSave }) {
  const [category, setCategory] = useState(budget?.category ?? '')
  const [amount, setAmount] = useState(budget?.amount ?? '')
  const [selectedMonth, setSelectedMonth] = useState(budget?.month ?? month)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onSave({
        category: category.trim(),
        amount: Number(amount),
        month: selectedMonth,
      })
      onClose()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-labelledby="budget-modal-title" aria-modal="true" className="login-modal budget-modal" role="dialog">
        <button aria-label="Close budget form" className="icon-button modal-close" onClick={onClose} type="button">
          <Icon name="close" size={19} />
        </button>
        <span className="login-modal__mark"><Icon name="target" size={21} /></span>
        <p className="eyebrow">{budget ? 'UPDATE PLAN' : 'MONTHLY PLAN'}</p>
        <h2 id="budget-modal-title">{budget ? 'Edit budget' : 'Create a category budget'}</h2>
        <p className="login-modal__intro">Set a monthly limit and track it against your recorded expenses.</p>

        <form className="login-form" onSubmit={submit}>
          <label htmlFor="budget-category">Category</label>
          <input
            autoComplete="off"
            id="budget-category"
            list="budget-categories"
            maxLength={50}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="e.g. Housing, Food"
            required
            value={category}
          />
          <datalist id="budget-categories">
            {categories.map((item) => <option key={item} value={item} />)}
          </datalist>

          <label htmlFor="budget-amount">Monthly limit (₹)</label>
          <input
            id="budget-amount"
            min="0.01"
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0.00"
            required
            step="0.01"
            type="number"
            value={amount}
          />

          <label htmlFor="budget-month">Month</label>
          <input
            id="budget-month"
            onChange={(event) => setSelectedMonth(event.target.value)}
            required
            type="month"
            value={selectedMonth}
          />

          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button--primary login-submit" disabled={saving} type="submit">
            {saving ? 'Saving…' : budget ? 'Save changes' : 'Create budget'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default BudgetModal
