import Icon from './Icon.jsx'

function StatCard({ metric }) {
  const { label, amount, tone, icon, note } = metric

  return (
    <article className="stat-card">
      <div className="stat-card__top">
        <span className={`stat-icon stat-icon--${tone}`}><Icon name={icon} size={19} /></span>
        <span className="stat-card__label">{label}</span>
      </div>
      <div className="stat-card__amount">{amount}</div>
      <div className="stat-card__bottom">
        <span className="stat-card__note">{note}</span>
      </div>
    </article>
  )
}

export default StatCard
