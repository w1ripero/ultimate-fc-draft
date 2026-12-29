import { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { normalizePlayer } from '../lib/data';
import { download } from '../lib/squad';
import { Btn, Modal, SectionTitle, inputCls, labelCls } from '../components/ui';

/** Minimal CSV parser (quoted fields supported). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] as string;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (ch !== '\r') field += ch;
  }
  row.push(field); rows.push(row);
  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim() !== ''));
  if (!header) return [];
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

const FIELD_ALIASES: Record<string, string> = {
  name: 'n', player: 'n', overall: 'ovr', rating: 'ovr', position: 'pos',
  pace: 'pac', shooting: 'sho', passing: 'pas', dribbling: 'dri', defending: 'def', physical: 'phy',
  nation: 'nat', nationality: 'nat', league: 'lg', height: 'h', weakfoot: 'wf', skillmoves: 'sm',
};

function coerceRow(raw: Record<string, unknown>, index: number): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const key = FIELD_ALIASES[k.toLowerCase().replace(/[\s_-]/g, '')] ?? k;
    out[key] = v;
  }
  if (out.id == null || out.id === '') out.id = `custom-${index + 1}`;
  if (typeof out.alt === 'string') out.alt = out.alt.split(/[,\s|]+/).filter(Boolean);
  return out;
}

export default function Settings() {
  const { t, prefs, setPrefs, editions, edition, index, exportUserData, importUserData,
    addCustomEdition, resetAll, showToast, history, squads } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);
  const [importReport, setImportReport] = useState<string | null>(null);
  const [customName, setCustomName] = useState('custom');
  const userDataRef = useRef<HTMLInputElement>(null);
  const playersRef = useRef<HTMLInputElement>(null);

  const importPlayers = async (file: File) => {
    const text = await file.text();
    let rows: Record<string, unknown>[] = [];
    try {
      if (file.name.toLowerCase().endsWith('.csv')) rows = parseCsv(text);
      else {
        const json = JSON.parse(text) as unknown;
        rows = (Array.isArray(json) ? json : (json as { players?: unknown[] }).players ?? []) as Record<string, unknown>[];
      }
    } catch {
      setImportReport('Could not parse that file as CSV or JSON.');
      return;
    }
    const coerced = rows.map(coerceRow);
    const valid = coerced.filter((r) => normalizePlayer(r) !== null);
    const rejected = coerced.length - valid.length;
    const name = customName.trim().toLowerCase().replace(/\s+/g, '-') || 'custom';
    if (valid.length === 0) {
      setImportReport(`No valid players found (${rejected} rejected). Required per row: name (n) and overall (ovr).`);
      return;
    }
    addCustomEdition(name, valid);
    setImportReport(`Imported ${valid.length} players as edition "${name}" (${rejected} rejected). It is now the active edition everywhere.`);
    showToast(`Custom edition "${name}" ready`);
  };

  return (
    <div className="rise-in mx-auto max-w-3xl">
      <SectionTitle>{t('settingsData')}</SectionTitle>

      <section className="rounded-3xl border border-[#262e26] bg-[#121612] p-6">
        <h2 className="font-black">{t('language')}</h2>
        <div className="mt-3 flex gap-2" role="group" aria-label={t('language')}>
          <Btn variant={prefs.lang === 'en' ? 'primary' : 'ghost'} onClick={() => setPrefs({ lang: 'en' })}>English</Btn>
          <Btn variant={prefs.lang === 'fa' ? 'primary' : 'ghost'} onClick={() => setPrefs({ lang: 'fa' })}>فارسی (RTL)</Btn>
        </div>
        <h2 className="mt-6 font-black">Default {t('edition')}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {[...editions.values()].map((e) => (
            <Btn key={e.meta.edition} variant={edition === e.meta.edition ? 'primary' : 'ghost'}
              onClick={() => setPrefs({ edition: e.meta.edition })}>
              {e.meta.edition.toUpperCase()}{e.meta.custom ? ' (custom)' : ''}
            </Btn>
          ))}
          {editions.size === 0 && <p className="text-sm text-[#9aa79c]">{t('noData')}</p>}
        </div>
      </section>

      <section className="mt-4 rounded-3xl border border-[#262e26] bg-[#121612] p-6">
        <h2 className="font-black">{t('database')}</h2>
        {[...editions.values()].map((e) => (
          <dl key={e.meta.edition} className="mt-4 space-y-1.5 border-b border-[#20271f] pb-4 text-sm last:border-0">
            <div className="flex justify-between"><dt className="text-[#9aa79c]">Edition</dt><dd className="font-bold uppercase">{e.meta.edition}{e.meta.season ? ` · ${e.meta.season}` : ''}</dd></div>
            <div className="flex justify-between"><dt className="text-[#9aa79c]">Players</dt><dd className="font-bold">{e.players.length.toLocaleString()}</dd></div>
            {e.meta.source && <div className="flex justify-between gap-4"><dt className="text-[#9aa79c]">Source</dt>
              <dd className="text-end font-bold">{e.meta.sourceUrl
                ? <a className="text-[#22e07a] underline" href={e.meta.sourceUrl} target="_blank" rel="noreferrer">{e.meta.source}</a>
                : e.meta.source}</dd></div>}
            {e.meta.license && <div className="flex justify-between"><dt className="text-[#9aa79c]">License</dt><dd className="font-bold">{e.meta.license}</dd></div>}
            {e.meta.snapshot && <div className="flex justify-between"><dt className="text-[#9aa79c]">Snapshot</dt><dd className="font-bold">{e.meta.snapshot}</dd></div>}
          </dl>
        ))}
        {editions.size === 0 && <p className="mt-2 text-sm text-[#9aa79c]">No edition files loaded{index ? '' : ' (index.json not found)'}.</p>}
        <p className="mt-3 text-xs leading-relaxed text-[#9aa79c]">
          Card tiers (Gold/Silver/Bronze/Rare) are derived from overall rating — the dataset has no card-type field.
          Chemistry is a documented approximation, not the official EA formula.
        </p>
      </section>

      <section className="mt-4 rounded-3xl border border-[#262e26] bg-[#121612] p-6">
        <h2 className="font-black">Import players (CSV / JSON)</h2>
        <p className="mt-1 text-sm text-[#9aa79c]">
          Stored in your browser as a custom edition, usable in draft, builder, explorer, compare and simulator.
          Columns: id, n/name, ovr/overall, pos, alt, pac, sho, pas, dri, def, phy, wf, sm, foot, h, nat, club, lg, age, gen, wr.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div>
            <label className={labelCls} htmlFor="custom-name">Edition name</label>
            <input id="custom-name" className={`${inputCls} w-44`} value={customName} onChange={(e) => setCustomName(e.target.value)} />
          </div>
          <Btn icon="upload" onClick={() => playersRef.current?.click()}>Choose CSV/JSON file</Btn>
          <input ref={playersRef} type="file" accept=".csv,.json,text/csv,application/json" className="hidden" aria-label="Import players file"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importPlayers(f); e.target.value = ''; }} />
        </div>
        {importReport && <p className="mt-3 rounded-xl bg-[#181d18] px-4 py-3 text-sm font-semibold" role="status">{importReport}</p>}
      </section>

      <section className="mt-4 rounded-3xl border border-[#262e26] bg-[#121612] p-6">
        <h2 className="font-black">Your data</h2>
        <p className="mt-1 text-sm text-[#9aa79c]">
          {history.length} drafts in history · {squads.length} saved squads · preferences, challenge records and custom editions.
          Everything lives in your browser (IndexedDB) — export to back it up or move devices.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn icon="download" onClick={() => download('ultimate-fc-user-data.json', exportUserData())}>Export all user data</Btn>
          <Btn icon="upload" onClick={() => userDataRef.current?.click()}>Import user data</Btn>
          <input ref={userDataRef} type="file" accept=".json,application/json" className="hidden" aria-label="Import user data JSON"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              showToast(importUserData(await f.text()) ? 'User data imported' : 'Import failed — not an ULTIMATE FC export');
            }} />
          <Btn variant="danger" icon="trash" onClick={() => setConfirmReset(true)}>Reset all data</Btn>
        </div>
      </section>

      {confirmReset && (
        <Modal title="Reset all data?" onClose={() => setConfirmReset(false)}>
          <p className="text-sm text-[#9aa79c]">Draft progress, history, saved squads, challenge records, preferences and custom editions will be deleted from this browser.</p>
          <div className="mt-5 flex gap-2">
            <Btn variant="danger" onClick={async () => { await resetAll(); setConfirmReset(false); showToast('All data reset'); }}>Yes, reset everything</Btn>
            <Btn onClick={() => setConfirmReset(false)}>Cancel</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
