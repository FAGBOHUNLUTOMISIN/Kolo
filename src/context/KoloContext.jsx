import React, { createContext, useContext, useEffect, useState } from 'react';
import { fetchKolos, createKolo as createKoloService, recordDeposit, recordWithdrawal, breakKolo as breakKoloService, resetDemoData as resetDemoDataService } from '../services/koloService';

const KoloContext = createContext(null);
export function KoloProvider({ children }) {
  const [data, setData] = useState({ kolos: [], activity: [] });
  const [language, setLanguage] = useState(localStorage.getItem('kolo.language') || '');
  const [ready, setReady] = useState(false);

  useEffect(() => { fetchKolos().then(setData).finally(() => setReady(true)); }, []);
  const chooseLanguage = (value) => { localStorage.setItem('kolo.language', value); setLanguage(value); };
  const createKolo = async (input) => { const next = await createKoloService(input); setData(next); return next.created; };
  const deposit = async (id, amount) => setData(await recordDeposit(id, amount));
  const withdraw = async (id, amount) => setData(await recordWithdrawal(id, amount));
  const breakKolo = async (id) => setData(await breakKoloService(id));
  const resetDemoData = () => setData(resetDemoDataService());

  return <KoloContext.Provider value={{ ...data, language, chooseLanguage, createKolo, deposit, withdraw, breakKolo, resetDemoData, ready }}>
    {children}
  </KoloContext.Provider>;
}
export const useKolo = () => useContext(KoloContext);
