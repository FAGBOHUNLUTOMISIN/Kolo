import React, { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpRight, Plus, Mic, Home, Users, Gift, UserRound, ChevronRight, X, Sparkles, WalletCards, Check, Volume2 } from 'lucide-react';
import { useKolo } from './context/KoloContext';
import { languages, translations } from './translations/translations';
import KoloBox from './components/KoloBox';
import Modal from './components/Modal';

const money = n => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n || 0);
const suggestions = ['Rent', 'School fees', 'Emergency', 'December'];

export default function App() {
  const { kolos, activity, language, chooseLanguage, createKolo, deposit, breakKolo, ready } = useKolo();
  const [showLanguage, setShowLanguage] = useState(!language);
  const [modal, setModal] = useState('');
  const [selected, setSelected] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Rent');
  const [target, setTarget] = useState('100000');
  const [amount, setAmount] = useState('5000');
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState('home');
  const [boxState, setBoxState] = useState('idle');
  const [voiceText, setVoiceText] = useState('');
  const t = translations[language || 'en'];
  const activeKolos = kolos.filter(k => k.status === 'active');
  const totalSaved = activeKolos.reduce((sum, k) => sum + k.saved, 0);
  const current = selected || activeKolos[0];
  const pct = k => Math.min(100, Math.round(k.saved / Math.max(k.target, 1) * 100));
  const notify = message => { setToast(message); window.setTimeout(() => setToast(''), 3200); };

  const startCreate = () => { setName(''); setCategory('Rent'); setTarget('100000'); setModal('create'); };
  const saveKolo = async e => {
    e.preventDefault();
    if (!name.trim() || Number(target) <= 0) return;
    const made = await createKolo({ name: name.trim(), category, target });
    setSelected(made); setModal(''); notify(t.created);
  };
  const openDrop = k => { setSelected(k); setAmount('5000'); setModal('drop'); };
  const simulate = async () => {
    if (!current) return;
    await deposit(current.id, amount);
    setModal(''); setBoxState('deposit');
    notify(t.deposited);
    window.setTimeout(() => setBoxState('idle'), 1200);
  };
  const doBreak = async () => {
    if (!current) return;
    await breakKolo(current.id);
    setModal(''); setSelected(null); setBoxState('break');
    notify(t.broken);
    window.setTimeout(() => setBoxState('idle'), 1600);
  };
  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { notify('Voice recognition is not supported in this browser.'); return; }
    const rec = new SR(); rec.lang = ({ en:'en-NG', pcm:'en-NG', yo:'yo-NG', ha:'ha-NG', ig:'ig-NG' })[language] || 'en-NG';
    rec.onresult = e => { const phrase = e.results[0][0].transcript; setVoiceText(phrase); notify(`Heard: “${phrase}”`); };
    rec.onerror = () => notify('Could not hear that. Please try again.');
    rec.start();
  };
  if (!ready) return <div className="loading-screen"><KoloBox/><span>Preparing your Kolo…</span></div>;

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={e => e.preventDefault()}><span className="brand-mark">K</span><span>kolo<span className="brand-dot">.</span></span></a>
      <div className="top-actions">
        <button className="language-pill" onClick={() => setShowLanguage(true)}>{languages.find(l => l.id === language)?.native || 'English'} <ChevronRight size={14}/></button>
        <span className="avatar">T</span>
      </div>
    </header>

    <section className="welcome-row">
      <div><p className="eyebrow">{t.hello} <span className="sun">✳</span></p><h1>{t.tagline}</h1><p className="muted">A little discipline today. A softer landing tomorrow.</p></div>
      <div className="demo-tag"><span className="live-dot"/>{t.demo}</div>
    </section>

    <section className="hero-grid">
      <div className="hero-copy">
        <p className="eyebrow">YOUR SAVING SPACE</p>
        <h2>{t.yourKolos}<span className="accent-period">.</span></h2>
        <p className="muted">{t.totalSaved}</p>
        <div className="total-amount">{money(totalSaved)}</div>
        <div className="hero-actions">
          <button className="primary-button" onClick={() => openDrop(current)} disabled={!current}><ArrowDownToLine size={17}/>{t.drop}</button>
          <button className="secondary-button" onClick={startCreate}><Plus size={17}/>{t.create}</button>
        </div>
        <div className="tiny-note"><span className="tiny-lock">✳</span> No spending wallet. Every Kolo has its own purpose.</div>
      </div>
      <div className="hero-art">
        <div className="art-label"><span>01 / SAVE WITH PURPOSE</span><span>MADE OF HOME</span></div>
        <KoloBox state={boxState}/>
        <div className="art-caption"><span className="caption-line"/> Your money, held with intention.</div>
      </div>
    </section>

    <section className="section-head"><div><p className="eyebrow">THE THINGS THAT MATTER</p><h2>Your little by little <em>adds up.</em></h2></div><button className="text-button" onClick={startCreate}>Create a Kolo <ArrowUpRight size={16}/></button></section>

    {activeKolos.length ? <section className="kolo-grid">{activeKolos.map((k, i) => <article className={`saving-card card-${i % 3}`} key={k.id}>
      <div className="card-top"><span className="category-icon">{k.category === 'Rent' ? '⌂' : k.category === 'School fees' ? '✳' : '◇'}</span><span className="card-status"><i/> SAVING</span></div>
      <h3>{k.name}</h3><div className="card-progress"><span style={{width: `${pct(k)}%`}}/></div>
      <div className="card-numbers"><strong>{money(k.saved)}</strong><span>{pct(k)}%</span></div>
      <p className="card-target">{t.target}: {money(k.target)}</p>
      <div className="card-actions"><button onClick={() => openDrop(k)}><ArrowDownToLine size={15}/>{t.drop}</button><button className="more-button" onClick={() => {setSelected(k);setModal('break');}}>{t.break}</button></div>
    </article>)}</section> : <div className="empty-state"><div className="empty-symbol">◇</div><h3>{t.empty}</h3><p>{t.emptySub}</p><button className="primary-button" onClick={startCreate}><Plus size={17}/>{t.create}</button></div>}

    <section className="lower-grid">
      <div className="activity-panel">
        <div className="section-head compact-head"><div><p className="eyebrow">YOUR JOURNEY</p><h2>{t.activity}</h2></div><span className="activity-count">{activity.length} updates</span></div>
        {activity.length ? activity.slice(0, 4).map(a => <div className="activity-row" key={a.id}><span className="activity-icon">{a.type === 'deposit' ? <ArrowDownToLine size={16}/> : <Check size={16}/>}</span><div className="activity-detail"><strong>{a.type === 'deposit' ? 'Money dropped in' : 'Kolo closed'}</strong><span>{a.label} · {new Date(a.createdAt).toLocaleDateString()}</span></div><b>{money(a.amount)}</b></div>) : <p className="muted">{t.noActivity}</p>}
      </div>
      <aside className="voice-panel"><div className="voice-orbit"><Mic size={24}/></div><p className="eyebrow">SPEAK YOUR WAY</p><h2>{t.voice}</h2><p>{t.voiceHint}</p><button className="voice-button" onClick={startVoice}><Mic size={16}/> Start speaking</button>{voiceText && <div className="heard-text">“{voiceText}”</div>}</aside>
    </section>

    <section className="coming-grid">
      <article className="coming-card ajo-card"><span className="coming-icon"><Users size={20}/></span><p className="eyebrow">COMMUNITY SAVING</p><h2>{t.circlesTitle}</h2><p>{t.circlesSub}</p><span className="coming-soon">COMING IN THE NEXT BUILD</span></article>
      <article className="coming-card spray-card"><span className="coming-icon"><Gift size={20}/></span><p className="eyebrow">GIVE WITH JOY</p><h2>{t.giftsTitle}</h2><p>{t.giftsSub}</p><span className="coming-soon">COMING IN THE NEXT BUILD</span></article>
    </section>

    <nav className="bottom-nav" aria-label="Main navigation">
      {[['home',Home,t.home],['circles',Users,t.circles],['gifts',Gift,t.gifts],['profile',UserRound,t.profile]].map(([id,Icon,label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => {setTab(id); if(id !== 'home') notify(id === 'circles' ? t.circlesSub : id === 'gifts' ? t.giftsSub : 'Profile settings are part of the next build.');}}><Icon size={19}/><span>{label}</span></button>)}
    </nav>

    {showLanguage && <div className="modal-backdrop"><section className="modal language-modal"><div className="language-kolo"><KoloBox compact/></div><p className="eyebrow">WELCOME TO KOLO</p><h2>{t.chooseLanguage}</h2><p className="muted">Pick the language that feels like home.</p><div className="language-options">{languages.map(l => <button key={l.id} className={language === l.id ? 'chosen' : ''} onClick={() => chooseLanguage(l.id)}><span>{l.native}</span><small>{l.label}</small>{language === l.id && <Check size={17}/>}</button>)}</div><button className="primary-button full-button" onClick={() => {if(!language) chooseLanguage('en');setShowLanguage(false);}}>{t.continue}<ChevronRight size={17}/></button></section></div>}

    {modal === 'create' && <Modal title={t.newTitle} onClose={() => setModal('')}><p className="muted modal-sub">{t.newSub}</p><form onSubmit={saveKolo} className="form-stack"><label>{t.name}<input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. My first rent" required/></label><label>Choose a purpose<div className="choice-grid">{suggestions.map(s => <button type="button" className={category === s ? 'selected' : ''} onClick={() => {setCategory(s);if(!name) setName(s);}} key={s}>{s}</button>)}</div></label><label>{t.goal}<div className="money-input"><span>₦</span><input type="number" min="1" value={target} onChange={e => setTarget(e.target.value)} required/></div></label><button className="primary-button full-button" type="submit">{t.createNow}<ArrowUpRight size={17}/></button></form></Modal>}

    {modal === 'drop' && current && <Modal title={t.dropTitle} onClose={() => setModal('')}><p className="muted modal-sub">Destination: <strong>{current.name}</strong></p><div className="account-card"><div className="account-card-top"><span>{t.mockAccount}</span><span className="mock-stamp">DEMO ONLY</span></div><strong className="account-number">012 345 6789</strong><div className="account-meta"><span>{t.accountName}</span><b>{t.bank}</b></div></div><p className="account-warning"><Sparkles size={15}/>{t.accountNote}</p><label className="amount-label">{t.amount}<div className="money-input"><span>₦</span><input type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)}/></div></label><button className="primary-button full-button" onClick={simulate}><ArrowDownToLine size={17}/>{t.simulate}</button></Modal>}

    {modal === 'break' && current && <Modal title={t.breakTitle} onClose={() => setModal('')}><div className="break-preview"><KoloBox compact state="break"/><p>{money(current.saved)} currently saved in <strong>{current.name}</strong></p></div><p className="muted modal-sub">{t.breakNote}</p><button className="danger-button full-button" onClick={doBreak}>{t.confirmBreak}</button><button className="plain-button full-button" onClick={() => setModal('')}>{t.cancel}</button></Modal>}

    {toast && <div className="toast"><span className="toast-check"><Check size={15}/></span>{toast}<button onClick={() => setToast('')}><X size={15}/></button></div>}
    <footer className="footer"><span>kolo<span className="brand-dot">.</span></span><span>Made with care, rooted in culture.</span><span>Prototype 0.1</span></footer>
  </main>;
}
