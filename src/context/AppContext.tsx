import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ChallengeRecords, DraftState, EditionData, HistoryEntry, Prefs, SavedSquad } from '../types';
import { loadEditions, editionFromJson, type IndexInfo } from '../lib/data';
import { KEYS, storageGet, storageSet, storageRemove } from '../lib/storage';
import { t as translate, type I18nKey, type Lang } from '../lib/i18n';
import { uid } from '../lib/rng';

interface CustomEditionJson { meta: { edition: string; season?: string }; players: unknown[] }

interface AppState {
  loading: boolean;
  editions: Map<string, EditionData>;
  index: IndexInfo | null;
  edition: string;
  data: EditionData | null;
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  lang: Lang;
  t: (key: I18nKey) => string;
  draft: DraftState | null;
  setDraft: (d: DraftState | null) => void;
  history: HistoryEntry[];
  addHistory: (h: HistoryEntry) => void;
  setHistory: (h: HistoryEntry[]) => void;
  squads: SavedSquad[];
  setSquads: (s: SavedSquad[]) => void;
  challengeRecords: ChallengeRecords;
  recordChallenge: (id: string, rating: number, chem: number) => void;
  compareIds: string[];
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
  addCustomEdition: (name: string, players: unknown[]) => void;
  customEditionNames: string[];
  resetAll: () => Promise<void>;
  exportUserData: () => string;
  importUserData: (json: string) => boolean;
  builderPrefill: { playerId: string; nonce: number } | null;
  sendToBuilder: (playerId: string) => void;
}

const Ctx = createContext<AppState | null>(null);

export const useApp = (): AppState => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp outside provider');
  return ctx;
};

const DEFAULT_PREFS: Prefs = { lang: 'en', edition: '', difficulty: 'standard', formationId: '433' };

export function AppProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [editions, setEditions] = useState<Map<string, EditionData>>(new Map());
  const [index, setIndex] = useState<IndexInfo | null>(null);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [draft, setDraftState] = useState<DraftState | null>(null);
  const [history, setHistoryState] = useState<HistoryEntry[]>([]);
  const [squads, setSquadsState] = useState<SavedSquad[]>([]);
  const [challengeRecords, setChallengeRecords] = useState<ChallengeRecords>({});
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [customRaw, setCustomRaw] = useState<CustomEditionJson[]>([]);
  const [builderPrefill, setBuilderPrefill] = useState<AppState['builderPrefill']>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [loaded, savedPrefs, savedDraft, savedHistory, savedSquads, savedRecords, savedCustom] = await Promise.all([
        loadEditions(),
        storageGet<Prefs>(KEYS.prefs, DEFAULT_PREFS),
        storageGet<DraftState | null>(KEYS.draftProgress, null),
        storageGet<HistoryEntry[]>(KEYS.draftHistory, []),
        storageGet<SavedSquad[]>(KEYS.savedSquads, []),
        storageGet<ChallengeRecords>(KEYS.challengeRecords, {}),
        storageGet<CustomEditionJson[]>(KEYS.customEditions, []),
      ]);
      if (!alive) return;
      const merged = new Map(loaded.editions);
      for (const c of Array.isArray(savedCustom) ? savedCustom : []) {
        const ed = editionFromJson({ edition: c.meta.edition, season: c.meta.season, source: 'User import', players: c.players }, c.meta.edition);
        if (ed) { ed.meta.custom = true; merged.set(ed.meta.edition, ed); }
      }
      setEditions(merged);
      setIndex(loaded.index);
      setCustomRaw(Array.isArray(savedCustom) ? savedCustom : []);
      const p = { ...DEFAULT_PREFS, ...(savedPrefs ?? {}) };
      if (!p.edition || !merged.has(p.edition)) {
        // Prefer the newest FC edition (index order), e.g. "FC 26" over "FC 25".
        p.edition = [...merged.keys()].find((k) => /26/.test(k)) ?? ([...merged.keys()][0] ?? '');
      }
      setPrefsState(p);
      setDraftState(savedDraft && Array.isArray(savedDraft.slots) ? savedDraft : null);
      setHistoryState(Array.isArray(savedHistory) ? savedHistory : []);
      setSquadsState(Array.isArray(savedSquads) ? savedSquads : []);
      setChallengeRecords(savedRecords && typeof savedRecords === 'object' ? savedRecords : {});
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    document.documentElement.lang = prefs.lang;
    document.documentElement.dir = prefs.lang === 'fa' ? 'rtl' : 'ltr';
  }, [prefs.lang]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const setPrefs = useCallback((patch: Partial<Prefs>) => {
    setPrefsState((prev) => {
      const next = { ...prev, ...patch };
      void storageSet(KEYS.prefs, next);
      return next;
    });
  }, []);

  const setDraft = useCallback((d: DraftState | null) => {
    setDraftState(d);
    if (d) void storageSet(KEYS.draftProgress, d);
    else void storageRemove(KEYS.draftProgress);
  }, []);

  const setHistory = useCallback((h: HistoryEntry[]) => {
    setHistoryState(h);
    void storageSet(KEYS.draftHistory, h);
  }, []);

  const addHistory = useCallback((entry: HistoryEntry) => {
    setHistoryState((prev) => {
      if (prev.some((x) => x.id === entry.id)) return prev;
      const next = [entry, ...prev].slice(0, 200);
      void storageSet(KEYS.draftHistory, next);
      return next;
    });
  }, []);

  const setSquads = useCallback((s: SavedSquad[]) => {
    setSquadsState(s);
    void storageSet(KEYS.savedSquads, s);
  }, []);

  const recordChallenge = useCallback((id: string, rating: number, chem: number) => {
    setChallengeRecords((prev) => {
      const old = prev[id];
      const next = {
        ...prev,
        [id]: {
          completions: (old?.completions ?? 0) + 1,
          bestRating: Math.max(old?.bestRating ?? 0, rating),
          bestChem: Math.max(old?.bestChem ?? 0, chem),
          lastAt: Date.now(),
        },
      };
      void storageSet(KEYS.challengeRecords, next);
      return next;
    });
  }, []);

  const toggleCompare = useCallback((id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) { showToast('Compare holds up to 4 players'); return prev; }
      return [...prev, id];
    });
  }, [showToast]);

  const addCustomEdition = useCallback((name: string, players: unknown[]) => {
    const ed = editionFromJson({ edition: name, source: 'User import', players }, name);
    if (!ed) return;
    ed.meta.custom = true;
    setEditions((prev) => new Map(prev).set(name, ed));
    setCustomRaw((prev) => {
      const next = [...prev.filter((c) => c.meta.edition !== name), { meta: { edition: name }, players }];
      void storageSet(KEYS.customEditions, next);
      return next;
    });
    setPrefs({ edition: name });
  }, [setPrefs]);

  const resetAll = useCallback(async () => {
    for (const key of Object.values(KEYS)) await storageRemove(key);
    setDraftState(null); setHistoryState([]); setSquadsState([]);
    setChallengeRecords({}); setCustomRaw([]);
    setEditions((prev) => new Map([...prev].filter(([, v]) => !v.meta.custom)));
    setPrefsState((prev) => ({ ...DEFAULT_PREFS, lang: prev.lang, edition: prev.edition }));
  }, []);

  const exportUserData = useCallback((): string => JSON.stringify({
    app: 'ultimate-fc', version: 1, exportedAt: new Date().toISOString(),
    prefs, draftProgress: draft, draftHistory: history, savedSquads: squads,
    challengeRecords, customEditions: customRaw,
  }, null, 2), [prefs, draft, history, squads, challengeRecords, customRaw]);

  const importUserData = useCallback((json: string): boolean => {
    try {
      const obj = JSON.parse(json) as Record<string, unknown>;
      if (obj.app !== 'ultimate-fc') return false;
      if (obj.prefs) setPrefs(obj.prefs as Partial<Prefs>);
      if (Array.isArray(obj.draftHistory)) setHistory(obj.draftHistory as HistoryEntry[]);
      if (Array.isArray(obj.savedSquads)) setSquads(obj.savedSquads as SavedSquad[]);
      if (obj.challengeRecords && typeof obj.challengeRecords === 'object') {
        setChallengeRecords(obj.challengeRecords as ChallengeRecords);
        void storageSet(KEYS.challengeRecords, obj.challengeRecords);
      }
      if (obj.draftProgress) setDraft(obj.draftProgress as DraftState);
      if (Array.isArray(obj.customEditions)) {
        for (const c of obj.customEditions as CustomEditionJson[]) {
          if (c?.meta?.edition && Array.isArray(c.players)) addCustomEdition(c.meta.edition, c.players);
        }
      }
      return true;
    } catch { return false; }
  }, [setPrefs, setHistory, setSquads, setDraft, addCustomEdition]);

  const value = useMemo<AppState>(() => ({
    loading, editions, index,
    edition: prefs.edition,
    data: editions.get(prefs.edition) ?? null,
    prefs, setPrefs, lang: prefs.lang,
    t: (key) => translate(prefs.lang, key),
    draft, setDraft, history, addHistory, setHistory,
    squads, setSquads, challengeRecords, recordChallenge,
    compareIds, toggleCompare, clearCompare: () => setCompareIds([]),
    toast, showToast, addCustomEdition,
    customEditionNames: customRaw.map((c) => c.meta.edition),
    resetAll, exportUserData, importUserData,
    builderPrefill,
    sendToBuilder: (playerId) => setBuilderPrefill({ playerId, nonce: Date.now() + Math.random() }),
  }), [loading, editions, index, prefs, setPrefs, draft, setDraft, history, addHistory, setHistory,
    squads, setSquads, challengeRecords, recordChallenge, compareIds, toggleCompare, toast,
    showToast, addCustomEdition, customRaw, resetAll, exportUserData, importUserData, builderPrefill]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export { uid };
