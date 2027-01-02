const STORAGE_KEY = 'kolo.demo.v1';

// New browser profiles start with an empty savings space.
// Demo figures should never appear as if they belong to a real user.
const seed = () => ({ kolos: [], activity: [] });

function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : seed();
  } catch {
    return seed();
  }
}
function write(data) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

export function resetDemoData() {
  localStorage.removeItem(STORAGE_KEY);
  return seed();
}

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
export async function recordWithdrawal(koloId, amount) {
  const data = read();
  const kolo = data.kolos.find(item => item.id === koloId);
  if (!kolo || kolo.status !== 'active') throw new Error('This Kolo is not available for withdrawals.');
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) throw new Error('Enter a valid withdrawal amount.');
  if (value > Number(kolo.saved || 0)) throw new Error('You cannot withdraw more than the available balance.');
  kolo.saved = Number(kolo.saved || 0) - value;
  data.activity.unshift({ id: crypto.randomUUID(), type: 'withdrawal', amount: value, label: kolo.name, createdAt: Date.now() });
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
