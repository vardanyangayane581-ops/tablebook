// «Ընդհանուր» բաժինը՝ թվեր և արագ գործողություններ
export default function Overview({ admin, counts, onAddRestaurant }) {
  const c = counts || {}
  const show = (n) => (n === undefined ? '–' : n)
  return (
    <section className="admin-tab" id="tab-overview">
      <h1>Բարի գալուստ, <span id="admin-first">{admin.name.split(' ')[0]}</span> 👋</h1>
      <p className="muted">Այստեղից կարող եք ավելացնել ռեստորաններ, փոխել մենյուները, հաստատել պատվերները և խմբագրել կայքի տեքստերը։</p>
      <div className="stat-grid">
        <div className="stat"><span>Ռեստորաններ</span><strong id="st-restaurants">{show(c.restaurants)}</strong></div>
        <div className="stat"><span>Ուտեստներ</span><strong id="st-items">{show(c.items)}</strong></div>
        <div className="stat"><span>Հաճախորդներ</span><strong id="st-users">{show(c.users)}</strong></div>
        <div className="stat warm"><span>Սպասող ամրագրումներ</span><strong id="st-pending">{show(c.pending)}</strong></div>
      </div>
      <div className="quick-actions">
        <button className="btn-pill primary" type="button" id="quick-add-restaurant" onClick={onAddRestaurant}>+ Ավելացնել ռեստորան</button>
        <a className="btn-pill ghost" href="/restaurants" target="_blank" rel="noopener">Դիտել կայքը ↗</a>
      </div>
    </section>
  )
}
