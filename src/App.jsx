import { useState, useCallback, useMemo } from 'react';
import { createInitialData, genUid, today, nowFormatted, validateRows, TICKET_GROUPS } from './data/dispositions';
import VersionBanner from './components/VersionBanner';
import DispositionTable from './components/DispositionTable';
import BulkBar from './components/BulkBar';
import DiffView from './components/DiffView';
import VersionHistory from './components/VersionHistory';
import CompareModal from './components/CompareModal';
import PublishModal from './components/PublishModal';
import { useToast } from './components/Toast';

function SkeletonBar({ w = 'w-full', h = 'h-3' }) {
  return <div className={`${w} ${h} rounded bg-[#e8e8ec] skeleton-pulse`} />;
}

function TableSkeleton() {
  const cols = 6;
  const rows = 12;
  return (
    <>
      <div className="px-5 py-2.5 bg-[#f9f9fb] border-b border-[#e8e8ec] shrink-0 flex items-center gap-3">
        <SkeletonBar w="w-24" h="h-3" />
        <SkeletonBar w="w-16" h="h-3" />
        <div className="ml-auto"><SkeletonBar w="w-20" h="h-3" /></div>
      </div>
      <div className="px-4 py-2 border-b border-[#e8e8ec] bg-[#f9f9fb] shrink-0">
        <SkeletonBar w="w-48" h="h-6" />
      </div>
      <div className="flex-1 bg-white border-t border-[#e8e8ec] overflow-hidden">
        <table className="disposition-table w-full" style={{ tableLayout: 'fixed' }}>
          <thead>
            <tr>
              {Array.from({ length: cols }).map((_, i) => (
                <th key={i}><SkeletonBar w={i === 0 ? 'w-6' : 'w-16'} h="h-2.5" /></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, r) => (
              <tr key={r}>
                {Array.from({ length: cols }).map((_, c) => (
                  <td key={c}>
                    <div className="cell-pad">
                      <SkeletonBar w={c === 0 ? 'w-5' : c === 5 ? 'w-full' : ['w-16', 'w-24', 'w-32', 'w-20'][c % 4]} />
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-[#e8e8ec] px-3 py-2 flex items-center justify-between shrink-0 bg-white">
        <SkeletonBar w="w-16" h="h-3" />
        <SkeletonBar w="w-12" h="h-3" />
      </div>
    </>
  );
}

function DiscardModal({ open, version, onConfirm, onClose }) {
  if (!open || !version) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center overlay-in" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white rounded-xl shadow-2xl shadow-black/10 w-[380px] overflow-hidden modal-in border border-[#e8e8ec]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#e8e8ec]">
          <span className="text-[13px] font-semibold text-[#1c2024]">Discard draft</span>
          <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded text-[#8b8d98] hover:text-[#1c2024] hover:bg-[#f0f0f3] transition-colors">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div className="p-5">
          <div className="text-[12px] text-[#60646c] leading-relaxed">
            This will permanently delete <strong className="text-[#1c2024]">v{version.number}</strong> and all its changes. This cannot be undone.
          </div>
        </div>
        <div className="flex justify-end gap-1.5 px-5 py-3 border-t border-[#e8e8ec] bg-[#f9f9fb]">
          <button onClick={onClose} className="px-3 py-1.5 text-[12px] font-medium text-[#60646c] hover:bg-[#f0f0f3] rounded-md transition-colors">Cancel</button>
          <button onClick={onConfirm} className="px-3 py-1.5 text-[12px] font-medium text-white bg-[#e5484d] rounded-md hover:bg-[#d93d42] transition-colors">Discard</button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const toast = useToast();
  const [data, setData] = useState(createInitialData);
  const [group, setGroup] = useState('UPI');
  const [viewingVersionId, setViewingVersionId] = useState(null);
  const [mode, setMode] = useState('normal'); // normal | diff
  const [selected, setSelected] = useState(new Set());
  const [diffBaseId, setDiffBaseId] = useState(null);
  const [diffTargetId, setDiffTargetId] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [devLoading, setDevLoading] = useState(false);

  const versions = data[group] || [];
  const activeVersion = versions.find(v => v.status === 'active');
  const viewingVersion = viewingVersionId
    ? versions.find(v => v.id === viewingVersionId)
    : activeVersion || versions[versions.length - 1];

  const isEditable = mode !== 'diff' && viewingVersion?.status === 'draft';
  const hasDraft = versions.some(v => v.status === 'draft');

  const rowIssues = useMemo(() => {
    if (!viewingVersion || viewingVersion.status !== 'draft') return {};
    return validateRows(viewingVersion.rows, group);
  }, [viewingVersion, group, viewingVersion?.rows]);


  const mutateVersionRows = useCallback((versionId, fn) => {
    setData(prev => {
      const next = { ...prev };
      next[group] = next[group].map(v => {
        if (v.id !== versionId) return v;
        return { ...v, rows: fn(v.rows) };
      });
      return next;
    });
  }, [group]);

  const handleUpdateCell = useCallback((uid, field, value) => {
    if (!viewingVersion) return;
    mutateVersionRows(viewingVersion.id, rows =>
      rows.map(r => r.uid === uid ? { ...r, [field]: value } : r)
    );
  }, [viewingVersion, mutateVersionRows]);

  const handleToggleSelect = useCallback((uid, checked) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (checked) next.add(uid); else next.delete(uid);
      return next;
    });
  }, []);

  const handleSelectAll = useCallback((uids, checked) => {
    setSelected(checked ? new Set(uids) : new Set());
  }, []);

  const handleRemoveRow = useCallback((uid) => {
    if (!viewingVersion) return;
    mutateVersionRows(viewingVersion.id, rows => rows.filter(r => r.uid !== uid));
    setSelected(prev => { const next = new Set(prev); next.delete(uid); return next; });
    toast('Row removed', 'success');
  }, [viewingVersion, mutateVersionRows, toast]);

  const handleAddRow = useCallback(() => {
    if (!viewingVersion) return;
    const uid = genUid();
    mutateVersionRows(viewingVersion.id, rows => [
      { uid, ticketType: 'QUERY', reason: '', subReason: '', cat: null, desc: '', _isNew: true },
      ...rows,
    ]);
    toast('New row added — fill in the details', 'info');
  }, [viewingVersion, mutateVersionRows, toast]);

  const handleBulkDuplicate = useCallback(() => {
    if (!viewingVersion) return;
    mutateVersionRows(viewingVersion.id, rows => {
      const cloned = [];
      for (const r of rows) {
        cloned.push(r);
        if (selected.has(r.uid)) {
          cloned.push({ ...r, uid: genUid(), _isNew: true });
        }
      }
      return cloned;
    });
    toast(`${selected.size} row${selected.size > 1 ? 's' : ''} duplicated`, 'success');
    setSelected(new Set());
  }, [viewingVersion, selected, mutateVersionRows, toast]);

  const handleBulkDelete = useCallback(() => {
    if (!viewingVersion) return;
    mutateVersionRows(viewingVersion.id, rows => rows.filter(r => !selected.has(r.uid)));
    toast(`${selected.size} rows removed`, 'success');
    setSelected(new Set());
  }, [viewingVersion, selected, mutateVersionRows, toast]);

  const handleGroupChange = useCallback((g) => {
    setGroup(g);
    setViewingVersionId(null);
    setMode('normal');
    setSelected(new Set());
    setGlobalSearch('');
  }, []);

  const cloneVersion = useCallback(() => {
    const source = viewingVersion;
    if (!source) return;
    if (hasDraft) { toast('A draft already exists — publish or discard it first', 'error'); return; }
    const baseRows = source.rows.map(r => ({ ...r }));
    const newNum = versions.length ? Math.max(...versions.map(v => v.number)) + 1 : 1;
    const draft = {
      id: 'd' + Date.now(), number: newNum, status: 'draft',
      createdAt: today(), publishedAt: null, author: 'shourya.naik@navi.com',
      note: `Cloned from v${source.number}`, rows: baseRows,
    };
    setData(prev => ({
      ...prev,
      [group]: [...(prev[group] || []), draft],
    }));
    setViewingVersionId(draft.id);
    setMode('normal');
    toast(`Draft v${draft.number} created from v${source.number}`, 'success');
  }, [viewingVersion, versions, group, hasDraft, toast]);

  const publishIssueCount = useMemo(() => {
    if (!viewingVersion || viewingVersion.status !== 'draft') return 0;
    const issues = validateRows(viewingVersion.rows, group);
    return Object.values(issues).filter(i => i.type === 'block').length;
  }, [viewingVersion, group, viewingVersion?.rows]);

  const confirmPublish = useCallback((note) => {
    if (!viewingVersion || viewingVersion.status !== 'draft') return;
    const publishId = viewingVersion.id;
    setData(prev => ({
      ...prev,
      [group]: prev[group].map(v => {
        if (v.status === 'active') return { ...v, status: 'published' };
        if (v.id === publishId) return { ...v, status: 'active', publishedAt: nowFormatted(), note: note || v.note };
        return v;
      }),
    }));
    setPublishOpen(false);
    setViewingVersionId(null);
    setMode('normal');
    setSelected(new Set());
    toast(`v${viewingVersion.number} published!`, 'success');
  }, [viewingVersion, group, toast]);

  const discardDraft = useCallback(() => {
    if (!viewingVersion || viewingVersion.status !== 'draft') return;
    const discardId = viewingVersion.id;
    setData(prev => ({
      ...prev,
      [group]: prev[group].filter(v => v.id !== discardId),
    }));
    setViewingVersionId(null);
    setMode('normal');
    toast('Draft discarded', 'success');
  }, [viewingVersion, group, toast]);

  const saveDraft = useCallback(() => {
    if (!viewingVersion || viewingVersion.status !== 'draft') return;
    setVersions((prev) => ({
      ...prev,
      [group]: prev[group].map((v) =>
        v.id === viewingVersion.id ? { ...v, updatedAt: nowFormatted() } : v
      ),
    }));
    toast('Changes saved', 'success');
  }, [viewingVersion, group, toast]);

  const handleCsvDownload = useCallback(() => {
    if (!viewingVersion) return;
    const headers = ['Ticket Type', 'Reason', 'Sub Reason', 'Category', 'Description'];
    const csvRows = [headers.join(',')];
    for (const r of viewingVersion.rows) {
      const escape = (s) => `"${(s || '').replace(/"/g, '""')}"`;
      csvRows.push([escape(r.ticketType), escape(r.reason), escape(r.subReason), escape(r.cat || ''), escape(r.desc)].join(','));
    }
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${group}_v${viewingVersion.number}_dispositions.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('CSV downloaded', 'success');
  }, [viewingVersion, group, toast]);

  const handleCsvImport = useCallback((e) => {
    if (!viewingVersion || viewingVersion.status !== 'draft') return;
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target.result;
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length < 2) { toast('CSV is empty or has no data rows', 'error'); return; }
      const parseRow = (line) => {
        const result = [];
        let cur = '', inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
            else inQuotes = !inQuotes;
          } else if (ch === ',' && !inQuotes) { result.push(cur); cur = ''; }
          else cur += ch;
        }
        result.push(cur);
        return result;
      };
      const header = parseRow(lines[0]).map(h => h.trim().toLowerCase());
      const colMap = {};
      const aliases = {
        tickettype: ['ticket type', 'tickettype', 'type'],
        reason: ['reason'],
        subreason: ['sub reason', 'subreason', 'sub_reason'],
        cat: ['category', 'cat', 'resolution category'],
        desc: ['description', 'desc'],
      };
      for (const [field, names] of Object.entries(aliases)) {
        const idx = header.findIndex(h => names.includes(h));
        if (idx !== -1) colMap[field] = idx;
      }
      if (colMap.reason === undefined || colMap.subreason === undefined) {
        toast('CSV must have at least Reason and Sub Reason columns', 'error');
        return;
      }
      const rows = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = parseRow(lines[i]);
        rows.push({
          uid: genUid(),
          ticketType: (cols[colMap.tickettype] || 'QUERY').trim(),
          reason: (cols[colMap.reason] || '').trim(),
          subReason: (cols[colMap.subreason] || '').trim(),
          cat: (cols[colMap.cat] || '').trim() || null,
          desc: (cols[colMap.desc] || '').trim(),
          _isNew: true,
        });
      }
      mutateVersionRows(viewingVersion.id, () => rows);
      toast(`Imported ${rows.length} row${rows.length > 1 ? 's' : ''} from CSV`, 'success');
    };
    reader.readAsText(file);
  }, [viewingVersion, mutateVersionRows, toast]);

  const handleBannerAction = useCallback((action) => {
    switch (action) {
      case 'createDraft': cloneVersion(); break;
      case 'clone': cloneVersion(); break;
      case 'save': saveDraft(); break;
      case 'backToActive': setViewingVersionId(null); setMode('normal'); break;
      case 'publish': setPublishOpen(true); break;
      case 'discard': setDiscardOpen(true); break;
      case 'history': setHistoryOpen(true); break;
      case 'compare': setCompareOpen(true); break;
      case 'compareActive': {
        if (activeVersion && viewingVersion) {
          setDiffBaseId(activeVersion.id);
          setDiffTargetId(viewingVersion.id);
          setMode('diff');
        }
        break;
      }
      case 'exitDiff': setMode('normal'); setDiffBaseId(null); setDiffTargetId(null); break;
    }
  }, [cloneVersion, saveDraft, activeVersion, viewingVersion]);

  const handleCompare = useCallback((baseId, targetId) => {
    setDiffBaseId(baseId);
    setDiffTargetId(targetId);
    setMode('diff');
    setCompareOpen(false);
  }, []);


  return (
    <div className="min-h-screen bg-[#f9f9fb] flex">
      {/* ─── Global Icon Strip ─── */}
      <nav className="icon-strip fixed left-0 top-0 bottom-0 w-[48px] flex flex-col items-center z-40 bg-[#111113] border-r border-white/[0.06]">
        <div className="pt-3 pb-2">
          <div className="w-7 h-7 rounded-lg bg-[#5b5bd6] flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/></svg>
          </div>
        </div>
        <div className="flex flex-col items-center gap-1 mt-2">
          <button className="icon-strip-btn active" title="Dispositions">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          </button>
          <button className="icon-strip-btn" title="Chat Bots" style={{ opacity: 0.45, cursor: 'not-allowed' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
          </button>
          <button className="icon-strip-btn" title="Settings" style={{ opacity: 0.45, cursor: 'not-allowed' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
          </button>
        </div>
        <div className="mt-auto pb-3">
          <div className="w-7 h-7 rounded-full bg-[#5b5bd6] flex items-center justify-center text-[10px] font-semibold text-white cursor-pointer" title="shourya.naik@navi.com">S</div>
        </div>
      </nav>

      {/* ─── Secondary Sidebar ─── */}
      <aside className="sec-sidebar fixed left-[48px] top-0 bottom-0 w-[220px] flex flex-col z-30 bg-white border-r border-[#e8e8ec] overflow-y-auto">
        <div className="px-4 h-12 flex items-center border-b border-[#e8e8ec]">
          <span className="font-semibold text-[13px] text-[#1c2024] tracking-[-0.01em]">Dispositions</span>
        </div>

        <div className="px-3 pt-4">
          <div className="sec-sidebar-section-label">Ticket Groups</div>
          <div className="flex flex-col gap-0.5">
            {TICKET_GROUPS.map(g => (
              <button
                key={g}
                onClick={() => handleGroupChange(g)}
                className={`sec-sidebar-item ${g === group ? 'active' : ''}`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="px-3 pt-5">
          <div className="sec-sidebar-section-label">Tools</div>
          <div className="flex flex-col gap-0.5">
            <button className="sec-sidebar-item" onClick={() => setHistoryOpen(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              Version History
            </button>
            <button className="sec-sidebar-item" onClick={() => setCompareOpen(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
              Compare Versions
            </button>
          </div>
        </div>

        <div className="mt-auto px-3 py-3 border-t border-[#e8e8ec]">
          <div className="sec-sidebar-section-label">Dev Options</div>
          <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-[#f0f0f3] cursor-pointer transition-colors">
            <span className="text-[12px] text-[#60646c]">Loading state</span>
            <div className={`relative w-7 h-4 rounded-full transition-colors ${devLoading ? 'bg-[#5b5bd6]' : 'bg-[#d0d0d5]'}`} onClick={() => setDevLoading(v => !v)}>
              <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow-sm transition-transform ${devLoading ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
            </div>
          </label>
        </div>
      </aside>

      {/* ─── Main ─── */}
      <main className="ml-[268px] flex-1 min-h-screen flex flex-col overflow-x-hidden">
        {/* Header */}
        <div className="px-6 h-12 flex items-center justify-between border-b border-[#e8e8ec] bg-white sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-2 text-[13px]">
            <span className="text-[#8b8d98]">Dispositions</span>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#8b8d98" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
            <span className="font-medium text-[#1c2024]">{group}</span>
          </div>
        </div>

        {devLoading ? (
          <TableSkeleton />
        ) : (
          <>
            <div className="shrink-0">
              <VersionBanner
                version={viewingVersion}
                mode={mode}
                hasDraft={hasDraft}
                onAction={handleBannerAction}
              />
            </div>

            {mode !== 'diff' && viewingVersion && (
              <div className="px-4 py-2 border-b border-[#e8e8ec] bg-[#f9f9fb] shrink-0 flex items-center gap-2">
                <div className="relative flex-1 max-w-xs">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8b8d98" strokeWidth="2" className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  <input
                    type="text"
                    value={globalSearch}
                    onChange={e => setGlobalSearch(e.target.value)}
                    placeholder="Search dispositions..."
                    className="w-full pl-8 pr-3 py-1.5 text-[12px] border border-[#e8e8ec] rounded-md bg-white outline-none focus:border-[#5b5bd6] focus:ring-1 focus:ring-[#5b5bd6]/10 transition-all placeholder:text-[#c0c0c8]"
                  />
                  {globalSearch && (
                    <button onClick={() => setGlobalSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8b8d98] hover:text-[#1c2024]">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  )}
                </div>
                <div className="ml-auto flex items-center gap-1">
                  {isEditable && (
                    <>
                      <label className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-[#60646c] hover:bg-[#f0f0f3] rounded-md transition-colors cursor-pointer">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                        Import CSV
                        <input type="file" accept=".csv" onChange={handleCsvImport} className="hidden" />
                      </label>
                    </>
                  )}
                  <button onClick={handleCsvDownload} className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-[#60646c] hover:bg-[#f0f0f3] rounded-md transition-colors">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Download CSV
                  </button>
                  {isEditable && (
                    <button onClick={handleAddRow} className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-[#5b5bd6] hover:bg-[#eef2ff] rounded-md transition-colors">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                      Add row
                    </button>
                  )}
                </div>
              </div>
            )}

            {mode === 'diff' ? (
              <DiffView
                baseVersion={versions.find(v => v.id === diffBaseId)}
                targetVersion={versions.find(v => v.id === diffTargetId)}
              />
            ) : viewingVersion ? (
              <DispositionTable
                rows={viewingVersion.rows}
                isEditable={isEditable}
                rowIssues={rowIssues}
                selected={selected}
                globalSearch={globalSearch}
                onUpdateCell={handleUpdateCell}
                onToggleSelect={handleToggleSelect}
                onSelectAll={handleSelectAll}
                onRemoveRow={handleRemoveRow}
                onAddRow={handleAddRow}
              />
            ) : (
              <div className="flex-1 flex items-center justify-center bg-white border-t border-[#e8e8ec]">
                <div className="text-center">
                  <div className="text-[#d0d0d5] mb-3">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  </div>
                  <div className="text-[13px] text-[#60646c] font-medium">No versions yet</div>
                  <div className="text-[12px] text-[#8b8d98] mt-0.5">Create the first version to get started</div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Floating bulk bar */}
      {isEditable && (
        <BulkBar
          count={selected.size}
          onDuplicate={handleBulkDuplicate}
          onDelete={handleBulkDelete}
          onClear={() => setSelected(new Set())}
        />
      )}

      <VersionHistory
        open={historyOpen}
        versions={versions}
        onSelect={(id) => { setViewingVersionId(id); setMode('normal'); }}
        onClose={() => setHistoryOpen(false)}
      />

      <CompareModal
        open={compareOpen}
        versions={versions}
        onCompare={handleCompare}
        onClose={() => setCompareOpen(false)}
      />

      <PublishModal
        open={publishOpen}
        version={viewingVersion}
        issueCount={publishIssueCount}
        onPublish={confirmPublish}
        onClose={() => setPublishOpen(false)}
      />

      <DiscardModal
        open={discardOpen}
        version={viewingVersion}
        onConfirm={() => { setDiscardOpen(false); discardDraft(); }}
        onClose={() => setDiscardOpen(false)}
      />
    </div>
  );
}
