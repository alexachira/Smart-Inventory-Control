import { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'smart-inventory-control-v1';
const seedProducts = [
  { id: crypto.randomUUID(), sku: 'HABA-TEE-01', name: 'Classic Haba T-Shirt', category: 'Apparel', stock: 42, reorder: 30, cost: 550, price: 1200, weeklySales: [8, 11, 13, 10, 14, 16] },
  { id: crypto.randomUUID(), sku: 'HABA-BAG-07', name: 'Canvas Travel Bag', category: 'Accessories', stock: 18, reorder: 20, cost: 900, price: 2400, weeklySales: [4, 6, 7, 9, 10, 12] },
  { id: crypto.randomUUID(), sku: 'HABA-MUG-12', name: 'Developer Coffee Mug', category: 'Home', stock: 80, reorder: 25, cost: 250, price: 750, weeklySales: [12, 14, 12, 17, 18, 19] },
  { id: crypto.randomUUID(), sku: 'HABA-KIT-21', name: 'Starter Merch Kit', category: 'Bundle', stock: 9, reorder: 15, cost: 1600, price: 3900, weeklySales: [2, 4, 5, 6, 8, 9] }
];

function currency(value) { return `KES ${Math.round(value).toLocaleString()}`; }
function weeklyAverage(product) { return product.weeklySales.reduce((a, b) => a + b, 0) / product.weeklySales.length; }
function forecast(product) {
  const recent = product.weeklySales.slice(-3).reduce((a, b) => a + b, 0) / 3;
  const older = product.weeklySales.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
  const growth = older ? (recent - older) / older : 0;
  const nextWeek = Math.max(0, Math.round(recent * (1 + growth * 0.35)));
  const weeksLeft = nextWeek ? Math.round((product.stock / nextWeek) * 10) / 10 : 99;
  return { nextWeek, growth, weeksLeft };
}
function stockStatus(product) {
  if (product.stock <= product.reorder) return 'bad';
  if (forecast(product).weeksLeft < 3) return 'warn';
  return 'good';
}

function MiniBars({ values }) {
  const max = Math.max(...values, 1);
  return (
    <svg viewBox="0 0 240 90" role="img" aria-label="Weekly sales chart">
      {values.map((value, index) => <rect key={index} x={index * 38 + 8} y={86 - (value / max) * 72} width="24" height={(value / max) * 72} rx="7" fill="rgba(56,189,248,.75)" />)}
      <line x1="0" y1="86" x2="240" y2="86" stroke="rgba(148,163,184,.24)" />
    </svg>
  );
}

function App() {
  const [products, setProducts] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || seedProducts; } catch { return seedProducts; }
  });
  const [filter, setFilter] = useState('All');
  const [form, setForm] = useState({ sku: '', name: '', category: 'Apparel', stock: 20, reorder: 10, cost: 300, price: 900 });

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(products)), [products]);

  const categories = ['All', ...new Set(products.map(product => product.category))];
  const visible = filter === 'All' ? products : products.filter(product => product.category === filter);
  const stats = useMemo(() => {
    const inventoryValue = products.reduce((sum, p) => sum + p.stock * p.cost, 0);
    const potentialRevenue = products.reduce((sum, p) => sum + p.stock * p.price, 0);
    const alerts = products.filter(p => stockStatus(p) !== 'good').length;
    const margin = potentialRevenue ? Math.round(((potentialRevenue - inventoryValue) / potentialRevenue) * 100) : 0;
    return { inventoryValue, potentialRevenue, alerts, margin };
  }, [products]);

  function addProduct(event) {
    event.preventDefault();
    setProducts([{ ...form, id: crypto.randomUUID(), stock: Number(form.stock), reorder: Number(form.reorder), cost: Number(form.cost), price: Number(form.price), weeklySales: [1, 2, 3, 4, 5, 6].map(n => Math.max(1, Math.round(Number(form.stock) / 15 + n))) }, ...products]);
    setForm({ sku: '', name: '', category: 'Apparel', stock: 20, reorder: 10, cost: 300, price: 900 });
  }
  function recordSale(productId, units) {
    setProducts(products.map(product => {
      if (product.id !== productId) return product;
      const quantity = Math.min(product.stock, units);
      return { ...product, stock: product.stock - quantity, weeklySales: [...product.weeklySales.slice(1), product.weeklySales.at(-1) + quantity] };
    }));
  }
  function restock(productId) {
    setProducts(products.map(product => product.id === productId ? { ...product, stock: product.stock + Math.max(product.reorder * 2, forecast(product).nextWeek * 3) } : product));
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero-card">
          <p className="eyebrow">React + JavaScript E-commerce Project</p>
          <h1>Smart Inventory Control</h1>
          <p className="lead">A production-style inventory dashboard with demand forecasting, reorder alerts, sales simulation, product filtering, and business metrics for an e-commerce operation.</p>
          <div className="hero-actions"><a className="btn" href="https://github.com/alexachira" target="_blank">GitHub Profile</a><button className="btn secondary" onClick={() => setProducts(seedProducts)}>Reset data</button></div>
        </div>
        <div className="panel"><div className="metric-grid">
          <div className="metric"><strong>{currency(stats.inventoryValue)}</strong><span>Inventory cost value</span></div>
          <div className="metric"><strong>{currency(stats.potentialRevenue)}</strong><span>Potential revenue</span></div>
          <div className="metric"><strong>{stats.margin}%</strong><span>Gross margin</span></div>
          <div className="metric"><strong>{stats.alerts}</strong><span>Reorder alerts</span></div>
        </div></div>
      </section>

      <section className="panel">
        <div className="panel-title"><h2>Add product</h2><span className="tag">Forecasting + localStorage</span></div>
        <form onSubmit={addProduct} className="form-row">
          <input required placeholder="SKU" value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} />
          <input required placeholder="Product name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}><option>Apparel</option><option>Accessories</option><option>Home</option><option>Bundle</option></select>
          <button className="btn">Create Product</button>
          <input type="number" min="0" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} placeholder="Stock" />
          <input type="number" min="1" value={form.reorder} onChange={e => setForm({ ...form, reorder: e.target.value })} placeholder="Reorder point" />
          <input type="number" min="0" value={form.cost} onChange={e => setForm({ ...form, cost: e.target.value })} placeholder="Cost" />
          <input type="number" min="0" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="Price" />
        </form>
      </section>

      <section className="panel">
        <div className="panel-title"><h2>Inventory board</h2><select value={filter} onChange={e => setFilter(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></div>
        <div className="grid-3">
          {visible.map(product => {
            const prediction = forecast(product);
            const status = stockStatus(product);
            const fill = Math.min(100, Math.round((product.stock / Math.max(product.reorder * 3, product.stock)) * 100));
            return <article className="card product-card" key={product.id}>
              <div className="panel-title"><h3>{product.name}</h3><span className={`status ${status}`}>{status === 'bad' ? 'Reorder' : status === 'warn' ? 'Watch' : 'Healthy'}</span></div>
              <p className="muted">{product.sku} • {product.category}</p>
              <div className="stock">{product.stock} units</div>
              <div className="progress"><span style={{ width: `${fill}%` }} /></div>
              <p className="forecast">Forecast: {prediction.nextWeek} units next week • {prediction.weeksLeft} weeks of stock left • Avg {Math.round(weeklyAverage(product))}/week</p>
              <MiniBars values={product.weeklySales} />
              <div className="hero-actions"><button className="btn secondary" onClick={() => recordSale(product.id, 3)}>Record 3 sales</button><button className="btn" onClick={() => restock(product.id)}>Restock</button></div>
            </article>;
          })}
        </div>
      </section>
      <p className="footer">Built to demonstrate React business logic, stateful CRUD, forecasting algorithms, and dashboard UI.</p>
    </main>
  );
}

export default App;
