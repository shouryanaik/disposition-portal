export default function BulkBar({ count, onDuplicate, onDelete, onClear }) {
  if (count === 0) return null;

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 float-in">
      <div className="flex items-center gap-2 px-3 py-2 bg-[#111113] rounded-xl shadow-2xl shadow-black/25 border border-white/[0.08]">
        <span className="text-[12px] font-semibold text-white tabular px-1">{count} selected</span>
        <div className="w-px h-4 bg-white/10" />
        <button onClick={onDuplicate} className="px-2 py-1 text-[11px] font-medium text-[#ededef] bg-white/[0.08] hover:bg-white/[0.15] rounded-md transition-colors inline-flex items-center gap-1.5">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
          Duplicate
        </button>
        <div className="w-px h-4 bg-white/10" />
        <button onClick={onDelete} className="px-2 py-1 text-[11px] font-medium text-[#e5484d] hover:bg-[#e5484d]/15 rounded-md transition-colors">
          Delete
        </button>
        <button onClick={onClear} className="px-2 py-1 text-[11px] text-[#9898a0] hover:text-white rounded-md transition-colors">
          Clear
        </button>
      </div>
    </div>
  );
}
