import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getFormation } from '../lib/formations';
import { getChallenge } from '../lib/challenges';
import { encodeSquad } from '../lib/share';
import { fmtDuration } from '../lib/squad';
import { Btn, EmptyState, Modal, SectionTitle, Stat } from '../components/ui';
import { go } from './Home';

export default function History() {
  const { t, history, setHistory, showToast } = useApp();
  const [confirmClear, setConfirmClear] = useState(false);
  const avg = (fn: (h: typeof history[number]) => number) =>
    history.length ? Math.round(history.reduce((a, h) => a + fn(h), 0) / history.length) : 0;

  return (
    <div className="rise-in">
      <SectionTitle sub="Every completed draft is saved here automatically.">{t('draftHistory')}</SectionTitle>
      {history.length === 0 ? (
        <EmptyState title="No drafts yet" body="Complete your first draft and it will be recorded here with rating, chemistry and seed."
          action={<Btn variant="primary" icon="draft" onClick={() => go('#/draft')}>{t('startDraft')}</Btn>} />
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Drafts" value={history.length} />
            <Stat label="Avg rating" value={avg((h) => h.rating)} />
            <Stat label="Avg chem" value={`${avg((h) => h.chem)}/33`} />
            <Stat label="Best rating" value={Math.max(...history.map((h) => h.rating))} accent />
          </div>
          <ul className="space-y-2">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#262e26] bg-[#121612] px-4 py-3">
                <span className="text-2xl font-black text-[#22e07a]">{h.rating}</span>
                <span className="font-extrabold">{h.chem}/33 chem</span>
                <span className="text-sm text-[#9aa79c]">
                  {getFormation(h.formationId).name} · {h.edition.toUpperCase()} · {h.difficulty}
                  {h.challengeId ? ` · ${getChallenge(h.challengeId)?.name ?? h.challengeId}` : ''}
                </span>
                <span className="text-xs text-[#9aa79c]">Seed {h.seed} · {fmtDuration(h.durationMs)} · {new Date(h.completedAt).toLocaleString()}</span>
                <span className="ms-auto flex gap-2">
                  <Btn icon="eye" onClick={() => go(`#/squad/${encodeSquad({ e: h.edition, f: h.formationId, p: h.playerIds, b: h.benchIds, c: h.captainId, n: 'Draft XI' })}`)}>
                    View
                  </Btn>
                  <Btn variant="danger" icon="trash" ariaLabel="Delete this draft"
                    onClick={() => { setHistory(history.filter((x) => x.id !== h.id)); showToast('Draft deleted'); }} />
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5">
            <Btn variant="danger" icon="trash" onClick={() => setConfirmClear(true)}>Clear all history</Btn>
          </div>
        </>
      )}
      {confirmClear && (
        <Modal title="Clear all draft history?" onClose={() => setConfirmClear(false)}>
          <p className="text-sm text-[#9aa79c]">This deletes {history.length} completed draft records. Saved squads are not affected.</p>
          <div className="mt-5 flex gap-2">
            <Btn variant="danger" onClick={() => { setHistory([]); setConfirmClear(false); showToast('History cleared'); }}>Yes, clear</Btn>
            <Btn onClick={() => setConfirmClear(false)}>Cancel</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
