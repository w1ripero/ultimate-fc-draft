import { useEffect, useMemo, useRef, useState } from 'react';
import type { Difficulty, DraftState, Player } from '../types';
import { useApp } from '../context/AppContext';
import { FORMATIONS, getFormation } from '../lib/formations';
import { DIFFICULTY_BANDS, changeFormation, draftChoices, draftComplete, newDraft, nextEmptySlot } from '../lib/draft';
import { getChallenge } from '../lib/challenges';
import { randomSeed, rngFromString } from '../lib/rng';
import { squadSummary } from '../lib/squad';
import Pitch, { MiniPitch } from '../components/Pitch';
import PlayerCard from '../components/PlayerCard';
import PlayerDetail from '../components/PlayerDetail';
import { Btn, EmptyState, Modal, SectionTitle, inputCls, labelCls } from '../components/ui';
import Icon from '../components/Icon';
import Results from './Results';
import { go } from './Home';

function parseHashParams(): { challenge: string | null; param: string | null } {
  const q = location.hash.split('?')[1] ?? '';
  const params = new URLSearchParams(q);
  return { challenge: params.get('challenge'), param: params.get('param') };
}

export default function Draft() {
  const { t, data, edition, editions, setPrefs, prefs, draft, setDraft, addHistory, recordChallenge, showToast } = useApp();
  const [formationId, setFormationId] = useState(prefs.formationId);
  const [difficulty, setDifficulty] = useState<Difficulty>(prefs.difficulty);
  const [seed, setSeed] = useState(randomSeed());
  const [hashParams] = useState(parseHashParams);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [inspect, setInspect] = useState<Player | null>(null);
  const [slotMenu, setSlotMenu] = useState<number | null>(null);
  const [placingUnassigned, setPlacingUnassigned] = useState<string | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const savedRef = useRef<string | null>(null);

  // If arriving with a challenge while another draft is in progress, keep the
  // in-progress draft (resume wins); the setup screen shows the challenge.
  const challenge = getChallenge(draft?.challengeId ?? hashParams.challenge);
  const mystery = difficulty === 'mystery' || challenge?.mystery === true
    || draft?.difficulty === 'mystery';

  const xiIds = draft ? draft.slots.slice(0, 11).map((s) => s.playerId) : [];
  const slotPositions = draft ? draft.slots.slice(0, 11).map((s) => s.pos) : undefined;
  const summary = useMemo(
    () => (draft ? squadSummary(data, draft.formationId, xiIds, slotPositions) : null),
    [data, draft, xiIds.join(','), slotPositions?.join(',')], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const complete = draft ? draftComplete(draft) : false;
  const filled = draft ? draft.slots.filter((s) => s.playerId).length : 0;
  const currentSlot = draft && !complete
    ? (activeSlot !== null && draft.slots[activeSlot]?.playerId === null ? activeSlot : nextEmptySlot(draft))
    : null;
  const choices = useMemo(
    () => (draft && data && currentSlot !== null ? draftChoices(draft, currentSlot, data.players, data.byId) : []),
    [draft, data, currentSlot],
  );

  // Auto-save to history + challenge records exactly once on completion.
  useEffect(() => {
    if (!draft || !complete || !summary) return;
    if (savedRef.current === draft.id) return;
    savedRef.current = draft.id;
    const finishedAt = draft.finishedAt ?? Date.now();
    if (!draft.finishedAt) setDraft({ ...draft, finishedAt });
    addHistory({
      id: draft.id, edition: draft.edition, formationId: draft.formationId,
      difficulty: draft.difficulty, challengeId: draft.challengeId, seed: draft.seed,
      playerIds: xiIds, benchIds: draft.slots.slice(11).map((s) => s.playerId),
      captainId: draft.captainId, rating: summary.rating, chem: summary.chem.total,
      durationMs: finishedAt - draft.startedAt, completedAt: finishedAt,
    });
    if (draft.challengeId) recordChallenge(draft.challengeId, summary.rating, summary.chem.total);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete, draft?.id]);

  if (!data) {
    return <EmptyState title="Player database not loaded" body={t('noData')}
      action={<Btn variant="primary" onClick={() => go('#/settings')}>{t('settingsData')}</Btn>} />;
  }

  const start = () => {
    const state = newDraft({
      edition, formationId, difficulty,
      challengeId: hashParams.challenge, challengeParam: hashParams.param,
      seed: seed.trim() || randomSeed(),
    });
    setPrefs({ formationId, difficulty });
    savedRef.current = null;
    setActiveSlot(null);
    setDraft(state);
  };

  if (!draft) {
    return (
      <div className="rise-in">
        <SectionTitle sub="Five choices per slot. XI, then 7 subs and 5 reserves. Progress auto-saves after every pick.">
          {t('startDraft')}
        </SectionTitle>
        {challenge && (
          <div className="mb-5 rounded-2xl border border-[#d4af37]/50 bg-[#1d1808] px-5 py-4">
            <div className="flex items-center gap-2 font-black text-[#f5e3a8]"><Icon name="trophy" size={18} /> {challenge.name}</div>
            <p className="mt-1 text-sm text-[#d8cfae]">{challenge.desc}{hashParams.param ? ` — ${hashParams.param}` : ''}</p>
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <span className={labelCls}>{t('formation')}</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {FORMATIONS.map((f) => (
                <button key={f.id} type="button" onClick={() => setFormationId(f.id)} aria-pressed={formationId === f.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-start transition ${
                    formationId === f.id ? 'border-[#22e07a] bg-[#22e07a]/10' : 'border-[#262e26] bg-[#121612] hover:border-[#3d4d3d]'}`}>
                  <MiniPitch formation={f} />
                  <span className="font-extrabold">{f.name}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-5">
            <div>
              <span className={labelCls}>{t('edition')}</span>
              <div className="flex flex-wrap gap-2">
                {[...editions.values()].map((e) => (
                  <button key={e.meta.edition} type="button" onClick={() => setPrefs({ edition: e.meta.edition })}
                    aria-pressed={edition === e.meta.edition}
                    className={`rounded-xl px-4 py-2.5 text-sm font-extrabold uppercase ${edition === e.meta.edition ? 'bg-[#22e07a] text-[#06130b]' : 'bg-[#181d18]'}`}>
                    {e.meta.edition}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className={labelCls}>{t('difficulty')}</span>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(DIFFICULTY_BANDS) as Difficulty[]).map((d) => (
                  <button key={d} type="button" onClick={() => setDifficulty(d)} aria-pressed={difficulty === d}
                    className={`rounded-2xl border p-3 text-start ${difficulty === d ? 'border-[#22e07a] bg-[#22e07a]/10' : 'border-[#262e26] bg-[#121612]'}`}>
                    <div className="font-extrabold">{DIFFICULTY_BANDS[d].label}</div>
                    <div className="mt-0.5 text-xs text-[#9aa79c]">{DIFFICULTY_BANDS[d].desc}</div>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="draft-seed">{t('seed')} (reproducible)</label>
              <div className="flex gap-2">
                <input id="draft-seed" className={inputCls} value={seed} onChange={(e) => setSeed(e.target.value.toUpperCase())} maxLength={24} />
                <Btn icon="dice" ariaLabel="Random seed" onClick={() => setSeed(randomSeed())} />
              </div>
              <p className="mt-1.5 text-xs text-[#9aa79c]">Same seed + same picks = same choices. Share a seed to challenge a friend.</p>
            </div>
            <Btn variant="primary" icon="play" className="w-full py-3.5 text-base" onClick={start}>
              {t('startDraft')} · {getFormation(formationId).name}
            </Btn>
          </div>
        </div>
      </div>
    );
  }

  const update = (next: DraftState) => setDraft(next);

  const pick = (player: Player) => {
    if (currentSlot === null) return;
    const slots = draft.slots.map((s, i) => (i === currentSlot ? { ...s, playerId: player.id } : s));
    setActiveSlot(null);
    update({ ...draft, slots });
  };

  const slotClick = (i: number) => {
    const slot = draft.slots[i] as DraftState['slots'][number];
    if (placingUnassigned && slot.playerId === null) {
      const slots = draft.slots.map((s, k) => (k === i ? { ...s, playerId: placingUnassigned } : s));
      update({ ...draft, slots, unassigned: draft.unassigned.filter((id) => id !== placingUnassigned) });
      setPlacingUnassigned(null);
      return;
    }
    if (slot.playerId) setSlotMenu(i);
    else setActiveSlot(i);
  };

  const replaceSlot = (i: number) => {
    const slots = draft.slots.map((s, k) => (k === i ? { ...s, playerId: null } : s));
    update({ ...draft, slots, attempts: { ...draft.attempts, [i]: (draft.attempts[i] ?? 0) + 1 }, finishedAt: null });
    savedRef.current = null;
    setSlotMenu(null);
    setActiveSlot(i);
  };

  const autoPick = () => {
    let state = draft;
    for (let guard = 0; guard < 30; guard++) {
      const slot = nextEmptySlot(state);
      if (slot === null) break;
      const opts = draftChoices(state, slot, data.players, data.byId);
      if (opts.length === 0) break;
      const rng = rngFromString(`${state.seed}:auto:${slot}`);
      const choice = opts[Math.floor(rng() * opts.length)] as Player;
      state = { ...state, slots: state.slots.map((s, i) => (i === slot ? { ...s, playerId: choice.id } : s)) };
    }
    setActiveSlot(null);
    update(state);
    showToast('Remaining slots auto-picked');
  };

  const onFormationChange = (fid: string) => {
    const next = changeFormation(draft, fid, data.byId);
    const displaced = next.unassigned.length - draft.unassigned.length;
    update(next);
    showToast(displaced > 0 ? `${displaced} player(s) displaced — re-place them below` : 'Formation changed, everyone kept');
  };

  const menuPlayer = slotMenu !== null ? data.byId.get(draft.slots[slotMenu]?.playerId ?? '') : undefined;
  const phaseLabel = currentSlot === null ? 'Complete'
    : currentSlot < 11 ? `Starting XI · ${draft.slots[currentSlot]?.pos}`
    : currentSlot < 18 ? `${t('bench')} · ${draft.slots[currentSlot]?.pos}`
    : `${t('reserves')} · ${draft.slots[currentSlot]?.pos}`;

  if (complete && summary) {
    return (
      <div>
        <SectionTitle sub={`${edition.toUpperCase()} · ${getFormation(draft.formationId).name} · saved to your draft history`}>
          {t('results')}
        </SectionTitle>
        {challenge?.targetChem != null && (
          <div className={`mb-4 rounded-2xl border px-5 py-3 font-bold ${summary.chem.total >= challenge.targetChem
            ? 'border-[#22e07a]/60 bg-[#22e07a]/10 text-[#a7f3c9]' : 'border-[#5a2a22] bg-[#2a1512] text-[#ffb4a2]'}`}>
            {challenge.name}: {summary.chem.total}/33 chemistry — target {challenge.targetChem} {summary.chem.total >= challenge.targetChem ? 'reached' : 'not reached'}
          </div>
        )}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <label className="text-sm font-bold text-[#9aa79c]" htmlFor="captain-select">{t('captain')}</label>
          <select id="captain-select" className="rounded-xl border border-[#262e26] bg-[#0e120e] px-3 py-2 text-sm"
            value={draft.captainId ?? ''} onChange={(e) => update({ ...draft, captainId: e.target.value || null })}>
            <option value="">Select captain…</option>
            {draft.slots.map((s) => {
              const p = s.playerId ? data.byId.get(s.playerId) : undefined;
              return p ? <option key={p.id} value={p.id}>{p.n} ({p.ovr})</option> : null;
            })}
          </select>
        </div>
        <Results data={data} edition={draft.edition} formationId={draft.formationId}
          ids={xiIds} benchIds={draft.slots.slice(11).map((s) => s.playerId)}
          captainId={draft.captainId} slotPositions={slotPositions}
          meta={{ difficulty: DIFFICULTY_BANDS[draft.difficulty].label, seed: draft.seed,
            challenge: challenge?.name ?? null,
            durationMs: (draft.finishedAt ?? Date.now()) - draft.startedAt, title: 'ULTIMATE FC Draft' }}
          actions={(
            <>
              <Btn variant="primary" icon="refresh" onClick={() => { setDraft(null); savedRef.current = null; }}>New Draft</Btn>
              <Btn icon="sim" onClick={() => go('#/simulator')}>{t('simulator')}</Btn>
            </>
          )} />
      </div>
    );
  }

  return (
    <div className="rise-in">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-black tracking-tight">{t('draft')}</h1>
        <span className="rounded-full bg-[#181d18] px-3 py-1 text-xs font-extrabold">{filled}/23 picked</span>
        <span className="rounded-full bg-[#181d18] px-3 py-1 text-xs font-extrabold">{t('rating')} {summary?.rating ?? 0}</span>
        <span className="rounded-full bg-[#181d18] px-3 py-1 text-xs font-extrabold">{t('chemistry')} {summary?.chem.total ?? 0}/33</span>
        <span className="rounded-full bg-[#181d18] px-3 py-1 text-xs font-extrabold">{t('seed')} {draft.seed}</span>
        <span className="rounded-full bg-[#181d18] px-3 py-1 text-xs font-extrabold uppercase">{draft.edition} · {DIFFICULTY_BANDS[draft.difficulty].label}</span>
        <div className="ms-auto flex gap-2">
          <Btn icon="dice" onClick={autoPick}>Auto-pick rest</Btn>
          <Btn variant="danger" icon="trash" onClick={() => setConfirmAbandon(true)}>Abandon</Btn>
        </div>
      </div>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-[#1a201a]" role="progressbar" aria-valuenow={filled} aria-valuemin={0} aria-valuemax={23}>
        <div className="h-full bg-[#22e07a] transition-all" style={{ width: `${(filled / 23) * 100}%` }} />
      </div>
      {challenge && (
        <div className="mb-4 rounded-2xl border border-[#d4af37]/50 bg-[#1d1808] px-5 py-3">
          <span className="font-black text-[#f5e3a8]">{challenge.name}</span>
          <span className="text-sm text-[#d8cfae]"> — {challenge.desc}{draft.challengeParam ? ` (${draft.challengeParam})` : ''}</span>
          {challenge.targetChem != null && <span className="ms-2 font-extrabold text-[#f5e3a8]">Live: {summary?.chem.total ?? 0}/33 · target {challenge.targetChem}</span>}
          {draft.forcedSwap && <span className="ms-2 text-sm text-[#d8cfae]">Forced swap: slots {draft.forcedSwap[0] + 1} ↔ {draft.forcedSwap[1] + 1}</span>}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <Pitch formation={getFormation(draft.formationId)}
            players={summary?.xi ?? []} slotPositions={slotPositions}
            chem={summary?.chem.perPlayer} captainId={draft.captainId}
            activeSlot={currentSlot !== null && currentSlot < 11 ? currentSlot : null}
            onSlotClick={slotClick} hidden={false} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="text-xs font-bold uppercase tracking-widest text-[#9aa79c]" htmlFor="mid-formation">
              Change formation
            </label>
            <select id="mid-formation" className="rounded-xl border border-[#262e26] bg-[#0e120e] px-3 py-2 text-sm"
              value={draft.formationId} onChange={(e) => onFormationChange(e.target.value)}>
              {FORMATIONS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <span className="text-xs text-[#9aa79c]">Compatible players are kept; displaced players wait below.</span>
          </div>

          {draft.unassigned.length > 0 && (
            <div className="mt-4 rounded-2xl border border-[#d4af37]/40 bg-[#171408] p-4">
              <div className="text-sm font-extrabold text-[#f5e3a8]">Unassigned players</div>
              <p className="mt-1 text-xs text-[#d8cfae]">Select a player, then tap an empty slot to place them — or discard them back to the pool.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {draft.unassigned.map((id) => {
                  const p = data.byId.get(id);
                  if (!p) return null;
                  return (
                    <span key={id} className="flex items-center gap-1">
                      <button type="button" onClick={() => setPlacingUnassigned(placingUnassigned === id ? null : id)}
                        aria-pressed={placingUnassigned === id}
                        className={`rounded-xl px-3 py-2 text-sm font-bold ${placingUnassigned === id ? 'bg-[#22e07a] text-[#06130b]' : 'bg-[#181d18]'}`}>
                        {p.n} · {p.ovr} {p.pos}
                      </button>
                      <Btn ariaLabel={`Discard ${p.n}`} icon="x" className="px-2 py-2"
                        onClick={() => update({ ...draft, unassigned: draft.unassigned.filter((x) => x !== id) })} />
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {(['bench', 'reserve'] as const).map((kind) => (
            <div key={kind} className="mt-5">
              <h2 className="mb-2 text-sm font-extrabold uppercase tracking-widest text-[#9aa79c]">
                {kind === 'bench' ? t('bench') : t('reserves')}
              </h2>
              <div className="flex gap-2 overflow-x-auto pb-1 scroll-thin">
                {draft.slots.map((slot, i) => {
                  if (slot.kind !== kind) return null;
                  const p = slot.playerId ? data.byId.get(slot.playerId) : undefined;
                  return p ? (
                    <button key={i} type="button" onClick={() => slotClick(i)} className="shrink-0 rounded-2xl text-start"
                      aria-label={`${slot.pos}: ${p.n}`}>
                      <PlayerCard player={p} size="sm" captain={draft.captainId === p.id} selected={currentSlot === i} />
                    </button>
                  ) : (
                    <button key={i} type="button" onClick={() => slotClick(i)}
                      className={`flex h-[196px] w-[118px] shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-dashed text-sm font-black ${
                        currentSlot === i ? 'animate-pulse border-[#22e07a] text-[#22e07a]' : 'border-[#2e382e] text-[#9aa79c]'}`}>
                      {slot.pos}<span className="mt-1 text-[10px] font-bold">{currentSlot === i ? 'PICK NOW' : 'Empty'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div>
          <h2 className="text-lg font-black">{t('pickPlayer')}</h2>
          <p className="mb-3 text-sm text-[#9aa79c]">{phaseLabel}{mystery ? ' · ratings hidden until picked' : ''} · tap a card to pick, eye to inspect</p>
          {choices.length === 0 ? (
            <EmptyState title="No eligible players" body="No players in this edition fit this slot under the current rules. Try changing formation or abandoning the draft."
              action={<Btn onClick={autoPick}>Auto-pick rest</Btn>} />
          ) : (
            <div className="flex flex-wrap gap-3">
              {choices.map((p) => (
                <div key={p.id} className="relative">
                  <PlayerCard player={p} size="md" hidden={mystery} onClick={() => pick(p)} />
                  <button type="button" aria-label={`Inspect ${p.n}`} onClick={() => setInspect(p)}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-[#22e07a] p-1.5 text-[#06130b] shadow-lg hover:scale-110">
                    <Icon name="eye" size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <p className="mt-4 text-xs leading-relaxed text-[#9aa79c]">{t('chemNote')}</p>
        </div>
      </div>

      {inspect && (
        <PlayerDetail player={inspect} hidden={mystery} onClose={() => setInspect(null)}
          actions={choices.some((c) => c.id === inspect.id) ? [{ label: `Pick ${inspect.n}`, onClick: () => { pick(inspect); setInspect(null); } }] : undefined} />
      )}

      {slotMenu !== null && menuPlayer && (
        <Modal title={`${menuPlayer.n} · ${draft.slots[slotMenu]?.pos}`} onClose={() => setSlotMenu(null)}>
          <div className="flex justify-center"><PlayerCard player={menuPlayer} size="md" captain={draft.captainId === menuPlayer.id} /></div>
          <div className="mt-5 grid gap-2">
            <Btn icon="eye" onClick={() => { setInspect(menuPlayer); setSlotMenu(null); }}>Inspect full attributes</Btn>
            <Btn icon="crown" onClick={() => { update({ ...draft, captainId: menuPlayer.id }); setSlotMenu(null); showToast(`${menuPlayer.n} is captain`); }}>
              Make captain
            </Btn>
            <Btn icon="refresh" onClick={() => replaceSlot(slotMenu)}>Replace — re-pick this slot</Btn>
            <Btn variant="danger" icon="trash" onClick={() => replaceSlot(slotMenu)}>{t('remove')} from squad</Btn>
          </div>
        </Modal>
      )}

      {confirmAbandon && (
        <Modal title="Abandon this draft?" onClose={() => setConfirmAbandon(false)}>
          <p className="text-sm text-[#9aa79c]">Your {filled} picks will be lost. Completed drafts in history are not affected.</p>
          <div className="mt-5 flex gap-2">
            <Btn variant="danger" onClick={() => { setDraft(null); setConfirmAbandon(false); }}>Yes, abandon</Btn>
            <Btn onClick={() => setConfirmAbandon(false)}>Keep drafting</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
