import { useState, useEffect, useRef } from 'react';

export default function CompareModal({ open, versions, onCompare, onClose }) {
  const [baseId, setBaseId] = useState('');
  const [targetId, setTargetId] = useState('');
  const overlayRef = useRef(null);

  useEffect(() => {
    if (open && versions.length >= 2) {
      setBaseId(versions[versions.length - 2].id);
      setTargetId(versions[versions.length - 1].id);
    }
  }, [open, versions]);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    if (open) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center overlay-in"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="bg-white rounded-xl shadow-2xl shadow-black/10 w-[400px] overflow-hidden modal-in border border-[#e8e8ec]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#e8e8ec]">
          <span className="text-[13px] font-semibold text-[#1c2024]">Compare Versions</span>
          <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded text-[#8b8d98] hover:text-[#1c2024] hover:bg-[#f0f0f3] transition-colors">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <label className="block text-[11px] font-medium text-[#8b8d98] mb-1 uppercase tracking-wider">Base (older)</label>
            <select value={baseId} onChange={e => setBaseId(e.target.value)} className="w-full px-3 py-2 border border-[#e8e8ec] rounded-lg text-[13px] focus:border-[#5b5bd6] focus:ring-1 focus:ring-[#5b5bd6]/10 outline-none transition-all bg-[#f9f9fb] hover:bg-white">
              {versions.map(v => (
                <option key={v.id} value={v.id}>
                  v{v.number} — {v.status === 'active' ? 'Active' : v.status === 'draft' ? 'Draft' : `Inactive ${v.publishedAt}`}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-center py-0.5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#d0d0d5" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#8b8d98] mb-1 uppercase tracking-wider">Target (newer)</label>
            <select value={targetId} onChange={e => setTargetId(e.target.value)} className="w-full px-3 py-2 border border-[#e8e8ec] rounded-lg text-[13px] focus:border-[#5b5bd6] focus:ring-1 focus:ring-[#5b5bd6]/10 outline-none transition-all bg-[#f9f9fb] hover:bg-white">
              {versions.map(v => (
                <option key={v.id} value={v.id}>
                  v{v.number} — {v.status === 'active' ? 'Active' : v.status === 'draft' ? 'Draft' : `Inactive ${v.publishedAt}`}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-1.5 px-5 py-3 border-t border-[#e8e8ec] bg-[#f9f9fb]">
          <button onClick={onClose} className="px-3 py-1.5 text-[12px] font-medium text-[#60646c] hover:bg-[#f0f0f3] rounded-md transition-colors">Cancel</button>
          <button
            onClick={() => { if (baseId !== targetId) onCompare(baseId, targetId); }}
            disabled={baseId === targetId}
            className="px-3 py-1.5 text-[12px] font-medium text-white bg-[#5b5bd6] rounded-md hover:bg-[#4f46e5] transition-colors disabled:opacity-30 disabled:pointer-events-none"
          >
            Compare
          </button>
        </div>
      </div>
    </div>
  );
}
