import Icon from './Icon.jsx'

const navigation = [
  { label: 'Dashboard', icon: 'grid' },
  { label: 'Transactions', icon: 'arrows' },
  { label: 'Analytics', icon: 'chart' },
  { label: 'Budgets', icon: 'target' },
]

function Sidebar({ activePage, onNavigate, user }) {
  return (
    <aside className="sidebar">
      <a className="brand" href="#" onClick={(event) => { event.preventDefault(); onNavigate('Dashboard') }}>
        <span aria-hidden="true" className="brand__mark">F</span>
        <span className="brand__wordmark"><span className="brand__name">Finora</span><span className="brand__descriptor">PERSONAL FINANCE</span></span>
      </a>

      <div className="sidebar__label">YOUR FINANCES</div>
      <nav className="nav-list" aria-label="Main navigation">
        {navigation.map(({ label, icon }) => (
          <button
            aria-label={label}
            aria-current={activePage === label ? 'page' : undefined}
            className={`nav-item ${activePage === label ? 'is-active' : ''}`}
            key={label}
            onClick={() => onNavigate(label)}
          >
            <Icon name={icon} size={19} />
            <span>{label}</span>
            {activePage === label && <span className="nav-item__indicator" />}
          </button>
        ))}
      </nav>

      <div className="sidebar__bottom">
        <div className="sidebar-tip">
          <span className="sidebar-tip__icon"><Icon name="lock" size={17} /></span>
          <strong>Private by design</strong>
          <p>Your records stay tied to your personal account.</p>
        </div>
        <div className="sidebar-user">
          <span className="avatar avatar--sidebar">{user?.username?.[0]?.toUpperCase() ?? 'F'}</span>
          <span className="sidebar-user__text"><strong>{user?.username ?? 'Finance space'}</strong><small>{user?.email ?? 'Personal account'}</small></span>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
