import { useState, useRef, useEffect, useMemo, useCallback } from 'react';

import {
  getFieldChains, getFieldConfig,
  ANSWER_TYPE_LABELS, genFieldUid,
  SINGLE_SELECT_TYPES, MULTI_SELECT_TYPES,
} from '../data/dispositions';

// ─── Type Icons ──────────────────────────────────────────────────────────────

const TYPE_ICONS = {
  DROPDOWN: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="3" /><polyline points="8 10 12 14 16 10" />
    </svg>
  ),
  OPTIONS: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="8" height="10" rx="5" /><rect x="14" y="7" width="8" height="10" rx="5" />
    </svg>
  ),
  RADIO: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
    </svg>
  ),
  TEXT: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7V4h16v3" /><line x1="12" y1="4" x2="12" y2="20" /><line x1="8" y1="20" x2="16" y2="20" />
    </svg>
  ),
  COMMENT: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  ),
  DATE: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  TIME: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  PHONE_NUMBER: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.79 19.79 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
    </svg>
  ),
  MULTISELECT_DROPDOWN: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" /><polyline points="5 7 6.5 8.5 10 5" /><rect x="3" y="14" width="7" height="7" rx="1" /><polyline points="5 18 6.5 19.5 10 16" /><line x1="14" y1="6.5" x2="21" y2="6.5" /><line x1="14" y1="17.5" x2="21" y2="17.5" />
    </svg>
  ),
  MULTI_OPTIONS: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="7" width="7" height="10" rx="5" /><rect x="9" y="7" width="7" height="10" rx="5" /><rect x="17" y="7" width="6" height="10" rx="5" />
    </svg>
  ),
};

function TypeIcon({ type, className = '' }) {
  return <span className={`inline-flex items-center justify-center ${className}`}>{TYPE_ICONS[type] || TYPE_ICONS.TEXT}</span>;
}

// ─── Type Picker Grid (for Add) ─────────────────────────────────────────────

const TYPE_GROUPS = [
  { label: 'Selection', types: ['DROPDOWN', 'OPTIONS', 'RADIO'] },
  { label: 'Multi-select', types: ['MULTISELECT_DROPDOWN', 'MULTI_OPTIONS'] },
  { label: 'Input', types: ['TEXT', 'COMMENT', 'PHONE_NUMBER'] },
  { label: 'Date / Time', types: ['DATE', 'TIME'] },
];

// ─── Popover Shell ──────────────────────────────────────────────────────────

function Popover({ anchorRef, onClose, children, width = 290 }) {
  const popRef = useRef(null);

  useEffect(() => {
    function onPointerDown(e) {
      if (popRef.current?.contains(e.target) || anchorRef?.current?.contains(e.target)) return;
      onClose();
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [onClose, anchorRef]);

  const [pos, setPos] = useState({ top: 0, left: 0 });
  useEffect(() => {
    if (!anchorRef?.current) return;
    const r = anchorRef.current.getBoundingClientRect();
    let left = r.left;
    if (left + width > window.innerWidth - 16) left = window.innerWidth - width - 16;
    setPos({ top: r.bottom + 6, left });
  }, [anchorRef, width]);

  return (
    <div
      ref={popRef}
      className="fixed z-50 bg-white border border-[#e8e8ec] rounded-lg shadow-lg p-3.5 float-in"
      style={{ top: pos.top, left: pos.left, width }}
    >
      {children}
    </div>
  );
}

// ─── Add Field Popover ──────────────────────────────────────────────────────

function AddFieldPopover({ anchorRef, fields, onAdd, onClose }) {
  const [label, setLabel] = useState('');
  const [type, setType] = useState('DROPDOWN');
  const [step, setStep] = useState('type');
  const inputRef = useRef(null);

  const canSubmit = label.trim().length > 0;

  function selectType(t) {
    setType(t);
    setStep('name');
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    const name = label.trim().toLowerCase().replace(/\s+/g, '_');
    onAdd({
      uid: genFieldUid(),
      name,
      label: label.trim(),
      type,
      dependsOn: null,
      sortOrder: fields.length + 1,
      required: false,
    });
    onClose();
  }

  return (
    <Popover anchorRef={anchorRef} onClose={onClose} width={step === 'type' ? 310 : 290}>
      {step === 'type' ? (
        <div className="flex flex-col gap-2.5">
          <span className="text-[11px] font-semibold text-[#60646c] uppercase tracking-wider">Choose field type</span>
          {TYPE_GROUPS.map(group => (
            <div key={group.label}>
              <div className="text-[9px] font-medium text-[#a0a0a8] uppercase tracking-wider mb-1">{group.label}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {group.types.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => selectType(t)}
                    className={`flex flex-col items-center gap-1.5 px-2 py-2.5 rounded-lg border transition-all text-center ${
                      type === t
                        ? 'border-[#5b5bd6] bg-[#eef2ff] text-[#5b5bd6]'
                        : 'border-[#e8e8ec] bg-white text-[#60646c] hover:border-[#c1c8f0] hover:bg-[#fafbff]'
                    }`}
                  >
                    <TypeIcon type={t} className={type === t ? 'text-[#5b5bd6]' : 'text-[#8b8d98]'} />
                    <span className="text-[10px] font-medium leading-tight">{ANSWER_TYPE_LABELS[t]}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setStep('type')} className="text-[#8b8d98] hover:text-[#5b5bd6] transition-colors">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6" /></svg>
            </button>
            <span className="text-[11px] font-semibold text-[#60646c] uppercase tracking-wider">Name your field</span>
          </div>
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#f9f9fb] border border-[#e8e8ec]">
            <TypeIcon type={type} className="text-[#5b5bd6]" />
            <span className="text-[12px] text-[#60646c] font-medium">{ANSWER_TYPE_LABELS[type]}</span>
          </div>
          <input
            ref={inputRef}
            autoFocus type="text" placeholder="Field label (e.g. Reason)"
            value={label} onChange={e => setLabel(e.target.value)}
            className="w-full text-[13px] px-3 py-2.5 border border-[#e8e8ec] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5b5bd6]/20 focus:border-[#5b5bd6]"
          />
          <span className="text-[10px] text-[#8b8d98] leading-snug">Link fields by editing a parent and setting its "Next field"</span>
          <div className="flex items-center gap-2">
            <button type="submit" disabled={!canSubmit}
              className="flex-1 py-2 rounded-lg text-[12px] font-medium bg-[#5b5bd6] text-white hover:bg-[#4c4cc1] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              Add field
            </button>
            <button type="button" onClick={onClose}
              className="px-4 py-2 rounded-lg text-[12px] font-medium text-[#8b8d98] hover:bg-[#f0f0f3] transition-colors">
              Cancel
            </button>
          </div>
        </form>
      )}
    </Popover>
  );
}

// ─── Edit Field Popover ─────────────────────────────────────────────────────

const ALL_SELECTION = [...SINGLE_SELECT_TYPES, ...MULTI_SELECT_TYPES];

function EditFieldPopover({ anchorRef, field, fields, groupConfig, onUpdate, onRemove, onClose }) {
  const cfg = getFieldConfig(field, groupConfig);
  const isLocked = cfg?.locked;
  const isRequired = !!cfg;
  const hasFixedOptions = !!cfg?.fixedOptions;

  const [label, setLabel] = useState(field.label);
  const [type, setType] = useState(field.type);
  const [required, setRequired] = useState(field.required || false);
  const [options, setOptions] = useState(field.fieldOptions || []);
  const [newOption, setNewOption] = useState('');
  const optionInputRef = useRef(null);

  const isSelectionType = ALL_SELECTION.includes(type);
  const isLinkedSingleSelect = SINGLE_SELECT_TYPES.includes(field.type) &&
    (field.dependsOn !== null || fields.some(f => f.dependsOn === field.name));
  const showOptionsEditor = isSelectionType && !hasFixedOptions && !isLinkedSingleSelect;

  const currentChild = useMemo(() =>
    fields.find(f => f.dependsOn === field.name) || null,
  [field.name, fields]);

  const [nextField, setNextField] = useState(currentChild?.uid || '');

  const ancestors = useMemo(() => {
    const anc = new Set();
    let cur = field;
    while (cur?.dependsOn) {
      anc.add(cur.dependsOn);
      cur = fields.find(f => f.name === cur.dependsOn);
    }
    return anc;
  }, [field, fields]);

  const alreadyChild = useMemo(() => {
    const set = new Set();
    for (const f of fields) {
      if (f.dependsOn && f.dependsOn !== field.name) set.add(f.uid);
    }
    return set;
  }, [fields, field.name]);

  const possibleChildren = fields.filter(f =>
    f.uid !== field.uid &&
    !ancestors.has(f.name) &&
    !alreadyChild.has(f.uid)
  ).sort((a, b) => a.sortOrder - b.sortOrder);

  const optionsChanged = JSON.stringify(options) !== JSON.stringify(field.fieldOptions || []);
  const hasChanges = label !== field.label || type !== field.type
    || nextField !== (currentChild?.uid || '') || required !== (field.required || false)
    || optionsChanged;
  const canSubmit = label.trim().length > 0 && hasChanges;

  function addOption() {
    const val = newOption.trim();
    if (!val || options.includes(val)) return;
    setOptions([...options, val]);
    setNewOption('');
    requestAnimationFrame(() => optionInputRef.current?.focus());
  }

  function removeOption(idx) {
    setOptions(options.filter((_, i) => i !== idx));
  }

  function handleSave(e) {
    e.preventDefault();
    if (!label.trim()) return;
    const name = isLocked ? field.name : label.trim().toLowerCase().replace(/\s+/g, '_');
    const updates = {
      name,
      label: isLocked ? field.label : label.trim(),
      type: isLocked ? field.type : type,
      required,
    };
    if (showOptionsEditor) updates.fieldOptions = options;
    onUpdate(field.uid, updates);
    const newChild = fields.find(f => f.uid === nextField) || null;
    if (currentChild && currentChild.uid !== nextField) {
      onUpdate(currentChild.uid, { dependsOn: null });
    }
    if (newChild && newChild.uid !== currentChild?.uid) {
      onUpdate(newChild.uid, { dependsOn: field.name });
    }
    onClose();
  }

  return (
    <Popover anchorRef={anchorRef} onClose={onClose} width={310}>
      <form onSubmit={handleSave} className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TypeIcon type={field.type} className="text-[#5b5bd6]" />
            <span className="text-[11px] font-semibold text-[#60646c] uppercase tracking-wider">
              {isLocked ? 'View field' : 'Edit field'}
            </span>
          </div>
          {isLocked && <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#f3f0ff] text-[#5b5bd6] font-medium">Locked</span>}
        </div>

        <input type="text" placeholder="Field label" value={label} onChange={e => setLabel(e.target.value)}
          disabled={isLocked}
          className="w-full text-[13px] px-3 py-2.5 border border-[#e8e8ec] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5b5bd6]/20 focus:border-[#5b5bd6] disabled:bg-[#f9f9fb] disabled:text-[#8b8d98]"
        />

        <div className="flex gap-2.5">
          <div className="flex-1">
            <label className="text-[10px] text-[#8b8d98] font-medium mb-1 block">Type</label>
            <select value={type} onChange={e => setType(e.target.value)} disabled={isLocked}
              className="w-full text-[12px] px-2.5 py-2 border border-[#e8e8ec] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5b5bd6]/20 bg-white disabled:bg-[#f9f9fb] disabled:text-[#8b8d98]">
              {Object.entries(ANSWER_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="flex flex-col items-center justify-end pb-0.5">
            <label className="text-[10px] text-[#8b8d98] font-medium mb-1 block">Required</label>
            <button
              type="button"
              onClick={() => setRequired(!required)}
              className={`relative w-9 h-5 rounded-full transition-colors duration-150 ${required ? 'bg-[#5b5bd6]' : 'bg-[#d9d9de]'}`}
            >
              <span className={`absolute top-[3px] w-[14px] h-[14px] rounded-full bg-white shadow-sm transition-transform duration-150 ${required ? 'left-[19px]' : 'left-[3px]'}`} />
            </button>
          </div>
        </div>

        {/* Options editor for selection types (not linked single-selects whose options come from the table) */}
        {showOptionsEditor && (
          <div>
            <label className="text-[10px] text-[#8b8d98] font-medium mb-1.5 block">Options</label>
            {options.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {options.map((opt, i) => (
                  <span key={i} className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full bg-[#f3f0ff] text-[#5b5bd6] text-[11px] font-medium">
                    {opt}
                    {!isLocked && (
                      <button type="button" onClick={() => removeOption(i)}
                        className="w-4 h-4 inline-flex items-center justify-center rounded-full hover:bg-[#e0dbff] text-[#8b8d98] hover:text-[#e5484d] transition-colors">
                        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}
            {!isLocked && (
              <div className="flex gap-1.5">
                <input
                  ref={optionInputRef}
                  type="text" value={newOption}
                  onChange={e => setNewOption(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addOption(); } }}
                  placeholder="Type an option..."
                  className="flex-1 text-[12px] px-2.5 py-1.5 border border-[#e8e8ec] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5b5bd6]/20 focus:border-[#5b5bd6]"
                />
                <button type="button" onClick={addOption} disabled={!newOption.trim()}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#5b5bd6] text-white hover:bg-[#4c4cc1] disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                  Add
                </button>
              </div>
            )}
            {options.length === 0 && !isLocked && (
              <span className="text-[9px] text-[#8b8d98] mt-1 block leading-snug">Add the values users will choose from</span>
            )}
          </div>
        )}

        {/* Fixed options display (from group config) */}
        {hasFixedOptions && (
          <div>
            <label className="text-[10px] text-[#8b8d98] font-medium mb-1.5 block">Options (fixed by group)</label>
            <div className="flex flex-wrap gap-1.5">
              {cfg.fixedOptions.map(opt => (
                <span key={opt} className="px-2.5 py-1 rounded-full bg-[#f0f0f3] text-[#60646c] text-[11px] font-medium">{opt}</span>
              ))}
            </div>
          </div>
        )}

        {/* Linked single-select hint */}
        {isLinkedSingleSelect && !hasFixedOptions && (
          <div className="px-2.5 py-2 rounded-lg bg-[#f9f9fb] border border-[#e8e8ec]">
            <span className="text-[10px] text-[#8b8d98] leading-snug block">Options for this field are defined in the table by adding rows.</span>
          </div>
        )}

        <div>
          <label className="text-[10px] text-[#8b8d98] font-medium mb-1 block">Next field</label>
          <select value={nextField} onChange={e => setNextField(e.target.value)}
            className="w-full text-[12px] px-2.5 py-2 border border-[#e8e8ec] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5b5bd6]/20 bg-white">
            <option value="">None (end of chain)</option>
            {possibleChildren.map(f => <option key={f.uid} value={f.uid}>{f.label}</option>)}
          </select>
          <span className="text-[9px] text-[#8b8d98] mt-1 block leading-snug">The next field will appear after this one is filled in</span>
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          {!isLocked && (
            <button type="submit" disabled={!canSubmit}
              className="px-4 py-1.5 rounded-lg text-[11px] font-medium bg-[#5b5bd6] text-white hover:bg-[#4c4cc1] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              Save
            </button>
          )}
          <button type="button" onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-[11px] font-medium text-[#8b8d98] hover:bg-[#f0f0f3] transition-colors">
            {isLocked ? 'Close' : 'Cancel'}
          </button>
          {!isRequired && (
            <button type="button" onClick={() => { onRemove(field.uid); onClose(); }}
              className="ml-auto px-4 py-1.5 rounded-lg text-[11px] font-medium text-[#e5484d] hover:bg-[#feefef] transition-colors">
              Delete
            </button>
          )}
        </div>
      </form>
    </Popover>
  );
}

// ─── Main Panel ─────────────────────────────────────────────────────────────

export default function FieldsPanel({
  fields, groupConfig, isEditable, selectedChainRoot, onSelectChain,
  onAddField, onUpdateField, onRemoveField,
}) {
  const chains = useMemo(() => getFieldChains(fields), [fields]);

  const chainMap = useMemo(() => {
    const map = new Map();
    for (const chain of chains) {
      for (const f of chain.fields) {
        map.set(f.uid, chain.root.name);
      }
    }
    return map;
  }, [chains]);

  const sorted = useMemo(() =>
    [...fields].sort((a, b) => a.sortOrder - b.sortOrder),
  [fields]);

  const chainBarPos = useMemo(() => {
    const pos = new Map();
    for (let i = 0; i < sorted.length; i++) {
      const root = chainMap.get(sorted[i].uid);
      if (!root) continue;
      const prevRoot = i > 0 ? chainMap.get(sorted[i - 1].uid) : null;
      const nextRoot = i < sorted.length - 1 ? chainMap.get(sorted[i + 1].uid) : null;
      pos.set(sorted[i].uid, {
        isFirst: prevRoot !== root,
        isLast: nextRoot !== root,
      });
    }
    return pos;
  }, [sorted, chainMap]);

  const [editingFieldUid, setEditingFieldUid] = useState(null);
  const [addingField, setAddingField] = useState(false);
  const [dragUid, setDragUid] = useState(null);
  const [dragOverUid, setDragOverUid] = useState(null);
  const chipRefs = useRef({});
  const addBtnRef = useRef(null);

  const editingField = editingFieldUid ? fields.find(f => f.uid === editingFieldUid) : null;
  const editAnchorRef = useRef(null);
  editAnchorRef.current = chipRefs.current[editingFieldUid] || null;

  const handleEdit = useCallback((uid) => setEditingFieldUid(uid), []);

  const handleFieldClick = useCallback((field) => {
    const root = chainMap.get(field.uid);
    if (root) {
      onSelectChain(selectedChainRoot === root ? null : root);
    }
  }, [chainMap, selectedChainRoot, onSelectChain]);

  const getDragBlock = useCallback((uid) => {
    const root = chainMap.get(uid);
    if (!root) return [uid];
    const chain = chains.find(c => c.root.name === root);
    return chain ? chain.fields.map(f => f.uid) : [uid];
  }, [chainMap, chains]);

  const dragBlockUids = useMemo(() => {
    if (!dragUid) return new Set();
    return new Set(getDragBlock(dragUid));
  }, [dragUid, getDragBlock]);

  const handleDragStart = useCallback((e, uid) => {
    setDragUid(uid);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', uid);

    const block = getDragBlock(uid);
    if (block.length > 1) {
      const ghost = document.createElement('div');
      ghost.style.cssText = 'position:fixed;left:-9999px;top:0;background:#fff;border:1.5px solid #5b5bd6;border-radius:8px;padding:6px 12px;box-shadow:0 4px 12px rgba(0,0,0,0.12);font:500 12px/1.5 system-ui,sans-serif;color:#3e63dd;max-width:220px;z-index:9999';
      ghost.innerHTML = block
        .map(id => fields.find(f => f.uid === id))
        .filter(Boolean)
        .map(f => `<div style="padding:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${f.label}</div>`)
        .join('<div style="border-left:2px solid #5b5bd6;height:6px;margin-left:6px"></div>');
      document.body.appendChild(ghost);
      e.dataTransfer.setDragImage(ghost, 20, 20);
      requestAnimationFrame(() => document.body.removeChild(ghost));
    }
  }, [getDragBlock, fields]);

  const handleDragOver = useCallback((e, uid) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverUid(uid);
  }, []);

  const handleDrop = useCallback((e, targetUid) => {
    e.preventDefault();
    setDragUid(null);
    setDragOverUid(null);
    if (!dragUid || dragUid === targetUid) return;

    const block = getDragBlock(dragUid);
    const blockSet = new Set(block);
    if (blockSet.has(targetUid)) return;

    const blockFields = block.map(uid => sorted.find(f => f.uid === uid)).filter(Boolean);
    const remaining = sorted.filter(f => !blockSet.has(f.uid));
    const targetIdx = remaining.findIndex(f => f.uid === targetUid);
    if (targetIdx < 0) return;

    const targetField = remaining[targetIdx];
    const dragFirst = blockFields[0];
    const insertAfter = dragFirst && targetField.sortOrder > dragFirst.sortOrder;

    const newOrder = [];
    for (let i = 0; i < remaining.length; i++) {
      if (insertAfter && i === targetIdx) {
        newOrder.push(remaining[i]);
        for (const bf of blockFields) newOrder.push(bf);
      } else if (!insertAfter && i === targetIdx) {
        for (const bf of blockFields) newOrder.push(bf);
        newOrder.push(remaining[i]);
      } else {
        newOrder.push(remaining[i]);
      }
    }

    for (let i = 0; i < newOrder.length; i++) {
      if (newOrder[i].sortOrder !== i + 1) {
        onUpdateField(newOrder[i].uid, { sortOrder: i + 1 });
      }
    }
  }, [dragUid, sorted, getDragBlock, onUpdateField]);

  const handleDragEnd = useCallback(() => {
    setDragUid(null);
    setDragOverUid(null);
  }, []);

  return (
    <div className="fields-panel h-full flex flex-col bg-white border-r border-[#e8e8ec] overflow-y-auto">
      {/* ── Header ── */}
      <div className="px-4 h-11 flex items-center justify-between border-b border-[#e8e8ec] shrink-0">
        <span className="text-[11px] font-semibold text-[#8b8d98] uppercase tracking-wider">Fields</span>
        {isEditable && (
          <button
            ref={addBtnRef}
            onClick={() => setAddingField(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold text-[#5b5bd6] hover:bg-[#eef2ff] transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Add
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-1.5">
        {/* ── Empty State ── */}
        {sorted.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="w-11 h-11 rounded-xl bg-[#f0f0f3] flex items-center justify-center mb-3">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8b8d98" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="3" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" /></svg>
            </div>
            <div className="text-[13px] text-[#60646c] font-medium">No fields yet</div>
            <div className="text-[11px] text-[#8b8d98] mt-1 max-w-[200px] leading-relaxed">Add fields to start building your disposition flow</div>
          </div>
        )}

        {/* ── Flat Field List ── */}
        {sorted.map((field, idx) => {
          const cfg = getFieldConfig(field, groupConfig);
          const isLocked = cfg?.locked;
          const isRequired = field.required || cfg?.locked;
          const chainRoot = chainMap.get(field.uid);
          const isInActiveChain = chainRoot && chainRoot === selectedChainRoot;
          const isChild = !!field.dependsOn;
          const currentChild = fields.find(f => f.dependsOn === field.name);
          const barPos = chainBarPos.get(field.uid);
          const isDragging = dragBlockUids.has(field.uid);
          const isBlockLeader = isDragging && dragUid === field.uid && dragBlockUids.size > 1;
          const isDragOver = dragOverUid === field.uid && !dragBlockUids.has(field.uid);

          const barClasses = barPos
            ? `absolute left-0 w-[3px] transition-colors ${
                isInActiveChain ? 'bg-[#5b5bd6]' : 'bg-[#dcdce4]'
              } ${barPos.isFirst ? 'top-2 rounded-t-full' : 'top-0'} ${barPos.isLast ? 'bottom-2 rounded-b-full' : 'bottom-0'}`
            : '';

          return (
            <div
              key={field.uid}
              ref={el => { chipRefs.current[field.uid] = el; }}
              draggable={isEditable}
              onDragStart={isEditable ? (e) => handleDragStart(e, field.uid) : undefined}
              onDragOver={isEditable ? (e) => handleDragOver(e, field.uid) : undefined}
              onDrop={isEditable ? (e) => handleDrop(e, field.uid) : undefined}
              onDragEnd={isEditable ? handleDragEnd : undefined}
              onClick={() => handleFieldClick(field)}
              className={`
                group relative flex items-center gap-2 mx-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-100
                ${isInActiveChain ? 'bg-[#eef2ff]' : 'hover:bg-[#f6f6f8]'}
                ${isDragging ? 'opacity-30 scale-[0.97]' : ''}
                ${isDragging && dragBlockUids.size > 1 ? 'border border-dashed border-[#5b5bd6]/30' : ''}
                ${isDragOver ? 'ring-2 ring-[#5b5bd6]/40 ring-inset' : ''}
              `}
            >
              {/* "Moving N fields" badge on the first item of a dragged chain */}
              {isBlockLeader && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 px-2 py-0.5 rounded-full bg-[#5b5bd6] text-white text-[9px] font-semibold whitespace-nowrap shadow-sm">
                  Moving {dragBlockUids.size} linked fields
                </div>
              )}

              {/* Continuous chain accent bar */}
              {barPos && <div className={barClasses} />}

              {/* Sort order number */}
              <span className={`text-[10px] tabular-nums w-4 text-center shrink-0 ${isInActiveChain ? 'text-[#5b5bd6]/60' : 'text-[#c0c0c8]'}`}>
                {field.sortOrder}
              </span>

              {/* Indent for child fields */}
              {isChild && <div className="w-2 shrink-0" />}

              {/* Drag handle (visible on hover when editable) */}
              {isEditable && (
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"
                  className={`shrink-0 opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing ${isInActiveChain ? 'text-[#5b5bd6]/40' : 'text-[#c0c0c8]'}`}>
                  <circle cx="8" cy="4" r="2" /><circle cx="16" cy="4" r="2" />
                  <circle cx="8" cy="12" r="2" /><circle cx="16" cy="12" r="2" />
                  <circle cx="8" cy="20" r="2" /><circle cx="16" cy="20" r="2" />
                </svg>
              )}

              {/* Type icon */}
              <TypeIcon type={field.type} className={`shrink-0 ${isInActiveChain ? 'text-[#5b5bd6]' : 'text-[#8b8d98]'}`} />

              {/* Label + badges */}
              <div className="flex-1 min-w-0 flex items-center gap-1.5">
                <span className={`text-[13px] font-medium truncate ${isInActiveChain ? 'text-[#3e63dd]' : 'text-[#1c2024]'}`}>
                  {field.label}
                </span>
                {isRequired && <span className="text-[#e5484d] text-[11px] font-bold leading-none shrink-0">*</span>}
                {isLocked && (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[#5b5bd6] opacity-60 shrink-0">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0110 0v4" />
                  </svg>
                )}
              </div>

              {/* Right side: type label + link indicator */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] text-[#a0a0a8] font-medium">{ANSWER_TYPE_LABELS[field.type]}</span>
                {currentChild && (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`${isInActiveChain ? 'text-[#5b5bd6]' : 'text-[#c0c0c8]'}`}>
                    <polyline points="7 7 12 12 7 17" /><polyline points="13 7 18 12 13 17" />
                  </svg>
                )}
              </div>

              {/* Edit button on hover */}
              {isEditable && (
                <button
                  onClick={(e) => { e.stopPropagation(); handleEdit(field.uid); }}
                  className="opacity-0 group-hover:opacity-100 absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-md bg-white border border-[#e8e8ec] shadow-sm text-[#8b8d98] hover:text-[#5b5bd6] hover:border-[#c1c8f0] transition-all"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Popovers */}
      {addingField && (
        <AddFieldPopover
          anchorRef={addBtnRef}
          fields={fields}
          onAdd={onAddField}
          onClose={() => setAddingField(false)}
        />
      )}
      {editingField && (
        <EditFieldPopover
          anchorRef={editAnchorRef}
          field={editingField}
          fields={fields}
          groupConfig={groupConfig}
          onUpdate={onUpdateField}
          onRemove={onRemoveField}
          onClose={() => setEditingFieldUid(null)}
        />
      )}
    </div>
  );
}
