const STORAGE_KEY = 'kolo.demo.v1';

const seed = () => ({
  kolos: [
    { id: 'rent-001', name: 'New apartment', category: 'Rent', target: 350000, saved: 125000, createdAt: Date.now() - 86400000 * 8, status: 'active' },
    { id: 'school-002', name: 'Next semester', category: 'School fees', target: 220000, saved: 80000, createdAt: Date.now() - 86400000 * 3, status: 'active' }
  ],
  activity: [
    { id: 'a1', type: 'deposit', amount: 25000, label: 'New apartment', createdAt: Date.now() - 3600000 },
    { id: 'a2', type: 'deposit', amount: 10000, label: 'Next semester', createdAt: Date.now() - 86400000 }
  ]
});

function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : seed();
  } catch {
    return seed();
  }
}
function write(data) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

export async function fetchKolos() {
  return read();
}
export async function createKolo({ name, category, target }) {
  const data = read();
  const kolo = { id: crypto.randomUUID(), name, category, target: Number(target), saved: 0, createdAt: Date.now(), status: 'active' };
  data.kolos.unshift(kolo);
  write(data);
  return { ...data, created: kolo };
}
export async function recordDeposit(koloId, amount) {
  const data = read();
  const kolo = data.kolos.find(item => item.id === koloId);
  if (!kolo || kolo.status !== 'active') throw new Error('This Kolo is not available for deposits.');
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) throw new Error('Enter a valid amount.');
  kolo.saved += value;
  data.activity.unshift({ id: crypto.randomUUID(), type: 'deposit', amount: value, label: kolo.name, createdAt: Date.now() });
  write(data);
  return data;
}
export async function breakKolo(koloId) {
  const data = read();
  const kolo = data.kolos.find(item => item.id === koloId);
  if (!kolo || kolo.status !== 'active') throw new Error('This Kolo is already closed.');
  kolo.status = 'broken';
  data.activity.unshift({ id: crypto.randomUUID(), type: 'break', amount: kolo.saved, label: kolo.name, createdAt: Date.now() });
  write(data);
  return data;
}
