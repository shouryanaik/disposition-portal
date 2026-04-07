import { useState, useMemo, useCallback, useRef, useEffect, Fragment } from 'react';
import {
  useReactTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel, flexRender,
} from '@tanstack/react-table';
import {
  getLinkedFields, getScopedSuggestions, getFieldConfig,
  ANSWER_TYPE_LABELS, genRowUid, SINGLE_SELECT_TYPES,
} from '../data/dispositions';

const CAT_STYLES = {
  IER: 'text-[#18794e] bg-[#ddf3e4]',
  DER: 'text-[#ad7700] bg-[#fff0c0]',
  NER: 'text-[#cd2b31] bg-[#ffe5e5]',
};

function CatChip({ value }) {
  if (!value) return <span className="text-[#d0d0d5]">&mdash;</span>;
  const cls = CAT_STYLES[value] || 'bg-[#f0f0f3] text-[#8b8d98]';
  return <span className={`cat-chip ${cls}`}>{value}</span>;
}

// ─── Column Filter ──────────────────────────────────────────────────────────

function ColumnFilter({ column, table }) {
  const value = column.getFilterValue() ?? '';
  const allRows = table.getPreFilteredRowModel().rows;

  const options = useMemo(() => {
    const set = new Set();
    for (const row of allRows) {
      const v = row.getValue(column.id);
      if (v) set.add(v);
    }
    return [...set].sort();
  }, [allRows, column.id]);

  return (
    <select
      className="column-filter"
      value={value}
      onChange={e => column.setFilterValue(e.target.value || undefined)}
      onClick={e => e.stopPropagation()}
    >
      <option value="">All</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

// ─── Inline Issue Banner ────────────────────────────────────────────────────

function InlineIssue({ issues, onDismiss }) {
  const isBlock = issues.some(i => i.type === 'block');
  return (
    <div className={`flex items-start gap-2.5 px-4 py-2.5 ${isBlock ? 'bg-[#fff5f5]' : 'bg-[#fffbe5]'} fade-in`}>
      <div className={`shrink-0 mt-0.5 ${isBlock ? 'text-[#e5484d]' : 'text-[#e5a000]'}`}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {isBlock
            ? <><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></>
            : <><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></>
          }
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        {issues.map((issue, i) => (
          <div key={i} className={`text-[12px] leading-relaxed ${isBlock ? 'text-[#cd2b31]' : 'text-[#946800]'}`}>
            {issue.msg}
          </div>
        ))}
      </div>
      <button onClick={onDismiss} className="shrink-0 text-[#8b8d98] hover:text-[#1c2024] mt-0.5">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
      </button>
    </div>
  );
}

// ─── Autocomplete Cell ───────────────────────────────────────────────────────

function AutocompleteCell({ value, suggestions, fixedOptions, isEditable, onChange }) {
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState(value || '');
  const [highlight, setHighlight] = useState(-1);
  const inputRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => { setLocal(value || ''); }, [value]);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) { commit(); }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open, local]);

  const filtered = useMemo(() => {
    const opts = fixedOptions || suggestions || [];
    if (!local) return opts;
    const q = local.toLowerCase();
    return opts.filter(o => o.toLowerCase().includes(q));
  }, [suggestions, fixedOptions, local]);

  const commit = useCallback(() => {
    setOpen(false);
    setHighlight(-1);
    if (fixedOptions && local && !fixedOptions.includes(local)) {
      setLocal(value || '');
      return;
    }
    if (local !== (value || '')) onChange(local);
  }, [local, value, fixedOptions, onChange]);

  if (fixedOptions && !isEditable) {
    return <div className="cell-pad truncate">{value || <span className="text-[#d0d0d5]">&mdash;</span>}</div>;
  }

  if (!isEditable) {
    return <div className="cell-pad truncate" title={value || ''}>{value || <span className="text-[#d0d0d5]">&mdash;</span>}</div>;
  }

  if (fixedOptions) {
    return (
      <select className="cell-edit-select w-full" value={value || ''} onChange={e => onChange(e.target.value)}>
        <option value="">—</option>
        {fixedOptions.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault(); setOpen(true); setHighlight(h => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault(); setHighlight(h => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && highlight >= 0 && filtered[highlight]) {
        setLocal(filtered[highlight]); onChange(filtered[highlight]); setOpen(false); setHighlight(-1);
      } else { commit(); }
    } else if (e.key === 'Escape') {
      setLocal(value || ''); setOpen(false); setHighlight(-1); inputRef.current?.blur();
    } else if (e.key === 'Tab') { commit(); }
  };

  return (
    <div className="relative" ref={wrapRef}>
      <input
        ref={inputRef} type="text" value={local}
        onChange={e => { setLocal(e.target.value); setOpen(true); setHighlight(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={() => { setTimeout(() => { if (!wrapRef.current?.contains(document.activeElement)) commit(); }, 120); }}
        onKeyDown={handleKeyDown}
        className="cell-edit-input w-full" placeholder="Type or select..."
      />
      {open && filtered.length > 0 && (
        <div className="absolute left-0 top-full mt-px w-full max-h-[200px] overflow-auto bg-white border border-[#e8e8ec] rounded-lg shadow-lg shadow-black/8 z-20 py-0.5">
          {filtered.map((opt, i) => (
            <div
              key={opt}
              onMouseDown={e => { e.preventDefault(); setLocal(opt); onChange(opt); setOpen(false); }}
              className={`px-2.5 py-1.5 text-[12px] cursor-pointer transition-colors ${i === highlight ? 'bg-[#eef2ff] text-[#5b5bd6]' : 'text-[#1c2024] hover:bg-[#f8f8fa]'}`}
            >{opt}</div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Metadata Cells ─────────────────────────────────────────────────────────

function MetadataSelectCell({ value, options, isEditable, onChange }) {
  const isMissing = !value;
  if (!isEditable) {
    return <div className={`cell-pad ${isMissing ? 'bg-[#fff5f5]' : ''}`}><CatChip value={value} /></div>;
  }
  return (
    <div className={isMissing ? 'bg-[#fff5f5]' : ''}>
      <select className="cell-edit-select w-full" value={value || ''} onChange={e => onChange(e.target.value)}>
        <option value="">&mdash;</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function MetadataTextCell({ value, isEditable, onChange, label }) {
  const [local, setLocal] = useState(value || '');
  const [editing, setEditing] = useState(false);
  const isMissing = !value;

  useEffect(() => { setLocal(value || ''); }, [value]);
  const commit = () => { setEditing(false); if (local !== (value || '')) onChange(local); };

  if (!isEditable) {
    return (
      <div className={`cell-pad truncate ${isMissing ? 'bg-[#fff5f5]' : ''}`} title={value || ''}>
        {value || <span className="text-[#d0d0d5]">&mdash;</span>}
      </div>
    );
  }

  if (!editing) {
    return (
      <div className={`cell-pad cursor-text truncate ${isMissing ? 'bg-[#fff5f5]' : ''}`} title={value || ''}
        onClick={() => { setLocal(value || ''); setEditing(true); }}>
        {value || <span className="text-[#d0d0d5]">&mdash;</span>}
      </div>
    );
  }

  return (
    <input className="cell-edit-input w-full" type="text" autoFocus value={local}
      onChange={e => setLocal(e.target.value)} onBlur={commit}
      onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setLocal(value || ''); setEditing(false); } }}
      placeholder={label}
    />
  );
}

// ─── Main Table ──────────────────────────────────────────────────────────────

export default function DispositionTable({
  fields, rows, groupConfig, isEditable, globalSearch, issues,
  chainFieldUids, chainRoot, showMetadata = true,
  onUpdateCell, onUpdateMetadata, onAddRow, onRemoveRow,
}) {
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [focusedRowUid, setFocusedRowUid] = useState(null);

  const allLinked = useMemo(() => getLinkedFields(fields), [fields]);
  const linked = useMemo(() => {
    let result = allLinked;
    if (chainFieldUids) {
      const uidSet = new Set(chainFieldUids);
      result = result.filter(f => uidSet.has(f.uid));
    }
    return result.filter(f => SINGLE_SELECT_TYPES.includes(f.type));
  }, [allLinked, chainFieldUids]);

  const metadataFields = showMetadata ? (groupConfig?.metadataFields || []) : [];
  const linkedFieldUids = useMemo(() => linked.map(f => f.uid), [linked]);

  const scopedIssues = useMemo(() => {
    if (!issues || !chainRoot) return issues || [];
    return issues.filter(issue => {
      if (issue.scope === 'metadata') return showMetadata;
      if (issue.chainRoot) return issue.chainRoot === chainRoot;
      return true;
    });
  }, [issues, chainRoot, showMetadata]);

  const issuesByRow = useMemo(() => {
    const map = new Map();
    for (const issue of scopedIssues) {
      if (!issue.rowUid) continue;
      if (!map.has(issue.rowUid)) map.set(issue.rowUid, []);
      map.get(issue.rowUid).push(issue);
    }
    return map;
  }, [scopedIssues]);

  const tableData = useMemo(() => rows.map(row => ({
    ...row, _issues: issuesByRow.get(row.uid) || [],
  })), [rows, issuesByRow]);

  const columns = useMemo(() => {
    const cols = [];

    cols.push({
      id: '_num', size: 44, minSize: 44, maxSize: 44, enableSorting: false, enableColumnFilter: false,
      header: '#',
      cell: ({ row }) => <div className="row-num">{row.index + 1}</div>,
    });

    for (const field of linked) {
      const cfg = getFieldConfig(field, groupConfig);
      cols.push({
        id: field.uid,
        accessorFn: (row) => row.cells[field.uid] || '',
        header: field.label,
        size: 180, minSize: 100,
        meta: { fieldUid: field.uid, fixedOptions: cfg?.fixedOptions || null },
        cell: function LinkedCell({ row, column }) {
          const fieldUid = column.columnDef.meta.fieldUid;
          const fixedOpts = column.columnDef.meta.fixedOptions;
          const parentValues = {};
          for (const lf of linked) {
            if (lf.uid === fieldUid) break;
            parentValues[lf.uid] = row.original.cells[lf.uid] || '';
          }
          const suggestions = fixedOpts ? null : getScopedSuggestions(rows, fields, fieldUid, parentValues, linked);
          return (
            <AutocompleteCell
              value={row.original.cells[fieldUid] || ''}
              suggestions={suggestions} fixedOptions={fixedOpts}
              isEditable={isEditable}
              onChange={val => onUpdateCell(row.original.uid, fieldUid, val)}
            />
          );
        },
      });
    }

    for (const mf of metadataFields) {
      cols.push({
        id: 'meta_' + mf.key,
        accessorFn: (row) => row.metadata?.[mf.key] || '',
        header: mf.label,
        size: mf.type === 'select' ? 110 : 240,
        minSize: mf.type === 'select' ? 80 : 120,
        meta: { metaKey: mf.key },
        enableColumnFilter: mf.type === 'select',
        cell: function MetaCell({ row }) {
          const val = row.original.metadata?.[mf.key] || '';
          if (mf.type === 'select') {
            return <MetadataSelectCell value={val} options={mf.options || []} isEditable={isEditable} onChange={v => onUpdateMetadata(row.original.uid, mf.key, v)} />;
          }
          return <MetadataTextCell value={val} isEditable={isEditable} onChange={v => onUpdateMetadata(row.original.uid, mf.key, v)} label={mf.label} />;
        },
      });
    }

    if (isEditable) {
      cols.push({
        id: '_actions', size: 40, minSize: 40, maxSize: 40, enableSorting: false, enableColumnFilter: false,
        header: '',
        cell: ({ row }) => (
          <div className="flex items-center justify-center h-full">
            <button onClick={(e) => { e.stopPropagation(); onRemoveRow(row.original.uid); }}
              className="w-5 h-5 inline-flex items-center justify-center text-[#c0c0c8] hover:text-[#e5484d] hover:bg-[#ffe5e5] rounded transition-colors" title="Remove row">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
            </button>
          </div>
        ),
      });
    }

    return cols;
  }, [linked, metadataFields, isEditable, fields, rows, groupConfig, onUpdateCell, onUpdateMetadata, onRemoveRow]);

  const globalFilterFn = useCallback((row, _colId, filterValue) => {
    if (!filterValue) return true;
    const q = filterValue.toLowerCase();
    for (const uid of linkedFieldUids) {
      if ((row.original.cells[uid] || '').toLowerCase().includes(q)) return true;
    }
    for (const mf of metadataFields) {
      if ((row.original.metadata?.[mf.key] || '').toLowerCase().includes(q)) return true;
    }
    return false;
  }, [linkedFieldUids, metadataFields]);

  const table = useReactTable({
    data: tableData, columns,
    state: { sorting, columnFilters, globalFilter: globalSearch || '' },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    globalFilterFn,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const visibleRows = table.getRowModel().rows;

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      <div className="table-scroll overflow-auto flex-1">
        <table className="disposition-table" style={{ width: '100%', tableLayout: 'fixed' }}>
          <colgroup>
            {table.getVisibleLeafColumns().map(col => (
              <col key={col.id} style={{ width: col.getSize() }} />
            ))}
          </colgroup>
          <thead>
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id}>
                {hg.headers.map(header => (
                  <th key={header.id}
                    className={header.column.getCanSort() ? 'sortable' : ''}
                    onClick={header.column.getToggleSortingHandler()}>
                    <div className="flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {{ asc: ' ↑', desc: ' ↓' }[header.column.getIsSorted()] ?? ''}
                    </div>
                    {header.column.getCanFilter() && <ColumnFilter column={header.column} table={table} />}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {visibleRows.map(row => {
              const rowIssues = row.original._issues || [];
              const hasBlock = rowIssues.some(i => i.type === 'block');
              const hasWarn = rowIssues.some(i => i.type === 'warn');
              const hasIssues = rowIssues.length > 0;
              const isFocused = focusedRowUid === row.original.uid;
              const colCount = row.getVisibleCells().length;
              return (
                <Fragment key={row.id}>
                  <tr
                    onClick={hasIssues ? () => setFocusedRowUid(isFocused ? null : row.original.uid) : undefined}
                    className={`${hasBlock ? 'row-block' : hasWarn ? 'row-warn' : ''} ${isFocused ? 'row-focused' : ''} ${hasIssues ? 'cursor-pointer' : ''}`}
                  >
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                    ))}
                  </tr>
                  {isFocused && hasIssues && (
                    <tr className="issue-row">
                      <td colSpan={colCount} className="!p-0 !border-r-0 !overflow-visible">
                        <InlineIssue issues={rowIssues} onDismiss={() => setFocusedRowUid(null)} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer with Add Row */}
      <div className="border-t border-[#e8e8ec] px-3 py-2 flex items-center justify-between shrink-0 bg-[#fafafa]">
        {isEditable ? (
          <button onClick={onAddRow} className="flex items-center gap-2 px-3 py-1.5 text-[12px] font-medium text-[#5b5bd6] bg-[#eef2ff] hover:bg-[#dde4ff] rounded-md transition-colors">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Add row
          </button>
        ) : <div />}
        <span className="text-[11px] text-[#8b8d98] tabular">
          {visibleRows.length} row{visibleRows.length !== 1 ? 's' : ''}
          {visibleRows.length < rows.length ? ` (filtered from ${rows.length})` : ''}
        </span>
      </div>
    </div>
  );
}
