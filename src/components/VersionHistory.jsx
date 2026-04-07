import { useEffect, useRef } from 'react';

export default function VersionHistory({ open, versions, onSelect, onClose }) {
  const overlayRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    if (open) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  const reversed = [...versions].reverse();

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-40 bg-black/40 flex justify-end overlay-in"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="w-[360px] bg-white h-full shadow-2xl shadow-black/10 drawer-slide flex flex-col border-l border-[#e8e8ec]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#e8e8ec]">
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60646c" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span className="text-[13px] font-semibold text-[#1c2024]">Version History</span>
            <span className="text-[11px] text-[#8b8d98] tabular">{versions.length}</span>
          </div>
          <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded text-[#8b8d98] hover:text-[#1c2024] hover:bg-[#f0f0f3] transition-colors">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div className="flex-1 overflow-auto p-3 space-y-2">
          {reversed.map((v) => {
            const statusCfg = {
              active: { label: 'Active', cls: 'text-[#18794e] bg-[#ddf3e4]', border: 'border-[#30a46c]/20' },
              draft: { label: 'Draft', cls: 'text-[#ad7700] bg-[#fff0c0]', border: 'border-[#e5a000]/20' },
              published: { label: 'Inactive', cls: 'text-[#60646c] bg-[#f0f0f3]', border: 'border-[#e8e8ec]' },
            };
            const s = statusCfg[v.status];
            return (
              <div
                key={v.id}
                role="button"
                tabIndex={0}
                onClick={() => { onSelect(v.id); onClose(); }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(v.id); onClose(); } }}
                className={`px-3.5 py-3 rounded-lg border ${s.border} cursor-pointer transition-colors hover:bg-[#f8f8fa] outline-none focus-visible:ring-2 focus-visible:ring-[#5b5bd6]/40`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-[#1c2024] tabular">v{v.number}</span>
                  <span className={`px-1.5 py-px rounded text-[10px] font-semibold ${s.cls}`}>{s.label}</span>
                </div>
                <div className="text-[11px] text-[#60646c] mt-1.5 space-y-0.5">
                  {v.status === 'draft' && v.updatedAt && <div>Last updated {v.updatedAt}</div>}
                  {v.publishedAt && <div>Published {v.publishedAt}</div>}
                  <div>{v.author}</div>
                </div>
                {v.note && <div className="text-[11px] text-[#60646c] mt-1.5 leading-relaxed"><span className="font-medium text-[#1c2024]">Note:</span> {v.note}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
