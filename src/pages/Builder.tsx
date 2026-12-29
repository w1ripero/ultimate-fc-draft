import { useEffect, useMemo, useRef, useState } from 'react';
import type { Player, SavedSquad } from '../types';
import { useApp } from '../context/AppContext';
import { FORMATIONS, getFormation } from '../lib/formations';
import { bestXI, randomXI, squadSummary, download } from '../lib/squad';
import { randomSeed, uid } from '../lib/rng';
import Pitch from '../components/Pitch';
import PlayerSearch from '../components/PlayerSearch';
import PlayerDetail from '../components/PlayerDetail';
import { Btn, EmptyState, Modal, SectionTitle, inputCls } from '../components/ui';
import { ShareButtons } from './Results';
import { go } from './Home';

export default function Builder() {
  const { t, data, edition, squads, setSquads, showToast, builderPrefill } = useApp();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [searchSlot, setSearchSlot] = useState<number | null>(null);
  const [swapFrom, setSwapFrom] = useState<number | null>(null);
  const [inspect, setInspect] = useState<Player | null>(null);
  const [slotMenu, setSlotMenu] = useState<number | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const prefillNonce = useRef(0);

  const squad = squads.find((s) => s.id === activeId) ?? squads[0] ?? null;
  const summary = useMemo(
    () => (squad ? squadSummary(data, squad.formationId, squad.slots) : null),
    [data, squad],
  );

  const createSquad = (slots?: (string | null)[]): SavedSquad => {
    const s: SavedSquad = {
      id: uid(), name: `Squad ${squads.length + 1}`, edition,
      formationId: '433', slots: slots ?? Array(11).fill(null),
      captainId: null, updatedAt: Date.now(),
    };
    setSquads([...squads, s]);
    setActiveId(s.id);
    return s;
  };

  // Player sent from Players explorer: place into first fitting empty slot.
  useEffect(() => {
    if (!builderPrefill || !data || builderPrefill.nonce === prefillNonce.current) return;
    prefillNonce.current = builderPrefill.nonce;
    const player = data.byId.get(builderPrefill.playerId);
    if (!player) return;
    const target = squad ?? createSquad();
    const formation = getFormation(target.formationId);
    const idx = formation.slots.findIndex((slot, i) =>
      target.slots[i] === null && [player.pos, ...player.alt].includes(slot.pos));
    const slots = [...target.slots];
    if (idx >= 0) slots[idx] = player.id;
    else {
      const empty = slots.indexOf(null);
      if (empty >= 0) slots[empty] = player.id;
      else { showToast('Squad is full — remove a player first'); return; }
    }
    setSquads(squads.map((s) => (s.id === target.id ? { ...s, slots, updatedAt: Date.now() } : s)));
    showToast(`${player.n} added to ${target.name}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [builderPrefill]);

  if (!data) {
    return <EmptyState title="Player database not loaded" body={t('noData')}
      action={<Btn variant="primary" onClick={() => go('#/settings')}>{t('settingsData')}</Btn>} />;
  }

  const updateSquad = (patch: Partial<SavedSquad>) => {
    if (!squad) return;
    setSquads(squads.map((s) => (s.id === squad.id ? { ...s, ...patch, updatedAt: Date.now() } : s)));
  };

  const slotClick = (i: number) => {
    if (!squad) return;
    if (swapFrom !== null) {
      if (swapFrom !== i) {
        const slots = [...squad.slots];
        const tmp = slots[swapFrom] ?? null;
        slots[swapFrom] = slots[i] ?? null;
        slots[i] = tmp;
        updateSquad({ slots });
        showToast('Slots swapped');
      }
      setSwapFrom(null);
      return;
    }
    if (squad.slots[i]) setSlotMenu(i);
    else setSearchSlot(i);
  };

  const importSquad = async (file: File) => {
    try {
      const obj = JSON.parse(await file.text()) as Partial<SavedSquad>;
      if (!Array.isArray(obj.slots)) throw new Error('bad');
      const s: SavedSquad = {
        id: uid(), name: typeof obj.name === 'string' ? obj.name : 'Imported squad',
        edition: typeof obj.edition === 'string' ? obj.edition : edition,
        formationId: typeof obj.formationId === 'string' ? obj.formationId : '433',
        slots: [...obj.slots.slice(0, 11), ...Array(11).fill(null)].slice(0, 11) as (string | null)[],
        captainId: obj.captainId ?? null, updatedAt: Date.now(),
      };
      setSquads([...squads, s]);
      setActiveId(s.id);
      showToast(`Imported "${s.name}"`);
    } catch { showToast('Import failed — not a valid squad JSON'); }
  };

  const menuPlayer = slotMenu !== null && squad?.slots[slotMenu] ? data.byId.get(squad.slots[slotMenu] as string) : undefined;

  return (
    <div className="rise-in">
      <SectionTitle sub="Click an empty slot to search the full database. Click a filled slot to replace, swap or captain.">
        {t('builder')}
      </SectionTitle>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {squads.map((s) => (
          <button key={s.id} type="button" onClick={() => setActiveId(s.id)} aria-pressed={squad?.id === s.id}
            className={`rounded-xl px-3.5 py-2 text-sm font-extrabold ${squad?.id === s.id ? 'bg-[#22e07a] text-[#06130b]' : 'bg-[#181d18]'}`}>
            {s.name}
          </button>
        ))}
        <Btn icon="plus" onClick={() => createSquad()}>New squad</Btn>
        <Btn icon="upload" onClick={() => importRef.current?.click()}>Import JSON</Btn>
        <input ref={importRef} type="file" accept=".json,application/json" className="hidden" aria-label="Import squad JSON"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void importSquad(f); e.target.value = ''; }} />
      </div>

      {!squad || !summary ? (
        <EmptyState title="No saved squads yet" body="Create a squad and build your XI with live rating and chemistry."
          action={<Btn variant="primary" icon="plus" onClick={() => createSquad()}>Create squad</Btn>} />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <input className={`${inputCls} max-w-[220px] font-bold`} value={squad.name} aria-label="Squad name"
              onChange={(e) => updateSquad({ name: e.target.value })} />
            <select className="rounded-xl border border-[#262e26] bg-[#0e120e] px-3 py-2.5 text-sm" value={squad.formationId}
              aria-label={t('formation')} onChange={(e) => updateSquad({ formationId: e.target.value })}>
              {FORMATIONS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <span className="rounded-full bg-[#181d18] px-3 py-1.5 text-sm font-extrabold">{t('rating')} {summary.rating}</span>
            <span className="rounded-full bg-[#181d18] px-3 py-1.5 text-sm font-extrabold">{t('chemistry')} {summary.chem.total}/33</span>
            <span className="rounded-full bg-[#181d18] px-3 py-1.5 text-sm font-bold text-[#9aa79c]">{summary.filled}/11</span>
          </div>
          {swapFrom !== null && (
            <div className="mb-3 rounded-xl border border-[#22e07a]/50 bg-[#22e07a]/10 px-4 py-2.5 text-sm font-bold">
              Swapping {getFormation(squad.formationId).slots[swapFrom]?.pos} — click another slot to swap, or the same slot to cancel.
            </div>
          )}
          <Pitch formation={getFormation(squad.formationId)} players={summary.xi}
            chem={summary.chem.perPlayer} captainId={squad.captainId}
            selectedSlot={swapFrom} onSlotClick={slotClick} />
          <p className="mt-2 text-xs text-[#9aa79c]">{t('chemNote')}</p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Btn icon="star" onClick={() => { updateSquad({ slots: bestXI(data, squad.formationId) }); showToast('Best XI by rating filled'); }}>
              Auto-fill best XI
            </Btn>
            <Btn icon="dice" onClick={() => { updateSquad({ slots: randomXI(data, squad.formationId, randomSeed()) }); showToast('Random XI filled'); }}>
              Random fill
            </Btn>
            <Btn icon="copy" onClick={() => {
              const copySquad: SavedSquad = { ...squad, id: uid(), name: `${squad.name} copy`, updatedAt: Date.now() };
              setSquads([...squads, copySquad]); setActiveId(copySquad.id); showToast('Squad duplicated');
            }}>Duplicate</Btn>
            <Btn icon="download" onClick={() => download(`${squad.name.replace(/\s+/g, '-').toLowerCase()}.json`, JSON.stringify(squad, null, 2))}>
              Export JSON
            </Btn>
            <Btn icon="trash" onClick={() => updateSquad({ slots: Array(11).fill(null), captainId: null })}>{t('clear')}</Btn>
            <Btn variant="danger" icon="trash" onClick={() => {
              setSquads(squads.filter((s) => s.id !== squad.id));
              setActiveId(null); showToast('Squad deleted');
            }}>Delete squad</Btn>
          </div>
          <div className="mt-3">
            <ShareButtons edition={edition} formationId={squad.formationId} ids={squad.slots}
              captainId={squad.captainId} title={squad.name} rating={summary.rating}
              chem={summary.chem.total} positions={summary.positions} xi={summary.xi} />
          </div>
        </>
      )}

      {searchSlot !== null && squad && (
        <Modal title={`Add ${getFormation(squad.formationId).slots[searchSlot]?.pos}`} onClose={() => setSearchSlot(null)} wide>
          <PlayerSearch data={data} position={getFormation(squad.formationId).slots[searchSlot]?.pos}
            excludeIds={new Set(squad.slots.filter(Boolean) as string[])}
            onPick={(p) => {
              const slots = [...squad.slots];
              slots[searchSlot] = p.id;
              updateSquad({ slots });
              setSearchSlot(null);
              showToast(`${p.n} added`);
            }} />
        </Modal>
      )}

      {slotMenu !== null && menuPlayer && squad && (
        <Modal title={`${menuPlayer.n} · ${getFormation(squad.formationId).slots[slotMenu]?.pos}`} onClose={() => setSlotMenu(null)}>
          <div className="grid gap-2">
            <Btn icon="eye" onClick={() => { setInspect(menuPlayer); setSlotMenu(null); }}>Inspect</Btn>
            <Btn icon="search" onClick={() => { setSearchSlot(slotMenu); setSlotMenu(null); }}>Replace with another player</Btn>
            <Btn icon="swap" onClick={() => { setSwapFrom(slotMenu); setSlotMenu(null); }}>Swap with another slot</Btn>
            <Btn icon="crown" onClick={() => { updateSquad({ captainId: menuPlayer.id }); setSlotMenu(null); showToast(`${menuPlayer.n} is captain`); }}>
              Make captain
            </Btn>
            <Btn variant="danger" icon="trash" onClick={() => {
              const slots = [...squad.slots];
              slots[slotMenu] = null;
              updateSquad({ slots, captainId: squad.captainId === menuPlayer.id ? null : squad.captainId });
              setSlotMenu(null);
            }}>{t('remove')}</Btn>
          </div>
        </Modal>
      )}

      {inspect && <PlayerDetail player={inspect} onClose={() => setInspect(null)} />}
    </div>
  );
}
