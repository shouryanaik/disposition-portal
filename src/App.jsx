import { useState, useCallback, useMemo } from 'react';
import {
  createInitialData, genRowUid, genVersionId, today, nowFormatted,
  validateVersion, TICKET_GROUPS, GROUP_CONFIGS, deriveEngineSchema,
  getLinkedFields, getFieldChains, SINGLE_SELECT_TYPES,
  getRootQuestions, getQuestionMap,
} from './data/dispositions';
import VersionBanner from './components/VersionBanner';
import FieldsPanel from './components/FieldsPanel';
import DispositionTable from './components/DispositionTable';
import FormPreview from './components/FormPreview';
import DiffView from './components/DiffView';
import VersionHistory from './components/VersionHistory';
import CompareModal from './components/CompareModal';
import PublishModal from './components/PublishModal';
import { useToast } from './components/Toast';

function SkeletonBar({ w = 'w-full', h = 'h-3' }) {
  return <div className={`${w} ${h} rounded bg-[#e8e8ec] skeleton-pulse`} />;
}

function TableSkeleton() {
  return (
    <div className="flex-1 bg-white border-t border-[#e8e8ec] p-6">
      <div className="space-y-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <SkeletonBar w="w-24" /><SkeletonBar w="w-48" /><SkeletonBar w="w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}

const ATYPE_COLOR = {
  DROPDOWN: '#5b5bd6', OPTIONS: '#e5484d', RADIO: '#e5484d',
  TEXT: '#1c7857', COMMENT: '#1c7857', DATE: '#ad7700', TIME: '#ad7700',
  PHONE_NUMBER: '#ad7700', MULTISELECT_DROPDOWN: '#8e4ec6', MULTI_OPTIONS: '#8e4ec6',
};

function SchemaNode({ question, qMap, depth = 0 }) {
  const color = ATYPE_COLOR[question.answerType] || '#8b8d98';
  const hasOptions = question.options?.length > 0;
  const hasNext = !!question.nextQuestionId;
  const nextQ = hasNext ? qMap.get(question.nextQuestionId) : null;

  return (
    <div style={{ marginLeft: depth * 20 }} className="relative">
      <div className="flex items-start gap-2 py-1">
        {depth > 0 && (
          <div className="absolute left-[-12px] top-0 bottom-0 w-px bg-[#e8e8ec]" />
        )}
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold text-white shrink-0" style={{ backgroundColor: color }}>
          {question.answerType}
        </span>
        <span className="text-[12px] font-medium text-[#1c2024]">{question.label}</span>
        <span className="text-[10px] text-[#8b8d98] font-mono">{question.uid}</span>
        {question.mandatory && <span className="text-[10px] text-[#e5484d]">required</span>}
      </div>
      {hasOptions && (
        <div style={{ marginLeft: 12 }} className="border-l border-[#e8e8ec] pl-3">
          {question.options.map(opt => {
            const optNextQ = opt.nextQuestionId ? qMap.get(opt.nextQuestionId) : null;
            return (
              <div key={opt.uid} className="py-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[#60646c]">{opt.value}</span>
                  <span className="text-[9px] text-[#a0a0a8] font-mono">{opt.uid}</span>
                  {opt.nextQuestionId && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#eef2ff] text-[#5b5bd6] font-mono">
                      next: {opt.nextQuestionId}
                    </span>
                  )}
                </div>
                {optNextQ && <SchemaNode question={optNextQ} qMap={qMap} depth={depth + 1} />}
              </div>
            );
          })}
        </div>
      )}
      {hasNext && !hasOptions && nextQ && (
        <div style={{ marginLeft: 12 }} className="border-l border-[#5b5bd6]/30 pl-3">
          <div className="text-[9px] text-[#5b5bd6] font-mono mb-0.5">nextQuestionId: {question.nextQuestionId}</div>
          <SchemaNode question={nextQ} qMap={qMap} depth={depth + 1} />
        </div>
      )}
    </div>
  );
}

function SchemaViewer({ open, schema, onClose }) {
  if (!open) return null;
  const qMap = getQuestionMap(schema);
  const roots = getRootQuestions(schema).sort((a, b) => a.sortOrder - b.sortOrder);
  const rendered = new Set();

  function collectRendered(q) {
    if (rendered.has(q.uid)) return;
    rendered.add(q.uid);
    for (const o of (q.options || [])) {
      if (o.nextQuestionId && qMap.has(o.nextQuestionId)) collectRendered(qMap.get(o.nextQuestionId));
    }
    if (q.nextQuestionId && qMap.has(q.nextQuestionId)) collectRendered(qMap.get(q.nextQuestionId));
  }
  for (const r of roots) collectRendered(r);
  const orphans = schema.questions.filter(q => !rendered.has(q.uid));

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/40" onClick={onClose} />
      <div className="w-[520px] bg-white shadow-2xl flex flex-col overflow-hidden float-in">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#e8e8ec] shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-semibold text-[#1c2024]">Inferred Engine Schema</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#f0f0f3] text-[#8b8d98] font-mono">{schema.questions.length} nodes</span>
          </div>
          <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded text-[#8b8d98] hover:text-[#1c2024] hover:bg-[#f0f0f3]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div className="flex-1 overflow-auto px-5 py-4">
          {roots.length === 0 && <p className="text-[12px] text-[#8b8d98]">No questions in schema.</p>}
          {roots.map(root => (
            <div key={root.uid} className="mb-5">
              <div className="text-[9px] font-semibold text-[#8b8d98] uppercase tracking-wider mb-1">Root question</div>
              <SchemaNode question={root} qMap={qMap} />
            </div>
          ))}
          {orphans.length > 0 && (
            <div className="mt-6 pt-4 border-t border-[#e8e8ec]">
              <div className="text-[9px] font-semibold text-[#e5484d] uppercase tracking-wider mb-2">Orphan nodes (not reachable from any root)</div>
              {orphans.map(q => <SchemaNode key={q.uid} question={q} qMap={qMap} />)}
            </div>
          )}
        </div>
        <div className="border-t border-[#e8e8ec] px-5 py-2 shrink-0 bg-[#f9f9fb]">
          <details className="text-[10px]">
            <summary className="text-[#8b8d98] cursor-pointer hover:text-[#60646c]">Raw JSON</summary>
            <pre className="mt-2 max-h-[200px] overflow-auto bg-[#1c2024] text-[#a0f0a0] p-3 rounded-lg text-[10px] leading-relaxed font-mono">
              {JSON.stringify(schema, null, 2)}
            </pre>
          </details>
        </div>
      </div>
    </div>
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
  const [mode, setMode] = useState('normal');
  const [diffBaseId, setDiffBaseId] = useState(null);
  const [diffTargetId, setDiffTargetId] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [devLoading, setDevLoading] = useState(false);
  const [devSchemaOpen, setDevSchemaOpen] = useState(false);
  const [selectedChainRoot, setSelectedChainRoot] = useState(null);

  const groupConfig = GROUP_CONFIGS[group] || { requiredFields: [], metadataFields: [] };

  const versions = data[group] || [];
  const activeVersion = versions.find(v => v.status === 'active');
  const viewingVersion = viewingVersionId
    ? versions.find(v => v.id === viewingVersionId)
    : activeVersion || versions[versions.length - 1];

  const isEditable = mode !== 'diff' && viewingVersion?.status === 'draft';
  const hasDraft = versions.some(v => v.status === 'draft');

  const issues = useMemo(() => {
    if (!viewingVersion || viewingVersion.status !== 'draft') return [];
    return validateVersion(viewingVersion, groupConfig);
  }, [viewingVersion, groupConfig]);

  const blockingCount = useMemo(() => issues.filter(i => i.type === 'block').length, [issues]);

  const engineSchema = useMemo(() => {
    if (!viewingVersion) return { questions: [] };
    return deriveEngineSchema(viewingVersion.fields, viewingVersion.rows, groupConfig);
  }, [viewingVersion, groupConfig]);

  const selectedChain = useMemo(() => {
    if (!selectedChainRoot || !viewingVersion) return null;
    const chains = getFieldChains(viewingVersion.fields);
    return chains.find(c => c.root.name === selectedChainRoot) || null;
  }, [selectedChainRoot, viewingVersion]);

  const selectedChainFieldUids = selectedChain ? selectedChain.fields.map(f => f.uid) : null;

  const selectedChainShowMetadata = useMemo(() => {
    if (!selectedChain || !groupConfig.requiredFields?.length) return false;
    const reqNames = new Set(groupConfig.requiredFields.map(rf => rf.name));
    return selectedChain.fields.some(f => reqNames.has(f.name));
  }, [selectedChain, groupConfig]);

  // Auto-select first chain when group changes and has chains
  const handleSelectChain = useCallback((rootName) => {
    setSelectedChainRoot(rootName);
  }, []);

  // ─── Row Mutations ──────────────────────────────────────────────────────

  const mutateVersion = useCallback((versionId, fn) => {
    setData(prev => {
      const next = { ...prev };
      next[group] = next[group].map(v => {
        if (v.id !== versionId) return v;
        return fn(JSON.parse(JSON.stringify(v)));
      });
      return next;
    });
  }, [group]);

  const handleUpdateCell = useCallback((rowUid, fieldUid, value) => {
    if (!viewingVersion) return;
    mutateVersion(viewingVersion.id, v => {
      const row = v.rows.find(r => r.uid === rowUid);
      if (row) row.cells[fieldUid] = value;
      return v;
    });
  }, [viewingVersion, mutateVersion]);

  const handleUpdateMetadata = useCallback((rowUid, metaKey, value) => {
    if (!viewingVersion) return;
    mutateVersion(viewingVersion.id, v => {
      const row = v.rows.find(r => r.uid === rowUid);
      if (row) {
        if (!row.metadata) row.metadata = {};
        row.metadata[metaKey] = value;
      }
      return v;
    });
  }, [viewingVersion, mutateVersion]);

  const handleAddRow = useCallback(() => {
    if (!viewingVersion) return;
    mutateVersion(viewingVersion.id, v => {
      v.rows.push({ uid: genRowUid(), cells: {}, metadata: {} });
      return v;
    });
  }, [viewingVersion, mutateVersion]);

  const handleRemoveRow = useCallback((rowUid) => {
    if (!viewingVersion) return;
    mutateVersion(viewingVersion.id, v => {
      v.rows = v.rows.filter(r => r.uid !== rowUid);
      return v;
    });
    toast('Row removed', 'success');
  }, [viewingVersion, mutateVersion, toast]);

  const handleAddField = useCallback((fieldDef) => {
    if (!viewingVersion) return;
    mutateVersion(viewingVersion.id, v => {
      v.fields.push(fieldDef);
      return v;
    });
    toast(`Field "${fieldDef.label}" added`, 'success');
  }, [viewingVersion, mutateVersion, toast]);

  const handleUpdateField = useCallback((fieldUid, updates) => {
    if (!viewingVersion) return;
    mutateVersion(viewingVersion.id, v => {
      const f = v.fields.find(fld => fld.uid === fieldUid);
      if (f) Object.assign(f, updates);
      return v;
    });
  }, [viewingVersion, mutateVersion]);

  const handleRemoveField = useCallback((fieldUid) => {
    if (!viewingVersion) return;
    const field = viewingVersion.fields.find(f => f.uid === fieldUid);
    mutateVersion(viewingVersion.id, v => {
      const removedField = v.fields.find(f => f.uid === fieldUid);
      if (!removedField) return v;
      const removedName = removedField.name;
      v.fields = v.fields.filter(f => f.uid !== fieldUid);
      v.fields.forEach(f => { if (f.dependsOn === removedName) f.dependsOn = null; });
      v.rows.forEach(r => { delete r.cells[fieldUid]; });
      return v;
    });
    toast(`Field "${field?.label}" removed`, 'success');
  }, [viewingVersion, mutateVersion, toast]);

  // ─── Version Lifecycle ─────────────────────────────────────────────────

  const handleGroupChange = useCallback((g) => {
    setGroup(g);
    setViewingVersionId(null);
    setMode('normal');
    setGlobalSearch('');
    setSelectedChainRoot(null);
  }, []);

  const cloneVersion = useCallback(() => {
    const source = viewingVersion;
    if (!source) return;
    if (hasDraft) { toast('A draft already exists — publish or discard it first', 'error'); return; }
    const newNum = versions.length ? Math.max(...versions.map(v => v.number)) + 1 : 1;
    const draft = {
      id: genVersionId(), number: newNum, status: 'draft',
      createdAt: today(), publishedAt: null, author: 'shourya.naik@navi.com',
      note: `Cloned from v${source.number}`,
      fields: JSON.parse(JSON.stringify(source.fields)),
      rows: JSON.parse(JSON.stringify(source.rows)),
    };
    setData(prev => ({ ...prev, [group]: [...(prev[group] || []), draft] }));
    setViewingVersionId(draft.id);
    setMode('normal');
    toast(`Draft v${draft.number} created from v${source.number}`, 'success');
  }, [viewingVersion, versions, group, hasDraft, toast]);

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
    toast(`v${viewingVersion.number} published!`, 'success');
  }, [viewingVersion, group, toast]);

  const discardDraft = useCallback(() => {
    if (!viewingVersion || viewingVersion.status !== 'draft') return;
    setData(prev => ({ ...prev, [group]: prev[group].filter(v => v.id !== viewingVersion.id) }));
    setViewingVersionId(null);
    setMode('normal');
    toast('Draft discarded', 'success');
  }, [viewingVersion, group, toast]);

  const saveDraft = useCallback(() => {
    if (!viewingVersion || viewingVersion.status !== 'draft') return;
    setData(prev => ({
      ...prev,
      [group]: prev[group].map(v =>
        v.id === viewingVersion.id ? { ...v, updatedAt: nowFormatted() } : v
      ),
    }));
    toast('Changes saved', 'success');
  }, [viewingVersion, group, toast]);

  const handleCsvDownload = useCallback(() => {
    if (!viewingVersion) return;
    const { fields, rows } = viewingVersion;
    const linked = getLinkedFields(fields).filter(f => SINGLE_SELECT_TYPES.includes(f.type));
    if (rows.length === 0) { toast('No rows to export', 'error'); return; }
    const metaKeys = groupConfig.metadataFields.map(f => f.key);
    const headers = [...linked.map(f => f.label), ...groupConfig.metadataFields.map(f => f.label)];
    const csvRows = [headers.join(',')];
    for (const row of rows) {
      const esc = (s) => `"${(s || '').replace(/"/g, '""')}"`;
      const vals = [...linked.map(f => esc(row.cells[f.uid] || '')), ...metaKeys.map(k => esc(row.metadata?.[k] || ''))];
      csvRows.push(vals.join(','));
    }
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${group}_v${viewingVersion.number}_dispositions.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('CSV downloaded', 'success');
  }, [viewingVersion, group, groupConfig, toast]);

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

  // ─── Render ────────────────────────────────────────────────────────────

  const chainHasSelectableFields = useMemo(() => {
    if (!selectedChain) return false;
    return selectedChain.fields.some(f => SINGLE_SELECT_TYPES.includes(f.type));
  }, [selectedChain]);

  const tableOpen = selectedChainRoot && selectedChainFieldUids && chainHasSelectableFields;

  return (
    <div className="min-h-screen bg-[#f9f9fb] flex">
      {/* Icon Strip */}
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

      {/* Secondary Sidebar */}
      <aside className="sec-sidebar fixed left-[48px] top-0 bottom-0 w-[220px] flex flex-col z-30 bg-white border-r border-[#e8e8ec] overflow-y-auto">
        <div className="px-4 h-12 flex items-center border-b border-[#e8e8ec]">
          <span className="font-semibold text-[13px] text-[#1c2024] tracking-[-0.01em]">Dispositions</span>
        </div>
        <div className="px-3 pt-4">
          <div className="sec-sidebar-section-label">Ticket Groups</div>
          <div className="flex flex-col gap-0.5">
            {TICKET_GROUPS.map(g => (
              <button key={g} onClick={() => handleGroupChange(g)} className={`sec-sidebar-item ${g === group ? 'active' : ''}`}>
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
          <button className="sec-sidebar-item w-full" onClick={() => setDevSchemaOpen(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><line x1="12" y1="8" x2="5" y2="16"/><line x1="12" y1="8" x2="19" y2="16"/></svg>
            View Schema Graph
          </button>
          <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-[#f0f0f3] cursor-pointer transition-colors">
            <span className="text-[12px] text-[#60646c]">Loading state</span>
            <div className={`relative w-7 h-4 rounded-full transition-colors ${devLoading ? 'bg-[#5b5bd6]' : 'bg-[#d0d0d5]'}`} onClick={() => setDevLoading(v => !v)}>
              <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow-sm transition-transform ${devLoading ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
            </div>
          </label>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="ml-[268px] flex-1 min-h-screen flex flex-col overflow-x-hidden">
        {/* Top bar */}
        <div className="px-6 h-12 flex items-center justify-between border-b border-[#e8e8ec] bg-white sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-2 text-[13px]">
            <span className="text-[#8b8d98]">Dispositions</span>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#8b8d98" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
            <span className="font-medium text-[#1c2024]">{group}</span>
          </div>
        </div>

        {devLoading ? <TableSkeleton /> : (
          <>
            <div className="shrink-0">
              <VersionBanner version={viewingVersion} mode={mode} hasDraft={hasDraft} onAction={handleBannerAction} />
            </div>

            {/* Main body */}
            {mode === 'diff' ? (
              <DiffView
                baseVersion={versions.find(v => v.id === diffBaseId)}
                targetVersion={versions.find(v => v.id === diffTargetId)}
                groupConfig={groupConfig}
              />
            ) : viewingVersion ? (
              <div className="flex-1 flex min-h-0">
                {/* Fields Panel (left pane, always visible) */}
                <div className="fields-panel-container shrink-0 border-t border-[#e8e8ec] w-[280px]">
                  <FieldsPanel
                    fields={viewingVersion.fields}
                    groupConfig={groupConfig}
                    isEditable={isEditable}
                    selectedChainRoot={selectedChainRoot}
                    onSelectChain={handleSelectChain}
                    onAddField={handleAddField}
                    onUpdateField={handleUpdateField}
                    onRemoveField={handleRemoveField}
                  />
                </div>

                {/* Right pane: table when chain selected, preview otherwise */}
                <div className="flex-1 flex flex-col min-w-0 border-t border-[#e8e8ec]">
                  {tableOpen ? (
                    <>
                      {/* Table toolbar */}
                      <div className="px-3 py-1.5 border-b border-[#e8e8ec] bg-[#f9f9fb] shrink-0 flex items-center gap-2">
                        <div className="relative flex-1 max-w-xs">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8b8d98" strokeWidth="2" className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                          <input type="text" value={globalSearch} onChange={e => setGlobalSearch(e.target.value)} placeholder="Search rows..."
                            className="w-full pl-8 pr-3 py-1.5 text-[12px] border border-[#e8e8ec] rounded-md bg-white outline-none focus:border-[#5b5bd6] focus:ring-1 focus:ring-[#5b5bd6]/10 transition-all placeholder:text-[#c0c0c8]" />
                          {globalSearch && (
                            <button onClick={() => setGlobalSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8b8d98] hover:text-[#1c2024]">
                              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                            </button>
                          )}
                        </div>
                        <div className="ml-auto flex items-center gap-1">
                          <button onClick={handleCsvDownload} className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-[#60646c] hover:bg-[#f0f0f3] rounded-md transition-colors">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                            CSV
                          </button>
                        </div>
                      </div>
                      <DispositionTable
                        fields={viewingVersion.fields}
                        rows={viewingVersion.rows}
                        groupConfig={groupConfig}
                        isEditable={isEditable}
                        globalSearch={globalSearch}
                        issues={issues}
                        chainFieldUids={selectedChainFieldUids}
                        chainRoot={selectedChainRoot}
                        showMetadata={selectedChainShowMetadata}
                        onUpdateCell={handleUpdateCell}
                        onUpdateMetadata={handleUpdateMetadata}
                        onAddRow={handleAddRow}
                        onRemoveRow={handleRemoveRow}
                      />
                    </>
                  ) : (
                    <FormPreview schema={engineSchema} />
                  )}
                </div>
              </div>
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

      <SchemaViewer open={devSchemaOpen} schema={engineSchema} onClose={() => setDevSchemaOpen(false)} />
      <VersionHistory open={historyOpen} versions={versions} onSelect={(id) => { setViewingVersionId(id); setMode('normal'); }} onClose={() => setHistoryOpen(false)} />
      <CompareModal open={compareOpen} versions={versions} onCompare={handleCompare} onClose={() => setCompareOpen(false)} />
      <PublishModal open={publishOpen} version={viewingVersion} issueCount={blockingCount} onPublish={confirmPublish} onClose={() => setPublishOpen(false)} />
      <DiscardModal open={discardOpen} version={viewingVersion} onConfirm={() => { setDiscardOpen(false); discardDraft(); }} onClose={() => setDiscardOpen(false)} />
    </div>
  );
}
