'use client';
import { useMemo, useState, useEffect } from 'react';
type Customer = { id: string; name: string; vatNumber: string; priceTier: 'A'|'B'|'C'; city: string };
type Product = { id: string; sku: string; name: string; unit: string; tierPrices: Record<string, number>; stock: number };
type OrderLine = { productId: string; qty: number; unitPrice: number };
type Order = { id: string; customerId: string; notes?: string; lines: OrderLine[]; status: 'draft'|'submitted' };
const customers: Customer[] = [
  { id: 'c1', name: 'Alpha Foods S.A.', vatNumber: 'EL123456789', priceTier: 'A', city: 'Athens' },
  { id: 'c2', name: 'Beta Market LTD', vatNumber: 'EL987654321', priceTier: 'B', city: 'Thessaloniki' },
  { id: 'c3', name: 'Gamma Wholesale', vatNumber: 'EL111222333', priceTier: 'C', city: 'Patras' },
];
const products: Product[] = [
  { id: 'p1', sku: 'OLV-500', name: 'Ελαιόλαδο 500ml', unit: 'τεμ.', stock: 220, tierPrices: { A: 4.4, B: 4.7, C: 5.0 } },
  { id: 'p2', sku: 'OLV-1000', name: 'Ελαιόλαδο 1L', unit: 'τεμ.', stock: 130, tierPrices: { A: 7.9, B: 8.3, C: 8.9 } },
  { id: 'p3', sku: 'OLV-5L', name: 'Ελαιόλαδο 5L', unit: 'τεμ.', stock: 56, tierPrices: { A: 29.5, B: 31.0, C: 33.0 } },
  { id: 'p4', sku: 'OLV-BIO-1L', name: 'Βιολογικό Ελαιόλαδο 1L', unit: 'τεμ.', stock: 44, tierPrices: { A: 10.9, B: 11.6, C: 12.4 } },
];
function formatCurrency(n: number) { return new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' }).format(n); }
function findProduct(id: string) { return products.find(p => p.id === id)!; }
function uid(prefix = 'ord') { return `${prefix}_${Math.random().toString(36).slice(2,8)}`; }
export default function Home() {
  const [tab, setTab] = useState<'order'|'catalog'>('order');
  const [customerId, setCustomerId] = useState('');
  const [query, setQuery] = useState('');
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [notes, setNotes] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<Order|null>(null);
  const customer = useMemo(() => customers.find(c => c.id === customerId) || null, [customerId]);
  const filteredProducts = useMemo(() => {
    const q = query.toLowerCase().trim();
    return products.filter(p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }, [query]);
  const totals = useMemo(() => {
    const net = lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
    const vat = net * 0.24; const gross = net + vat;
    return { net, vat, gross };
  }, [lines]);
  function addToCart(p: Product) {
    const price = p.tierPrices[customer?.priceTier || 'C'];
    setLines(prev => {
      const exists = prev.find(l => l.productId === p.id);
      if (exists) { return prev.map(l => l.productId === p.id ? { ...l, qty: Math.min(l.qty + 1, p.stock) } : l); }
      return [...prev, { productId: p.id, qty: 1, unitPrice: price }];
    });
  }
  function setQty(productId: string, qty: number) {
    setLines(prev => prev.map(l => l.productId === productId ? { ...l, qty: Math.max(0, qty) } : l).filter(l => l.qty > 0));
  }
  function removeLine(productId: string) { setLines(prev => prev.filter(l => l.productId !== productId)); }
  async function submitOrder() {
    if (!customer || !lines.length) return;
    const order: Order = { id: uid(), customerId: customer.id, lines, notes, status: 'submitted' };
    const all = JSON.parse(localStorage.getItem('orders') || '[]');
    const record = { ...order, createdAt: new Date().toISOString(), customerName: customer.name, totals };
    all.unshift(record);
    localStorage.setItem('orders', JSON.stringify(all));
    setSubmittedOrder(order);
    setLines([]); setNotes(''); alert('Η παραγγελία στάλθηκε!');
  }
  return (
    <div className="container py-8 space-y-6">
      <header className="flex items-center justify-between">
        <div><h1 className="text-3xl font-semibold">B2B Orders</h1><p className="text-sm text-gray-500">MVP διεπαφή για λήψη παραγγελιών πελατών χονδρικής.</p></div>
        <button className="btn" onClick={() => setTab('catalog')}>Κατάλογος</button>
      </header>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <div className="card"><div className="card-hd"><div className="text-lg font-medium">Πελάτης</div><div className="text-sm text-gray-500">Επιλέξτε πελάτη για σωστή τιμολόγηση.</div></div>
            <div className="card-bd space-y-3">
              <label className="text-sm">Επιλογή πελάτη</label>
              <select className="input" value={customerId} onChange={e => setCustomerId(e.target.value)}>
                <option value="">— Επιλέξτε —</option>
                {customers.map(c => (<option key={c.id} value={c.id}>{c.name} • {c.city} • {c.vatNumber}</option>))}
              </select>
              {customer ? (<div className="rounded-xl bg-gray-50 p-3 text-sm">
                <div><span className="text-gray-500">Τιμοκατάλογος:</span> <span className="badge">{customer.priceTier}</span></div>
                <div><span className="text-gray-500">ΑΦΜ:</span> {customer.vatNumber}</div>
                <div><span className="text-gray-500">Πόλη:</span> {customer.city}</div>
              </div>) : (<p className="text-sm text-gray-500">Δεν έχει επιλεγεί πελάτης.</p>)}
            </div></div>
          <div className="card"><div className="card-hd"><div className="text-lg font-medium">Αναζήτηση προϊόντων</div></div>
            <div className="card-bd"><div className="flex gap-2">
              <input className="input" placeholder="π.χ. 5L ή OLV-1000" value={query} onChange={e => setQuery(e.target.value)} />
              <button className="btn" onClick={() => setQuery('')}>Καθαρισμός</button>
            </div></div></div>
        </div>
        <div className="space-y-6">
          <div className="card"><div className="card-hd"><div className="text-lg font-medium">Προϊόντα</div><div className="text-sm text-gray-500">Τιμές ανά τιμοκατάλογο.</div></div>
            <div className="card-bd overflow-x-auto">
              <table className="table"><thead><tr><th>SKU</th><th>Προϊόν</th><th className="text-right">Τιμή</th><th className="text-right">Απόθεμα</th><th className="text-right">Προσθήκη</th></tr></thead>
                <tbody>
                {filteredProducts.map(p => { const price = p.tierPrices[customer?.priceTier || 'C']; return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="font-mono text-xs">{p.sku}</td>
                    <td>{p.name}<div className="text-xs text-gray-500">{p.unit}</div></td>
                    <td className="text-right">{formatCurrency(price)}</td>
                    <td className="text-right">{p.stock}</td>
                    <td className="text-right"><button className="btn" disabled={!customer} onClick={() => addToCart(p)}>+</button></td>
                  </tr>
                )})}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="space-y-6">
          <div className="card"><div className="card-hd"><div className="text-lg font-medium">Καλάθι</div><div className="text-sm text-gray-500">Ποσότητες & σύνολα.</div></div>
            <div className="card-bd space-y-4">
              {lines.length === 0 ? <p className="text-sm text-gray-500">Δεν υπάρχουν γραμμές. Προσθέστε προϊόντα.</p> : <div className="space-y-2">
                {lines.map(l => { const p = findProduct(l.productId); return (
                  <div key={l.productId} className="flex items-center justify-between rounded-xl border border-gray-200 p-3">
                    <div><div className="font-medium">{p.name}</div><div className="text-xs text-gray-500">{p.sku} • {formatCurrency(l.unitPrice)} / {p.unit}</div></div>
                    <div className="flex items-center gap-2">
                      <button className="btn" onClick={() => setQty(l.productId, Math.max(0, l.qty - 1))}>-</button>
                      <input type="number" min={0} max={p.stock} className="input" style={{width:'5rem', textAlign:'center'}} value={l.qty} onChange={e => setQty(l.productId, Number(e.target.value))} />
                      <button className="btn" onClick={() => setQty(l.productId, Math.min(p.stock, l.qty + 1))}>+</button>
                      <button className="btn" onClick={() => removeLine(l.productId)}>Διαγραφή</button>
                    </div>
                  </div>
                );})}
                <div className="separator"></div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between"><span>Καθαρή αξία</span><span>{formatCurrency(totals.net)}</span></div>
                  <div className="flex justify-between" style={{color:'#6b7280'}}><span>ΦΠΑ 24%</span><span>{formatCurrency(totals.vat)}</span></div>
                  <div className="flex justify-between" style={{fontWeight:600}}><span>Σύνολο</span><span>{formatCurrency(totals.gross)}</span></div>
                </div>
                <div className="space-y-1"><label className="text-sm">Σημειώσεις</label><input className="input" placeholder="π.χ. Παράδοση Τρίτη 10:00" value={notes} onChange={e => setNotes(e.target.value)} /></div>
                <button className="btn btn-primary w-full" disabled={!customer || !lines.length} onClick={submitOrder}>Υποβολή παραγγελίας</button>
              </div>}
            </div></div>
          <RecentOrders />
        </div>
      </div>
      {tab === 'catalog' && <CatalogView />}
    </div>
  );
}
function CatalogView() {
  return (<div className="card"><div className="card-hd"><div className="text-lg font-medium">Κατάλογος προϊόντων</div><div className="text-sm text-gray-500">Σταθερά δεδομένα επίδειξης – αντικαταστήστε με API.</div></div>
    <div className="card-bd overflow-x-auto"><table className="table"><thead><tr><th>SKU</th><th>Όνομα</th><th>Μονάδα</th><th className="text-right">Τιμές A/B/C</th><th className="text-right">Απόθεμα</th></tr></thead>
      <tbody>{products.map(p => (<tr key={p.id}><td className="font-mono text-xs">{p.sku}</td><td>{p.name}</td><td>{p.unit}</td><td className="text-right">{formatCurrency(p.tierPrices.A)} / {formatCurrency(p.tierPrices.B)} / {formatCurrency(p.tierPrices.C)}</td><td className="text-right">{p.stock}</td></tr>))}</tbody>
    </table></div></div>);
}
function RecentOrders() {
  const [list, setList] = useState<any[]>([]);
  useEffect(() => { try { setList(JSON.parse(localStorage.getItem('orders') || '[]')); } catch { setList([]); } }, []);
  return (<div className="card"><div className="card-hd"><div className="text-lg font-medium">Πρόσφατες παραγγελίες</div></div>
    <div className="card-bd space-y-3">{list.length === 0 ? <p className="text-sm text-gray-500">Δεν υπάρχουν πρόσφατες παραγγελίες.</p> : list.map((o, idx) => (
      <div key={idx} className="rounded-xl border border-gray-200 p-3">
        <div className="flex items-center justify-between"><div className="font-medium">{o.customerName}</div><span className="badge">{o.id}</span></div>
        <div className="text-sm" style={{color:'#6b7280'}}>{new Date(o.createdAt).toLocaleString('el-GR')}</div>
        <div className="text-sm">Γραμμές: {o.lines.length} • Σύνολο: {formatCurrency(o.totals.gross)}</div>
      </div>
    ))}</div></div>);
}