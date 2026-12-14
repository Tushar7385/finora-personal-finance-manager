import { useState } from 'react'
import { getCurrentUser, login, register } from '../services/api.js'
import Icon from './Icon.jsx'

function LoginModal({ onClose, onSignedIn }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      if (mode === 'register') await register(username, email, password)
      await login(email, password)
      const user = await getCurrentUser()
      if (!user) throw new Error('Sign-in succeeded, but the account could not be loaded.')
      onSignedIn(user)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-labelledby="login-title" aria-modal="true" className="login-modal" role="dialog">
        <button aria-label="Close sign-in dialog" className="icon-button modal-close" onClick={onClose} type="button">
          <Icon name="close" size={19} />
        </button>
        <span className="login-modal__mark"><Icon name="wallet" size={22} /></span>
        <p className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</p>
        <h2 id="login-title">{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
        <p className="login-modal__intro">{mode === 'login' ? 'Use your Finora account credentials.' : 'Create an account to start organizing your finances with Finora.'}</p>

        <form className="login-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label htmlFor="register-username">Username</label>
              <input autoComplete="username" id="register-username" minLength={3} maxLength={50} onChange={(event) => setUsername(event.target.value)} placeholder="Choose a username" required value={username} />
            </>
          )}
          <label htmlFor="login-email">Email address</label>
          <input autoComplete="email" id="login-email" onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required type="email" value={email} />
          <label htmlFor="login-password">Password</label>
          <input autoComplete={mode === 'login' ? 'current-password' : 'new-password'} id="login-password" minLength={mode === 'register' ? 8 : undefined} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'} required type="password" value={password} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button--primary login-submit" disabled={isSubmitting} type="submit">
            {isSubmitting ? (mode === 'login' ? 'Signing in…' : 'Creating account…') : (mode === 'login' ? 'Sign in' : 'Create account')}
          </button>
        </form>

        <p className="login-modal__switch">
          {mode === 'login' ? 'New here?' : 'Already have an account?'}
          <button type="button" onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login') }}>
            {mode === 'login' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
        <p className="login-modal__security"><Icon name="lock" size={14} /> Credentials are sent to your local backend over the same-origin API.</p>
      </section>
    </div>
  )
}

export default LoginModal
