import Icon from './Icon.jsx'

function AuthRequired({ onSignIn }) {
  return (
    <section className="empty-panel page-section">
      <div className="empty-panel__icon"><Icon name="lock" size={21} /></div>
      <span className="eyebrow">YOUR PRIVATE FINANCIAL SPACE</span>
      <h2>Sign in to view your finances</h2>
      <p>Your transactions and dashboard are private to your account. Sign in or create an account to continue.</p>
      <button className="button button--primary auth-required__button" onClick={onSignIn} type="button">
        <Icon name="user" size={16} /> Sign in
      </button>
    </section>
  )
}

export default AuthRequired
