import { useState } from 'react'
import Icon from './Icon.jsx'

function todayString() {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}

function TransactionModal({ transaction, onClose, onSave }) {
  const [type, setType] = useState(transaction?.type ?? 'expense')
  const [amount, setAmount] = useState(transaction?.amount ?? '')
  const [category, setCategory] = useState(transaction?.category ?? '')
  const [date, setDate] = useState(transaction?.date ?? todayString())
  const [description, setDescription] = useState(transaction?.description ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onSave({
        type,
        amount: Number(amount),
        category: category.trim(),
        date,
        description: description.trim() || null,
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
      <section aria-labelledby="transaction-modal-title" aria-modal="true" className="login-modal transaction-modal" role="dialog">
        <button aria-label="Close transaction form" className="icon-button modal-close" onClick={onClose} type="button">
          <Icon name="close" size={19} />
        </button>
        <span className="login-modal__mark"><Icon name="arrows" size={21} /></span>
        <p className="eyebrow">{transaction ? 'UPDATE RECORD' : 'NEW RECORD'}</p>
        <h2 id="transaction-modal-title">{transaction ? 'Edit transaction' : 'Add transaction'}</h2>
        <p className="login-modal__intro">Record an income or expense in your account.</p>

        <form className="login-form transaction-form" onSubmit={submit}>
          <label htmlFor="transaction-type">Transaction type</label>
          <select id="transaction-type" onChange={(event) => setType(event.target.value)} value={type}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>

          <label htmlFor="transaction-amount">Amount (₹)</label>
          <input
            id="transaction-amount"
            min="0.01"
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0.00"
            required
            step="0.01"
            type="number"
            value={amount}
          />

          <label htmlFor="transaction-category">Category</label>
          <input
            id="transaction-category"
            maxLength={50}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="e.g. Housing, Salary"
            required
            value={category}
          />

          <label htmlFor="transaction-date">Date</label>
          <input id="transaction-date" onChange={(event) => setDate(event.target.value)} required type="date" value={date} />

          <label htmlFor="transaction-description">Description <span className="optional-label">Optional</span></label>
          <textarea
            id="transaction-description"
            maxLength={255}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add a note"
            rows={2}
            value={description}
          />

          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button--primary login-submit" disabled={saving} type="submit">
            {saving ? 'Saving…' : transaction ? 'Save changes' : 'Add transaction'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default TransactionModal
