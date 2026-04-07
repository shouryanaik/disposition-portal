export default function VersionBanner({ version, mode, hasDraft, onAction }) {
  if (!version) {
    return (
      <div className="px-5 py-2.5 bg-[#f9f9fb] border-b border-[#e8e8ec] flex items-center justify-between">
        <span className="text-[13px] text-[#8b8d98]">No versions yet</span>
        <Btn onClick={() => onAction('createDraft')} primary>Create version</Btn>
      </div>
    );
  }

  const statusConfig = {
    active: { dot: 'bg-[#30a46c]', label: 'Active', cls: 'text-[#30a46c] bg-[#ddf3e4]' },
    draft: { dot: 'bg-[#e5a000]', label: 'Draft', cls: 'text-[#ad7700] bg-[#fff0c0]' },
    published: { dot: 'bg-[#8b8d98]', label: 'Inactive', cls: 'text-[#60646c] bg-[#f0f0f3]' },
  };
  const s = statusConfig[version.status];
  const isDraft = version.status === 'draft';
  const isActive = version.status === 'active';

  if (mode === 'diff') {
    return (
      <div className="px-5 py-2 bg-[#f9f9fb] border-b border-[#e8e8ec] flex items-center justify-between fade-in">
        <div className="flex items-center gap-2.5">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5b5bd6" strokeWidth="2"><path d="M16 3h5v5"/><path d="M21 3l-7 7"/><path d="M8 21H3v-5"/><path d="M3 21l7-7"/></svg>
          <span className="text-[13px] font-medium text-[#1c2024]">Comparing versions</span>
        </div>
        <Btn onClick={() => onAction('exitDiff')} ghost>Exit</Btn>
      </div>
    );
  }

  return (
    <div className={`px-5 py-2 border-b flex items-center justify-between ${
      isDraft ? 'bg-[#fffbe5]/60 border-[#e5a000]/20'
        : isActive ? 'bg-[#f0faf4] border-[#30a46c]/15'
        : 'bg-[#f9f9fb] border-[#e8e8ec]'
    }`}>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[#1c2024] tabular">v{version.number}</span>
          <span className={`inline-flex items-center gap-1 px-1.5 py-px rounded text-[10px] font-semibold ${s.cls}`}>
            <span className={`w-[5px] h-[5px] rounded-full ${s.dot}`} />
            {s.label}
          </span>
        </div>
        <span className="text-[12px] text-[#8b8d98]">
          {isDraft && version.updatedAt && `Last updated ${version.updatedAt} · `}
          {version.publishedAt && `Published ${version.publishedAt} · `}{version.author}
        </span>
      </div>
      <div className="flex items-center gap-1">
        {isDraft && (
          <>
            <Btn onClick={() => onAction('save')} primary>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
              Save
            </Btn>
            <Btn onClick={() => onAction('compareActive')} ghost>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 3h5v5"/><path d="M21 3l-7 7"/><path d="M8 21H3v-5"/><path d="M3 21l7-7"/></svg>
              Compare
            </Btn>
            <Btn onClick={() => onAction('publish')} success>Publish</Btn>
            <Sep />
            <Btn onClick={() => onAction('discard')} danger>Discard</Btn>
          </>
        )}
        {!isDraft && (
          <>
            <Btn onClick={() => onAction('clone')} primary disabled={hasDraft}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
              {hasDraft ? 'Draft exists' : 'Clone as draft'}
            </Btn>
            {version.status === 'published' && (
              <>
                <Sep />
                <Btn onClick={() => onAction('backToActive')} ghost>Back to active</Btn>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Sep() {
  return <div className="w-px h-4 bg-[#e8e8ec] mx-0.5" />;
}

function Btn({ children, onClick, primary, success, danger, ghost, disabled }) {
  const base = 'px-2.5 py-[5px] text-[12px] font-medium rounded-md transition-all duration-100 whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer';
  const variant = primary
    ? 'bg-[#5b5bd6] text-white hover:bg-[#4f46e5]'
    : success
    ? 'bg-[#30a46c] text-white hover:bg-[#2b9a66]'
    : danger
    ? 'text-[#e5484d] hover:bg-[#ffe5e5]'
    : 'text-[#60646c] hover:bg-[#f0f0f3]';
  const dis = disabled ? 'opacity-35 pointer-events-none' : '';
  return <button onClick={onClick} disabled={disabled} className={`${base} ${variant} ${dis}`}>{children}</button>;
}
