#!/usr/bin/env node
/**
 * A stand-in for the POS backend, for trying the app without a POS on hand (and for the
 * README screenshots). It answers the same endpoints, with the same shapes, that the app
 * uses on the real POS. Data lives in memory and resets on restart.
 *
 *   npm run mock-pos            # http://localhost:5055
 *   EXPO_PUBLIC_POS_URL=http://localhost:5055 npm run web
 *
 * Sign in with username "demo" and password "demo".
 */
import http from 'node:http';

const PORT = Number(process.env.PORT || 5055);

const stores = [
  { store_id: 1, store_name: 'Evergreen Traders - Moncton', address: '1100 Main St, Moncton NB', is_current_store: true },
  { store_id: 2, store_name: 'Evergreen Traders - Dieppe', address: '477 Paul St, Dieppe NB', is_current_store: false },
];
let currentStore = 1;

const locations = ['Inventory', 'Warehouse', 'Case 1 - Rings', 'Case 2 - Chains', 'Case 3 - Watches', 'Electronics Wall', 'Back Room Shelf A', 'Main Safe'].map((location, i) => ({
  location_id: i + 1,
  location,
  is_occupied: false,
}));

const pic = (name) => [{ url: `/uploads/demo/${name}.svg`, isPrimary: true }];
const items = [
  { _type: 'jewelry', item_id: 'JW10482', short_desc: '14K Yellow Gold Diamond Solitaire Ring', category: 'Rings', item_price: 1299, status: 'ACTIVE', sellable_status: 'SELLABLE', location: 'Case 1 - Rings', images: pic('ring'), serial_number: null },
  { _type: 'jewelry', item_id: 'JW10488', short_desc: '10K Rope Chain 22in', category: 'Chains', item_price: 649, status: 'ACTIVE', sellable_status: 'SELLABLE', location: 'Case 2 - Chains', images: [] },
  { _type: 'jewelry', item_id: 'JW10491', short_desc: 'Sterling Silver Tennis Bracelet', category: 'Bracelets', item_price: 189, status: 'ACTIVE', sellable_status: 'NOT_SELLABLE', location: 'Inventory', images: [] },
  { _type: 'jewelry', item_id: 'JW10493', short_desc: 'Men\'s 18K White Gold Band', category: 'Rings', item_price: 899, status: 'ACTIVE', sellable_status: 'SELLABLE', location: 'Case 1 - Rings', images: [] },
  { _type: 'hardgoods', item_id: 'HG20311', short_desc: 'Apple iPhone 13 128GB Midnight', category_name: 'Phones', retail_price: 459, status: 'ACTIVE', sellable_status: 'SELLABLE', location: 'Electronics Wall', images: pic('phone'), serial_number: 'F2LXK9QWJ1' },
  { _type: 'hardgoods', item_id: 'HG20314', short_desc: 'Rolex Oyster Perpetual 36mm', category_name: 'Watches', retail_price: 7450, status: 'ACTIVE', sellable_status: 'SELLABLE', location: 'Case 3 - Watches', images: pic('watch') },
  { _type: 'hardgoods', item_id: 'HG20320', short_desc: 'DeWalt 20V Hammer Drill Kit', category_name: 'Tools', retail_price: 149, status: 'ACTIVE', sellable_status: 'SELLABLE', location: 'Back Room Shelf A', images: [] },
  { _type: 'hardgoods', item_id: 'HG20322', short_desc: 'Sony WH-1000XM5 Headphones', category_name: 'Headphones', retail_price: 279, status: 'ACTIVE', sellable_status: 'SELLABLE', location: 'Electronics Wall', images: [] },
  { _type: 'hardgoods', item_id: 'HG20325', short_desc: 'PlayStation 5 Disc Console', category_name: 'Gaming Consoles', retail_price: 499, status: 'ACTIVE', sellable_status: 'SELLABLE', location: 'Inventory', images: [] },
  { _type: 'hardgoods', item_id: 'HG20327', short_desc: 'MacBook Air M2 13in 256GB', category_name: 'Laptops', retail_price: 899, status: 'ACTIVE', sellable_status: 'SELLABLE', location: 'Warehouse', images: pic('laptop') },
  { _type: 'jewelry', item_id: 'QT118-01', short_desc: '14K Gold Hoop Earrings', category: 'Earrings', item_price: 220, status: 'QUOTED', images: [] },
  { _type: 'jewelry', item_id: 'QT118-02', short_desc: '10K Gold Curb Chain 20in', category: 'Chains', item_price: 410, status: 'QUOTED', images: [] },
];

const quotes = [
  { quote_id: 'QT118', customer_name: 'Jordan Leblanc', employee_name: 'Sam Doiron', total_amount: 630, quote_type: 'buy', days_remaining: 12 },
  { quote_id: 'QT117', customer_name: 'Alex Cormier', employee_name: 'Sam Doiron', total_amount: 900, quote_type: 'pawn', days_remaining: 2 },
  { quote_id: 'QT115', customer_name: 'Taylor Gallant', employee_name: 'Chris Arsenault', total_amount: 459, quote_type: 'sale', days_remaining: 20 },
];
const quoteItems = { QT118: ['QT118-01', 'QT118-02'], QT117: ['JW10493'], QT115: ['HG20311'] };

const uploads = new Map(); // "/uploads/..." -> { type, body }

// Simple drawings for the demo photos.
const svg = {
  ring: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><radialGradient id="b" cx="50%" cy="40%"><stop offset="0" stop-color="#fbf7ef"/><stop offset="1" stop-color="#d9d2c3"/></radialGradient><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#b8862b"/><stop offset=".5" stop-color="#f3d27a"/><stop offset="1" stop-color="#a87720"/></linearGradient></defs><rect width="400" height="300" fill="url(#b)"/><ellipse cx="200" cy="250" rx="110" ry="14" fill="#000" opacity=".12"/><ellipse cx="200" cy="185" rx="78" ry="62" fill="none" stroke="url(#g)" stroke-width="18"/><path d="M175 120 L200 86 L225 120 L200 140 Z" fill="#e9f6ff" stroke="#9ec9e6" stroke-width="3"/></svg>`,
  phone: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#e8ecef"/><rect x="150" y="30" width="100" height="220" rx="18" fill="#1c1f26"/><rect x="158" y="42" width="84" height="196" rx="12" fill="#2f4a7a"/><circle cx="200" cy="48" r="4" fill="#111"/><ellipse cx="200" cy="262" rx="70" ry="8" fill="#000" opacity=".12"/></svg>`,
  watch: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#efeae2"/><rect x="172" y="10" width="56" height="280" rx="10" fill="#9aa3ad"/><circle cx="200" cy="150" r="72" fill="#c8ced4"/><circle cx="200" cy="150" r="58" fill="#0f3d2e"/><line x1="200" y1="150" x2="200" y2="108" stroke="#fff" stroke-width="5" stroke-linecap="round"/><line x1="200" y1="150" x2="232" y2="160" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
  laptop: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#eef0f3"/><rect x="95" y="60" width="210" height="140" rx="10" fill="#c9cdd3"/><rect x="105" y="70" width="190" height="120" rx="4" fill="#3b5b8c"/><path d="M70 205 H330 L315 225 H85 Z" fill="#b5bac1"/></svg>`,
};
for (const [name, body] of Object.entries(svg)) uploads.set(`/uploads/demo/${name}.svg`, { type: 'image/svg+xml', body: Buffer.from(body) });

const find = (id) => items.find((i) => i.item_id.toLowerCase() === String(id).toLowerCase());
const forList = (i) => ({ ...i });

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', ...cors, ...headers });
  res.end(JSON.stringify(body));
}
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Working-Date',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Expose-Headers': 'X-Refreshed-Token',
};

const readBody = (req) =>
  new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
  });

/** Pulls the files out of a multipart/form-data body. */
function files(buffer, contentType) {
  const boundary = /boundary=(?:"([^"]+)"|([^;]+))/.exec(contentType || '');
  if (!boundary) return [];
  const sep = Buffer.from(`--${boundary[1] || boundary[2]}`);
  const out = [];
  let start = buffer.indexOf(sep);
  while (start !== -1) {
    const next = buffer.indexOf(sep, start + sep.length);
    if (next === -1) break;
    const part = buffer.subarray(start + sep.length + 2, next - 2);
    const headEnd = part.indexOf('\r\n\r\n');
    const head = part.subarray(0, headEnd).toString();
    if (/filename=/.test(head)) out.push({ type: /Content-Type:\s*([^\r\n]+)/i.exec(head)?.[1] || 'image/jpeg', body: part.subarray(headEnd + 4) });
    start = next;
  }
  return out;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;
  if (req.method === 'OPTIONS') return send(res, 204, {});

  if (path.startsWith('/uploads/')) {
    const file = uploads.get(path);
    if (!file) return send(res, 404, { error: 'Not found' });
    res.writeHead(200, { 'Content-Type': file.type, ...cors });
    return res.end(file.body);
  }

  const raw = await readBody(req);
  const json = () => {
    try {
      return JSON.parse(raw.toString() || '{}');
    } catch {
      return {};
    }
  };

  if (req.method === 'POST' && path === '/api/auth/login') {
    const { identifier, password } = json();
    if (String(identifier).toLowerCase() !== 'demo' || password !== 'demo') return send(res, 401, { error: 'Invalid credentials' });
    return send(res, 200, { token: 'demo-token', user: { id: 7, username: 'demo', role: 'manager', firstName: 'Priya', lastName: 'Demo' } });
  }
  if (!/^Bearer /.test(req.headers.authorization || '')) return send(res, 401, { error: 'Access denied. No token provided.' });

  let m;
  if (req.method === 'GET' && path === '/api/stores') return send(res, 200, stores.map((s) => ({ ...s, is_current_store: s.store_id === currentStore })));
  if (req.method === 'GET' && path === '/api/stores/current') return send(res, 200, stores.find((s) => s.store_id === currentStore));
  if (req.method === 'POST' && (m = /^\/api\/stores\/(\d+)\/set-current$/.exec(path))) {
    currentStore = Number(m[1]);
    return send(res, 200, stores.find((s) => s.store_id === currentStore));
  }
  if (req.method === 'GET' && path === '/api/storage-locations') return send(res, 200, locations);

  if (req.method === 'GET' && path === '/api/items/search') {
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    const hits = items
      .filter((i) => i.status !== 'QUOTED')
      .map((i) => ({ ...forList(i), exact_match: i.item_id.toLowerCase() === q || (i.serial_number || '').toLowerCase() === q }))
      .filter((i) => i.exact_match || words.every((w) => `${i.item_id} ${i.short_desc} ${i.serial_number || ''}`.toLowerCase().includes(w)))
      .sort((a, b) => b.exact_match - a.exact_match)
      .slice(0, 12);
    return send(res, 200, hits);
  }
  if (req.method === 'GET' && path === '/api/inventory/items') {
    const rows = items.filter((i) => i.status !== 'QUOTED').map(forList);
    const page = Number(url.searchParams.get('page') || 0);
    return send(res, 200, { rows: page ? [] : rows, total: rows.length });
  }
  if ((m = /^\/api\/(jewelry|hardgoods)\/([^/]+)$/.exec(path)) && m[2] !== 'history') {
    const item = find(decodeURIComponent(m[2]));
    if (!item || item._type !== m[1]) return send(res, 404, { error: 'Item not found' });
    if (req.method === 'GET') return send(res, 200, item);
    if (req.method === 'PUT' && m[1] === 'hardgoods') {
      const body = json();
      if (body.location) item.location = body.location;
      return send(res, 200, item);
    }
  }
  if (req.method === 'PUT' && (m = /^\/api\/(jewelry|hardgoods)\/([^/]+)\/images$/.exec(path))) {
    const item = find(decodeURIComponent(m[2]));
    if (!item) return send(res, 404, { error: 'Item not found' });
    const got = files(raw, req.headers['content-type']);
    const had = item.images.length;
    got.forEach((f, i) => {
      const url = `/uploads/${m[1]}/${item.item_id}-${had + i + 1}.jpg`;
      uploads.set(url, f);
      item.images.push({ url, isPrimary: had === 0 && i === 0 });
    });
    return send(res, 200, { success: true, item, message: `Added ${got.length} image(s)` });
  }
  if (req.method === 'POST' && path === '/api/jewelry/history') {
    const { item_id, changed_by, changed_fields } = json();
    if (!item_id || !changed_by || !changed_fields) return send(res, 400, { error: 'Missing required fields' });
    const item = find(item_id);
    if (item && changed_fields.location?.to) item.location = changed_fields.location.to;
    return send(res, 200, { ok: true });
  }
  if (req.method === 'GET' && path === '/api/quotes') {
    const s = (url.searchParams.get('search') || '').toLowerCase();
    const rows = quotes.filter((q) => !s || `${q.quote_id} ${q.customer_name}`.toLowerCase().includes(s));
    return send(res, 200, { rows, total: rows.length });
  }
  if (req.method === 'GET' && (m = /^\/api\/quotes\/([^/]+)\/items$/.exec(path))) {
    const ids = quoteItems[m[1]] || [];
    return send(
      res,
      200,
      ids.map(find).filter(Boolean).map((i) => ({ item_id: i.item_id, item_price: i.item_price ?? i.retail_price, inventory_type: i._type === 'hardgoods' ? 'HG' : 'JW', short_desc: i.short_desc, description: i.short_desc, images: i.images })),
    );
  }
  send(res, 404, { error: `Mock POS has no ${req.method} ${path}` });
});

server.listen(PORT, () => console.log(`Mock POS on http://localhost:${PORT} (sign in as demo / demo)`));
