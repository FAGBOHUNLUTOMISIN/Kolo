import React, { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpRight, Plus, Mic, Home, Users, Gift, UserRound, ChevronRight, X, Sparkles, WalletCards, Check, Volume2, Copy, Wifi } from 'lucide-react';
import { useKolo } from './context/KoloContext';
import { languages, translations } from './translations/translations';
import KoloBox from './components/KoloBox';
import Modal from './components/Modal';

const money = n => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n || 0);
const suggestions = ['Rent', 'School fees', 'Emergency', 'December'];

export default function App() {
  const { kolos, activity, language, chooseLanguage, createKolo, deposit, withdraw, breakKolo, resetDemoData, ready } = useKolo();
  const [showWelcome, setShowWelcome] = useState(() => sessionStorage.getItem('kolo.welcome.seen.session') !== 'yes');
  const [showLanguage, setShowLanguage] = useState(!language);
  const [modal, setModal] = useState('');
  const [selected, setSelected] = useState(() => { const id = localStorage.getItem('kolo.selected.id'); return id ? { id } : null; });
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Rent');
  const [target, setTarget] = useState('100000');
  const [amount, setAmount] = useState('');
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState('home');
  const [boxState, setBoxState] = useState('idle');
  const [voiceText, setVoiceText] = useState('');
  const [voiceState, setVoiceState] = useState('idle');
  const [busy, setBusy] = useState(false);
  const [breakResult, setBreakResult] = useState(null);
  const [breakAmount, setBreakAmount] = useState('');
  const [breakDestination, setBreakDestination] = useState({ bank: 'Demo Bank', accountNumber: '', accountName: '' });
  const [depositResult, setDepositResult] = useState(null);
  const [pendingVoiceAmount, setPendingVoiceAmount] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('kolo.profile.theme') || 'dark');
  useEffect(() => {
    // Keep the appearance choice across reloads and future visits.
    localStorage.setItem('kolo.profile.theme', theme);
  }, [theme]);
  const [accountCopied, setAccountCopied] = useState(false);
  const [profileName, setProfileName] = useState(() => localStorage.getItem('kolo.profile.name') || '');
  const [profileDraft, setProfileDraft] = useState(() => localStorage.getItem('kolo.profile.name') || '');
  const [profileMode, setProfileMode] = useState(() => localStorage.getItem('kolo.profile.name') ? 'view' : 'edit');
  const [profilePhoto, setProfilePhoto] = useState(() => localStorage.getItem('kolo.profile.photo') || '');
  const t = translations[language || 'en'];
  const activeKolos = kolos.filter(k => k.status === 'active');
  const current = selected ? (kolos.find(k => k.id === selected.id && k.status === 'active') || activeKolos[0]) : activeKolos[0];
  useEffect(() => {
    // Do not overwrite the remembered Kolo while the provider is still
    // loading saved data from localStorage. An empty pre-load list is not
    // evidence that the previously selected Kolo no longer exists.
    if (!ready) return;

    if (selected?.id && kolos.some(k => k.id === selected.id && k.status === 'active')) {
      localStorage.setItem('kolo.selected.id', selected.id);
    } else if (selected?.id) {
      const fallback = activeKolos[0];
      if (fallback) setSelected(fallback);
      else {
        localStorage.removeItem('kolo.selected.id');
        setSelected(null);
      }
    } else if (current?.id) {
      localStorage.setItem('kolo.selected.id', current.id);
    } else {
      localStorage.removeItem('kolo.selected.id');
    }
  }, [ready, selected?.id, kolos, current?.id]);
  const pct = k => Math.min(100, Math.round(k.saved / Math.max(k.target, 1) * 100));
  const notify = message => { setToast(message); window.setTimeout(() => setToast(''), 3200); };

  const startCreate = () => { setName(''); setCategory('Rent'); setTarget('100000'); setModal('create'); };
  const openProfile = () => { setProfileDraft(profileName); setProfileMode(profileName ? 'view' : 'edit'); setTab('profile'); setModal(''); };
  const copyDemoAccount = async () => {
    try {
      await navigator.clipboard.writeText('0123456789');
      setAccountCopied(true);
      notify('Demo account number copied.');
      window.setTimeout(() => setAccountCopied(false), 1800);
    } catch {
      notify('Copy is unavailable in this browser. You can select the number manually.');
    }
  };
  const saveKolo = async e => {
    e.preventDefault();
    if (!name.trim() || Number(target) <= 0) return;
    const made = await createKolo({ name: name.trim(), category, target });
    setSelected(made); setModal(''); notify(t.created);
  };
  const openDrop = k => { setSelected(k); setAmount(''); setModal('drop'); };
  const simulate = async () => {
    if (!current || busy) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) { notify('Enter an amount greater than zero.'); return; }
    setBusy(true);
    try {
      // Keep the processing animation visible long enough to read, even when
      // the local demo save finishes almost instantly.
      await Promise.all([
        deposit(current.id, value),
        new Promise(resolve => window.setTimeout(resolve, 1350))
      ]);
      setDepositResult({ name: current.name, amount: value });
      setBoxState('deposit');
      setModal('deposit-success');
      window.setTimeout(() => setBoxState('idle'), 1500);
    } catch (error) { notify(error.message || 'The demo deposit could not be saved.'); }
    finally { setBusy(false); }
  };
  const prepareBreak = () => {
    if (!current) return;
    const value = Number(breakAmount);
    if (!Number.isFinite(value) || value <= 0) { notify('Enter an amount greater than zero.'); return; }
    if (value > Number(current.saved || 0)) { notify('You cannot remove more than the available Kolo balance.'); return; }
    const accountNumber = breakDestination.accountNumber.replace(/\\s/g, '');
    if (!/^[0-9]{10}$/.test(accountNumber)) {
      notify('Enter a valid 10-digit demo destination account number.');
      return;
    }
    if (!breakDestination.accountName.trim()) {
      notify('Enter the destination account holder’s name.');
      return;
    }
    setBreakDestination(value => ({ ...value, accountNumber }));
    setBreakResult({ name: current.name, amount: value, full: value === Number(current.saved || 0), destination: { ...breakDestination, accountNumber, accountName: breakDestination.accountName.trim() } });
    setModal('break-review');
  };
  const doBreak = async () => {
    if (!current || !breakResult || busy) return;
    setBusy(true);
    try {
      await new Promise(resolve => window.setTimeout(resolve, 1400));
      if (breakResult.full) {
        await breakKolo(current.id);
        setSelected(null);
        setBoxState('break');
      } else {
        await withdraw(current.id, breakResult.amount);
        setSelected(current);
        setBoxState('idle');
      }
      setModal('broken');
    } catch (error) { notify(error.message || 'This Kolo could not be closed.'); }
    finally { setBusy(false); }
  };
  const executeVoiceCommand = phrase => {
    const raw = String(phrase || '').trim();
    const command = raw.toLowerCase()
      .replace(/[₦]/g, ' naira ')
      .replace(/[.,!?]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!command) { notify('I did not catch a clear request. Please try again.'); return; }

    // Recognise the user's intention rather than requiring one exact sentence.
    const hasAny = words => words.some(word => command.includes(word));
    const isSavingsQuery = hasAny(['my savings', 'how much have i saved', 'show savings', 'check savings', 'total savings', 'my kolos', 'how much is in']);
    if (isSavingsQuery) {
      const total = activeKolos.reduce((sum, k) => sum + Number(k.saved || 0), 0);
      notify(`You have ${activeKolos.length} active Kolos with ${money(total)} saved in total.`);
      return;
    }

    const isBreak = hasAny(['break ', 'open my kolo', 'break my kolo', 'open kolo', 'close kolo', 'close my kolo', 'withdraw from']);
    if (isBreak) {
      const destination = activeKolos.find(k => command.includes(k.name.toLowerCase()));
      if (!destination) {
        notify(activeKolos.length ? 'Which Kolo do you want to open? Say its name, then try again.' : 'You do not have an active Kolo to open yet.');
        return;
      }
      setSelected(destination);
      setBreakAmount('');
      setModal('break');
      notify(`I've prepared the confirmation for ${destination.name}. Nothing happens until you confirm on screen.`);
      return;
    }

    const isCreate = hasAny(['create', 'make a kolo', 'start a kolo', 'new kolo', 'save for', 'set up a kolo', 'open a new kolo']);
    if (isCreate) {
      const purposeMatch = command.match(/(?:kolo\s+(?:for|to save for)|save\s+for|saving\s+for|new kolo for)\s+(.+)/);
      const purpose = (purposeMatch?.[1] || '').replace(/\b(?:please|now|today|naira)\b/g, '').trim();
      if (purpose) {
        const cleanPurpose = purpose.charAt(0).toUpperCase() + purpose.slice(1);
        setName(cleanPurpose);
        setCategory(suggestions.find(item => purpose.includes(item.toLowerCase())) || 'Rent');
      } else {
        setName('');
        setCategory('Rent');
      }
      setTarget('100000');
      setModal('create');
      notify(purpose ? `I've prepared a Kolo for ${purpose}. Check the details before creating it.` : 'Tell me what you want to save for, or enter a purpose in the form.');
      return;
    }

    const isDeposit = hasAny(['add ', 'adding ', 'put ', 'putting ', 'deposit', 'save ', 'saving ', 'drop ', 'dropping ', 'contribute ', 'i want to', 'i am putting', 'i am adding', 'i’m adding', 'i’m putting', 'abeg']);
    if (isDeposit) {
      const amountMatch = command.match(/(?:₦\s*)?([\d][\d,]*(?:\.\d+)?k?)(?:\s*(?:naira|ngn))?/);
      const value = amountMatch ? Number(amountMatch[1].replace(/,/g, '').replace(/k$/, '000')) : null;
      const destination = activeKolos.find(k => command.includes(k.name.toLowerCase()));

      if (!activeKolos.length) {
        notify('You do not have an active Kolo yet. Create one first, then I can prepare a deposit.');
        return;
      }
      if (destination && (!value || !Number.isFinite(value) || value <= 0)) {
        setSelected(destination);
        setAmount('');
        setModal('drop');
        notify(`How much would you like to add to ${destination.name}? You can enter the amount on screen.`);
        return;
      }
      if (value && Number.isFinite(value) && value > 0) {
        if (!destination) {
          setPendingVoiceAmount(value);
          setModal('voice-destination');
          notify(`I heard ${money(value)}. Choose which Kolo to put it into.`);
          return;
        }
        setSelected(destination);
        setAmount(String(value));
        setModal('drop');
        notify(`I've prepared a ${money(value)} deposit for ${destination.name}. Confirm it on screen.`);
        return;
      }
      notify('I can help prepare a deposit. Say an amount and, if you have more than one, the Kolo name.');
      return;
    }

    notify(`I heard “${raw}”. I can check your savings, create a Kolo, prepare a deposit, or prepare to open a Kolo.`);
  };

  const startVoice = () => {
    if (voiceState === 'listening') return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setVoiceState('unsupported'); notify('Voice recognition is not supported in this browser. Try Chrome on Android.'); return; }
    const rec = new SR();
    rec.lang = ({ en:'en-NG', pcm:'en-NG', yo:'yo-NG', ha:'ha-NG', ig:'ig-NG' })[language] || 'en-NG';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let finalTranscript = '';
    setVoiceText('');
    setVoiceState('listening');
    rec.onresult = e => {
      const phrase = Array.from(e.results).map(result => result[0].transcript).join(' ').trim();
      finalTranscript = phrase;
      setVoiceText(phrase);
    };
    rec.onerror = () => { setVoiceState('error'); notify('I could not catch that. Check microphone permission and try again.'); };
    rec.onend = () => {
      setVoiceState('heard');
      if (finalTranscript) executeVoiceCommand(finalTranscript);
    };
    try { rec.start(); } catch { setVoiceState('error'); notify('Voice input could not start. Please try again.'); }
  };
  if (!ready && !showWelcome) return <div className="loading-screen"><KoloBox/><span>Preparing your Kolo…</span></div>;

  return <main className={`app-shell theme-${theme}`}>
    <header className="topbar">
      <a className="brand" href="#" onClick={e => e.preventDefault()}><span className="brand-mark">K</span><span>kolo</span></a>
      <div className="top-actions">
        <button className="theme-toggle" onClick={() => setTheme(value => value === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>{theme === 'dark' ? '☼' : '◐'}</button><button className="language-pill" onClick={() => setShowLanguage(true)}>{languages.find(l => l.id === language)?.native || 'English'} <ChevronRight size={14}/></button>
        <button type="button" className="avatar" onClick={openProfile} aria-label="Open profile">{profilePhoto ? <img src={profilePhoto} alt="" /> : (profileName.trim()[0] || 'K').toUpperCase()}</button>
      </div>
    </header>

    {tab === 'profile' && <section className="profile-screen">
      <div className="profile-screen-heading">
        <p className="eyebrow">YOUR KOLO SPACE</p>
        <h1>{profileMode === 'edit' ? 'Create your profile' : 'My profile'}<span className="accent-period">.</span></h1>
        <p className="muted">{profileMode === 'edit' ? 'A few details to make Kolo feel like yours.' : 'Your details and personal Kolo preferences.'}</p><button type="button" className="profile-home-button" onClick={() => setTab('home')}><Home size={15}/> Back to Home</button>
      </div>
      <div className="profile-panel">
        {profileMode === 'edit' ? <>
          <form className="form-stack profile-form" onSubmit={e => {
            e.preventDefault();
            const value = profileDraft.trim();
            if (!value) { notify('Please enter your name first.'); return; }
            localStorage.setItem('kolo.profile.name', value);
            if (profilePhoto) localStorage.setItem('kolo.profile.photo', profilePhoto);
            else localStorage.removeItem('kolo.profile.photo');
            localStorage.setItem('kolo.profile.theme', theme);
            setProfileName(value);
            setProfileMode('view');
            setTab('home');
            notify('Your Kolo profile is saved. Welcome home.');
          }}>
            <div className="profile-setup-intro"><div className="profile-avatar-large">{profilePhoto ? <img src={profilePhoto} alt="Profile preview"/> : (profileDraft.trim()[0] || 'K').toUpperCase()}</div><div><h2>Let’s set up your profile</h2><p>Your name, look and language.</p></div></div>
            <label>Display name<input value={profileDraft} onChange={e => setProfileDraft(e.target.value)} placeholder="What should Kolo call you?" maxLength={40} required/></label>
            <label>Profile picture <span className="profile-optional">OPTIONAL</span><input className="profile-file-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { const file=e.target.files?.[0]; if(!file)return; if(file.size>1500000){notify('Please choose an image smaller than 1.5 MB.');e.target.value='';return;} const reader=new FileReader();reader.onload=()=>setProfilePhoto(String(reader.result||''));reader.readAsDataURL(file); }}/></label>
            <label>Preferred language<div className="choice-grid">{languages.map(l => <button type="button" className={language === l.id ? 'selected' : ''} key={l.id} onClick={() => chooseLanguage(l.id)}>{l.native}<small>{l.label}</small></button>)}</div></label>
            <label>App appearance<div className="choice-grid profile-theme-options"><button type="button" className={theme === 'dark' ? 'selected' : ''} onClick={() => setTheme('dark')}>Dark <small>Cinematic emerald</small></button><button type="button" className={theme === 'light' ? 'selected' : ''} onClick={() => setTheme('light')}>Light <small>Soft and bright</small></button></div></label>
            <button className="primary-button full-button" type="submit">Save profile <Check size={16}/></button>
          </form>
        </> : <>
          <div className="profile-view-top"><div className="profile-avatar-wrap"><div className="profile-avatar-large">{profilePhoto ? <img src={profilePhoto} alt="Your profile"/> : (profileName.trim()[0] || 'K').toUpperCase()}</div><label className="profile-photo-add" htmlFor="profile-photo-upload" aria-label="Change profile picture" title="Change profile picture"><Plus size={17}/></label><input id="profile-photo-upload" className="profile-photo-hidden-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { const file=e.target.files?.[0]; if(!file)return; if(file.size>1500000){notify('Please choose an image smaller than 1.5 MB.');e.target.value='';return;} const reader=new FileReader();reader.onload=()=>{const photo=String(reader.result||'');setProfilePhoto(photo);localStorage.setItem('kolo.profile.photo',photo);notify('Profile picture updated.');};reader.readAsDataURL(file);e.target.value=''; }}/></div><div><h2>{profileName || 'Your Kolo profile'}</h2><p>YOUR PERSONAL KOLO SPACE</p></div><button type="button" className="profile-edit-button" onClick={() => {setProfileDraft(profileName);setProfileMode('edit');}}>Edit details</button></div>
          <div className="profile-details-list">
            <div><span>Preferred language</span><strong>{languages.find(l => l.id === language)?.native || 'English'} · {languages.find(l => l.id === language)?.label || 'English'}</strong></div>
            <div><span>Appearance</span><strong>{theme === 'dark' ? 'Dark · Cinematic emerald' : 'Light · Soft and bright'}</strong></div>
            <div><span>Profile picture</span><strong>{profilePhoto ? 'Added' : 'Not added'}</strong></div>
          </div>
          <div className="profile-note"><Sparkles size={16}/><p>This is a local demo profile saved on this device. It is not yet a secure account and does not sync across devices.</p></div>
          <div className="profile-data-panel"><div><h3>Demo savings data</h3><p>Resetting clears this browser’s Kolo demo goals and activity only.</p></div><button type="button" className="profile-reset-button" onClick={() => {if(window.confirm('Clear all Kolo demo goals and activity saved in this browser? This cannot be undone.')){resetDemoData();setSelected(null);setBreakResult(null);notify('Demo savings have been cleared on this browser.');}}}>Reset demo savings</button></div>
        </>}
      </div>
    </section>}

    {tab !== 'profile' && <>
    <section className="welcome-row">
      <div><p className="eyebrow">{t.hello}{profileName ? `, ${profileName}` : ''} <span className="sun">✳</span></p><h1>{t.tagline}</h1><p className="muted">A little discipline today. A softer landing tomorrow.</p></div>
      <div className="demo-tag"><span className="live-dot"/>{t.demo}</div>
    </section>

    <section className="hero-grid">
      <div className="hero-copy">
        <p className="eyebrow">YOUR SAVING SPACE</p>
        <h2>{t.yourKolos}</h2>
        <p className="muted">{current ? `Saved in ${current.name}` : "Create a Kolo to begin saving"}</p>
        <div className="total-amount">{money(current?.saved ?? 0)}</div>
        <div className="hero-actions">
          <button className="primary-button" onClick={() => openDrop(current)} disabled={!current}><ArrowDownToLine size={17}/>{t.drop}</button>
          <button className="secondary-button" onClick={startCreate}><Plus size={17}/>{t.create}</button>
        </div>
        <div className="tiny-note"><span className="tiny-lock">✳</span> No spending wallet. Every Kolo has its own purpose.</div>
      </div>
      <div className="hero-art"><div className="cultural-backdrop" aria-hidden="true"/>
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
      <div className="card-actions"><button onClick={() => openDrop(k)}><ArrowDownToLine size={15}/>{t.drop}</button><button className="more-button" onClick={() => {setSelected(k);setBreakAmount('');setModal('break');}}>{t.break}</button></div>
    </article>)}</section> : <div className="empty-state"><div className="empty-symbol">◇</div><h3>{t.empty}</h3><p>{t.emptySub}</p><button className="primary-button" onClick={startCreate}><Plus size={17}/>{t.create}</button></div>}

    <section className="lower-grid">
      <div className="activity-panel">
        <div className="section-head compact-head"><div><p className="eyebrow">YOUR JOURNEY</p><h2>{t.activity}</h2></div><span className="activity-count">{activity.length} updates</span></div>
        <div className="activity-list">
          {activity.length ? activity.map(a => <div className="activity-row" key={a.id}><span className="activity-icon">{a.type === 'deposit' ? <ArrowDownToLine size={16}/> : a.type === 'withdrawal' ? <ArrowUpRight size={16}/> : <Check size={16}/>}</span><div className="activity-detail"><strong>{a.type === 'deposit' ? 'Money dropped in' : a.type === 'withdrawal' ? 'Money removed' : 'Kolo closed'}</strong><span>{a.label} · {new Date(a.createdAt).toLocaleString([], {dateStyle:'medium',timeStyle:'short'})}</span></div><b>{money(a.amount)}</b></div>) : <p className="muted">{t.noActivity}</p>}
        </div>
      </div>
      <aside className="voice-panel"><div className="voice-orbit"><Mic size={24}/></div><p className="eyebrow">SPEAK YOUR WAY</p><h2>{t.voice}</h2><p>{t.voiceHint}</p><button className={`voice-button voice-${voiceState}`} onClick={startVoice} disabled={voiceState === 'listening'}><Mic size={16}/>{voiceState === 'listening' ? 'Listening…' : voiceState === 'heard' ? 'Speak again' : 'Start speaking'}</button><div className={`voice-feedback ${voiceState}`} aria-live="polite">{voiceState === 'listening' ? 'I’m listening. Say what you want to do.' : voiceText ? `I heard: “${voiceText}”` : 'Try: “Save for school fees”, “Add 5000 to Rent”, or “Show my savings.”'}</div></aside>
    </section>

    <section className="coming-grid">
      <article className="coming-card ajo-card"><span className="coming-icon"><Users size={20}/></span><p className="eyebrow">COMMUNITY SAVING</p><h2>{t.circlesTitle}</h2><p>{t.circlesSub}</p><span className="coming-soon">COMING IN THE NEXT BUILD</span></article>
      <article className="coming-card spray-card"><span className="coming-icon"><Gift size={20}/></span><p className="eyebrow">GIVE WITH JOY</p><h2>{t.giftsTitle}</h2><p>{t.giftsSub}</p><span className="coming-soon">COMING IN THE NEXT BUILD</span></article>
    </section>



    {showWelcome && <div className="welcome-screen welcome-screen-minimal" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="welcome-minimal-brand"><span className="welcome-minimal-mark">K</span><span>kolo</span></div>
      <div className="welcome-minimal-content">
        <p className="welcome-minimal-eyebrow">MADE OF HOME. BUILT FOR TOMORROW.</p>
        <h1 id="welcome-title" className="welcome-animated-title" aria-label="Welcome to Kolo">
          <span className="welcome-word welcome-word-one">Welcome</span>
          <span className="welcome-word welcome-word-two">to</span>
          <span className="welcome-word welcome-word-three">Kolo<span className="welcome-title-period">.</span></span>
        </h1>
        <p className="welcome-minimal-subtitle">Little by little, it grows.</p>
        <button type="button" className="welcome-enter-button welcome-enter-minimal" onClick={() => {if(!language) chooseLanguage('en');sessionStorage.setItem('kolo.welcome.seen.session','yes');setShowWelcome(false);setShowLanguage(false);}}>Enter Kolo <ChevronRight size={19}/></button>
      </div>
      <span className="welcome-watermark" aria-hidden="true">KOLO</span>
      <div className="welcome-minimal-foot"><span>ROOTED IN CULTURE</span><span>MADE FOR TOMORROW</span></div>
    </div>}

    {showLanguage && !showWelcome && <div className="modal-backdrop"><section className="modal language-modal"><div className="language-kolo"><KoloBox compact/></div><p className="eyebrow">WELCOME TO KOLO</p><h2>{t.chooseLanguage}</h2><p className="muted">Pick the language that feels like home.</p><div className="language-options">{languages.map(l => <button key={l.id} className={language === l.id ? 'chosen' : ''} onClick={() => chooseLanguage(l.id)}><span>{l.native}</span><small>{l.label}</small>{language === l.id && <Check size={17}/>}</button>)}</div><button className="primary-button full-button" onClick={() => {if(!language) chooseLanguage('en');setShowLanguage(false);}}>{t.continue}<ChevronRight size={17}/></button></section></div>}

    {modal === 'voice-destination' && <Modal title="Choose a Kolo" onClose={() => {setModal('');setPendingVoiceAmount(null);}}><p className="muted modal-sub">Where should I prepare the {money(pendingVoiceAmount || 0)} deposit?</p><div className="choice-grid">{activeKolos.map(k => <button type="button" key={k.id} onClick={() => {setSelected(k);setAmount(pendingVoiceAmount ? String(pendingVoiceAmount) : '');setPendingVoiceAmount(null);setModal('drop');notify('Deposit prepared. Review and confirm it on screen.');}}>{k.name}</button>)}</div></Modal>}

    {modal === 'create' && <Modal title={t.newTitle} onClose={() => setModal('')}><p className="muted modal-sub">{t.newSub}</p><form onSubmit={saveKolo} className="form-stack"><label>{t.name}<input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. My first rent" required/></label><label>Choose a purpose<div className="choice-grid">{suggestions.map(s => <button type="button" className={category === s ? 'selected' : ''} onClick={() => {setCategory(s);if(!name) setName(s);}} key={s}>{s}</button>)}</div></label><label>{t.goal}<div className="money-input"><span>₦</span><input type="number" min="1" value={target} onChange={e => setTarget(e.target.value)} required/></div></label><button className="primary-button full-button" type="submit">{t.createNow}<ArrowUpRight size={17}/></button></form></Modal>}

    {modal === 'drop' && current && <Modal title={t.dropTitle} onClose={() => {setModal('');setTab('home');}}><p className="muted modal-sub">Destination: <strong>{current.name}</strong></p><div className="account-card" aria-label="Illustrative Kolo virtual account card">
      <div className="account-card-top"><span className="account-brand"><span className="account-brand-mark">K</span> kolo</span><span className="mock-stamp">DEMO ACCOUNT</span></div>
      <div className="account-card-mid"><span className="account-chip" aria-hidden="true"><i/><i/><i/><i/></span><Wifi size={22} className="account-contactless" aria-label="Contactless-style symbol"/></div>
      <span className="account-number-label">VIRTUAL ACCOUNT NUMBER</span>
      <strong className="account-number">0123 456 789</strong>
      <div className="account-meta"><span><small>ACCOUNT NAME</small><b>{t.accountName}</b></span><span className="account-provider"><small>PROVIDER</small><b>{t.bank}</b></span></div>
      <button type="button" className="account-copy" onClick={copyDemoAccount}><Copy size={14}/>{accountCopied ? 'Copied' : 'Copy account number'}</button>
      <span className="account-card-glow" aria-hidden="true"/>
    </div><p className="account-warning"><Sparkles size={15}/>{t.accountNote}</p><p className="demo-transfer-explainer">For this demo, enter the amount you are pretending to send from your bank. No real transfer will take place.</p><label className="amount-label">Demo transfer amount<div className="money-input"><span>₦</span><input type="number" min="1" inputMode="numeric" placeholder="Enter amount" value={amount} onChange={e => setAmount(e.target.value)} required/></div></label><button className={`primary-button full-button deposit-action-button ${busy ? 'is-processing' : ''}`} onClick={simulate} disabled={busy} aria-live="polite">{busy ? <><span className="processing-dots" aria-hidden="true"><i/><i/><i/></span><span>Processing deposit</span></> : <><ArrowDownToLine size={17}/>{t.simulate}</>}</button>{busy && <p className="deposit-processing-hint" role="status">Please wait while your demo deposit is being confirmed.</p>}</Modal>}

    {modal === 'deposit-success' && depositResult && <div className="modal-backdrop"><section className="modal deposit-success" role="dialog" aria-modal="true" aria-labelledby="deposit-success-title"><div className="deposit-success-icon" aria-hidden="true"><Check size={34}/></div><p className="eyebrow">DEMO DEPOSIT CONFIRMED</p><h2 id="deposit-success-title">It’s in your Kolo.</h2><p className="muted">Your simulated deposit was added to <strong>{depositResult.name}</strong>.</p><div className="deposit-success-amount">{money(depositResult.amount)}</div><p className="deposit-success-note">This is a prototype confirmation. No real money has moved.</p><button className="primary-button full-button" onClick={() => {setModal('');setDepositResult(null);setBoxState('idle');setTab('home');}}>Back to Kolo <ChevronRight size={17}/></button></section></div>}

    {modal === 'break' && current && <Modal title="Break Kolo" onClose={() => setModal('')}>
      <div className="break-preview"><KoloBox compact state="break"/><p><strong>{current.name}</strong> · {money(current.saved)} available</p></div>
      <p className="muted modal-sub">Enter how much you want to remove. A partial amount leaves this Kolo open; removing the full balance closes it.</p>
      <form className="form-stack break-destination-form" onSubmit={e => { e.preventDefault(); prepareBreak(); }}>
        <label>Amount to remove<input inputMode="decimal" type="number" min="1" max={current.saved} step="1" value={breakAmount} onChange={e => setBreakAmount(e.target.value)} placeholder="Enter amount" required/></label>
        <label>Destination bank<select value={breakDestination.bank} onChange={e => setBreakDestination(v => ({...v,bank:e.target.value}))}><option>Demo Bank</option><option>Community Demo Bank</option><option>Everyday Demo Bank</option></select></label>
        <label>Account number<input inputMode="numeric" autoComplete="off" maxLength={10} value={breakDestination.accountNumber} onChange={e => setBreakDestination(v => ({...v,accountNumber:e.target.value.replace(/[^0-9]/g,'').slice(0,10)}))} placeholder="Enter 10-digit demo number" required/></label>
        <label>Account holder name<input value={breakDestination.accountName} onChange={e => setBreakDestination(v => ({...v,accountName:e.target.value}))} placeholder="Enter recipient name" maxLength={60} required/></label>
        <p className="break-lookup-note"><Sparkles size={14}/> Demo account details only. Real account lookup will be connected after a secure, authorised payment integration is in place.</p>
        <button className="danger-button full-button" type="submit">Review destination <ChevronRight size={17}/></button>
      </form>
      <button className="plain-button full-button" onClick={() => setModal('')}>{t.cancel}</button>
    </Modal>}

    {modal === 'break-review' && breakResult && <Modal title="Confirm where it’s going" onClose={() => setModal('break')}>
      <div className="break-transfer-summary"><span>{breakResult.full ? 'KOLO TO BE CLOSED' : 'AMOUNT TO REMOVE'}</span><strong>{breakResult.name}</strong><b>{money(breakResult.amount)}</b>
      {breakResult.full ? <p>The full balance will be released and this Kolo will close.</p> : <p>{money(Math.max(0, Number(current?.saved || 0) - breakResult.amount))} will remain in this Kolo.</p>}<span>DEMO DESTINATION</span><strong>{breakResult.destination.accountName}</strong><p>{breakResult.destination.bank} · {breakResult.destination.accountNumber}</p></div>
      <p className="break-lookup-note"><Sparkles size={14}/> This is a demo transfer simulation. No bank has been contacted and no money will move.</p>
      <button className="danger-button full-button" onClick={doBreak} disabled={busy}>{busy ? 'Processing transfer…' : 'Confirm simulated transfer'}</button>
      <button className="plain-button full-button" onClick={() => setModal('break')}>Back to details</button>
    </Modal>}

    {modal === 'broken' && breakResult && <div className="modal-backdrop celebration-backdrop"><section className="modal break-success" role="dialog" aria-modal="true" aria-labelledby="break-success-title"><div className="celebration-burst" aria-hidden="true">✦　✧　✦</div><div className="success-emblem"><Check size={34}/></div><p className="eyebrow">DEMO TRANSFER COMPLETE</p><h2 id="break-success-title">{breakResult.full ? 'Your Kolo is open.' : 'Withdrawal complete.'}</h2><p className="muted">{breakResult.full ? <>The full balance from <strong>{breakResult.name}</strong> has been assigned to this demo destination:</> : <>Your partial withdrawal from <strong>{breakResult.name}</strong> has been assigned to this demo destination. Your Kolo remains open.</>}</p><div className="released-amount">{money(breakResult.amount)}</div><div className="break-receipt"><span>RECIPIENT</span><strong>{breakResult.destination.accountName}</strong><span>BANK</span><strong>{breakResult.destination.bank}</strong><span>ACCOUNT NUMBER</span><strong>{breakResult.destination.accountNumber}</strong><span>STATUS</span><strong className="break-receipt-status">SIMULATED · NO REAL TRANSFER</strong></div><p className="break-demo-note">This is a prototype receipt. No real money moved and no bank account was checked.</p><button className="primary-button full-button" onClick={() => {setModal('');setBreakResult(null);setBreakAmount('');setBreakDestination({bank:'Demo Bank',accountNumber:'',accountName:''});setBoxState('idle');}}>Back to my Kolos <ChevronRight size={17}/></button></section></div>}

    {toast && <div className="toast"><span className="toast-check"><Check size={15}/></span>{toast}<button onClick={() => setToast('')}><X size={15}/></button></div>}
    </>}

    <nav className="bottom-nav" aria-label="Main navigation">
      {[['home',Home,t.home],['circles',Users,t.circles],['gifts',Gift,t.gifts],['profile',UserRound,t.profile]].map(([id,Icon,label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => {if(id === 'profile') openProfile(); else {setTab(id); if(id !== 'home') notify(id === 'circles' ? t.circlesSub : t.giftsSub);}}}><Icon size={19}/><span>{label}</span></button>)}
    </nav>

    <footer className="footer"><span>kolo</span><span>Made with care, rooted in culture.</span><span>Prototype 0.1</span></footer>
  </main>;
}
