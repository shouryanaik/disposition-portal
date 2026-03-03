import { useState, useEffect, useRef } from 'react';

export default function PublishModal({ open, version, issueCount, onPublish, onClose }) {
  const [note, setNote] = useState('');
  const overlayRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) { setNote(''); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [open]);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    if (open) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open || !version) return null;

  const blocked = issueCount > 0;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center overlay-in"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="bg-white rounded-xl shadow-2xl shadow-black/10 w-[420px] overflow-hidden modal-in border border-[#e8e8ec]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#e8e8ec]">
          <span className="text-[13px] font-semibold text-[#1c2024]">Publish v{version.number}</span>
          <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded text-[#8b8d98] hover:text-[#1c2024] hover:bg-[#f0f0f3] transition-colors">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div className="p-5 space-y-4">
          {blocked && (
            <div className="flex items-start gap-2.5 px-3 py-2.5 bg-[#fff5f5] border border-[#e5484d]/15 rounded-lg">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#e5484d" strokeWidth="2" className="mt-0.5 shrink-0"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <div>
                <div className="text-[12px] font-semibold text-[#cd2b31]">{issueCount} blocking issue{issueCount > 1 ? 's' : ''}</div>
                <div className="text-[11px] text-[#cd2b31]/70 mt-0.5">Resolve all issues before publishing.</div>
              </div>
            </div>
          )}

          <div>
            <div className="text-[12px] text-[#60646c] leading-relaxed">
              This will make <strong className="text-[#1c2024]">v{version.number}</strong> the active disposition set.
              The current active version will be moved to inactive.
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#8b8d98] mb-1.5 uppercase tracking-wider">Publish note</label>
            <textarea
              ref={inputRef}
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="What changed and why..."
              rows={3}
              className="w-full px-3 py-2 border border-[#e8e8ec] rounded-lg text-[13px] focus:border-[#5b5bd6] focus:ring-1 focus:ring-[#5b5bd6]/10 outline-none transition-all bg-[#f9f9fb] hover:bg-white resize-none placeholder:text-[#c0c0c8]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-1.5 px-5 py-3 border-t border-[#e8e8ec] bg-[#f9f9fb]">
          <button onClick={onClose} className="px-3 py-1.5 text-[12px] font-medium text-[#60646c] hover:bg-[#f0f0f3] rounded-md transition-colors">
            Cancel
          </button>
          <button
            onClick={() => onPublish(note)}
            disabled={blocked}
            className="px-3 py-1.5 text-[12px] font-medium text-white bg-[#30a46c] rounded-md hover:bg-[#2b9a66] transition-colors disabled:opacity-30 disabled:pointer-events-none"
          >
            Publish
          </button>
        </div>
      </div>
    </div>
  );
}
