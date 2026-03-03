import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  createColumnHelper,
} from '@tanstack/react-table';
import { TICKET_TYPES } from '../data/dispositions';

const CATEGORIES = ['IER', 'DER', 'NER'];

const columnHelper = createColumnHelper();

const DEFAULT_SIZES = {
  rowNum: 48, select: 36, ticketType: 100, reason: 220, subReason: 300,
  cat: 90, desc: 300, actions: 44,
};

function ColumnFilter({ column, table }) {
  const value = column.getFilterValue() ?? '';
  const allRows = table.getPreFilteredRowModel().rows;

  const options = useMemo(() => {
    const vals = new Set();
    allRows.forEach(row => {
      const v = row.getValue(column.id);
      if (v != null && v !== '') vals.add(String(v));
    });
    return [...vals].sort();
  }, [allRows, column.id]);

  return (
    <select
      className="column-filter"
      value={value}
      onChange={e => column.setFilterValue(e.target.value || undefined)}
      onClick={e => e.stopPropagation()}
    >
      <option value="">All</option>
      {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
    </select>
  );
}

function EditableCell({ getValue, row, column, table, cell }) {
  const initialValue = getValue();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef(null);
  const meta = table.options.meta;

  useEffect(() => { setValue(initialValue); }, [initialValue]);
  useEffect(() => { if (editing && inputRef.current) { inputRef.current.focus(); inputRef.current.select?.(); } }, [editing]);

  useEffect(() => {
    if (editing) meta?.setEditingCellId?.(cell.id);
    else if (meta?.editingCellId === cell.id) meta?.setEditingCellId?.(null);
  }, [editing]);

  const isRowFocused = meta?.focusedRowUid === row.original.uid;

  if (!meta?.isEditable) {
    return <div className={`cell-pad ${isRowFocused ? '' : 'truncate'}`} title={initialValue || ''}>{initialValue || <span className="text-[#d0d0d5]">&mdash;</span>}</div>;
  }

  if (!editing) {
    return (
      <div className={`cell-pad cursor-text ${isRowFocused ? '' : 'truncate'}`} title={initialValue || ''} onClick={() => setEditing(true)}>
        {initialValue || <span className="text-[#d0d0d5]">&mdash;</span>}
      </div>
    );
  }

  const onBlur = () => {
    setEditing(false);
    if (value !== initialValue) meta.updateCell(row.original.uid, column.id, value);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); onBlur(); }
    if (e.key === 'Escape') { setValue(initialValue); setEditing(false); }
  };

  if (column.id === 'ticketType') {
    return <select ref={inputRef} className="cell-edit-select" value={value} onChange={e => setValue(e.target.value)} onBlur={onBlur}>{TICKET_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select>;
  }

  if (column.id === 'cat') {
    return <select ref={inputRef} className="cell-edit-select" value={value || ''} onChange={e => setValue(e.target.value)} onBlur={onBlur}><option value="">—</option>{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select>;
  }

  if (column.id === 'desc') {
    const autoGrow = (el) => { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } };
    return <textarea ref={(el) => { inputRef.current = el; autoGrow(el); }} className="cell-edit-input resize-none" rows={1} value={value} onChange={e => { setValue(e.target.value); autoGrow(e.target); }} onBlur={onBlur} onKeyDown={e => { if (e.key === 'Escape') { setValue(initialValue); setEditing(false); } }} />;
  }

  return <input ref={inputRef} className="cell-edit-input" type="text" value={value} onChange={e => setValue(e.target.value)} onBlur={onBlur} onKeyDown={onKeyDown} />;
}


function SelectCell({ row, table }) {
  const meta = table.options.meta;
  return (
    <div className="cell-pad justify-center">
      <input
        type="checkbox"
        checked={meta.selected.has(row.original.uid)}
        onChange={(e) => meta.toggleSelect(row.original.uid, e.target.checked)}
        className="w-3.5 h-3.5 rounded-[3px] border-[#d0d0d5] text-[#5b5bd6] focus:ring-[#5b5bd6] focus:ring-offset-0 cursor-pointer"
      />
    </div>
  );
}

function SelectHeader({ table }) {
  const meta = table.options.meta;
  const allRows = table.getRowModel().rows;
  const allSelected = allRows.length > 0 && allRows.every(r => meta.selected.has(r.original.uid));

  return (
    <input
      type="checkbox"
      checked={allSelected}
      onChange={(e) => meta.selectAll(allRows.map(r => r.original.uid), e.target.checked)}
      className="w-3.5 h-3.5 rounded-[3px] border-[#d0d0d5] text-[#5b5bd6] focus:ring-[#5b5bd6] focus:ring-offset-0 cursor-pointer"
    />
  );
}

function InlineIssue({ issue, row, onDismiss }) {
  const isBlock = issue.type === 'block';
  return (
    <div className={`flex items-center gap-2.5 px-4 py-2 ${isBlock ? 'bg-[#fff5f5]' : 'bg-[#fffbe5]'} fade-in`}>
      <span className={`shrink-0 text-[11px] font-semibold px-1.5 py-0.5 rounded ${isBlock ? 'bg-[#e5484d] text-white' : 'bg-[#e5a000] text-white'}`}>
        {isBlock ? 'BLOCK' : 'WARN'}
      </span>
      <span className={`text-[12px] ${isBlock ? 'text-[#cd2b31]' : 'text-[#ad7700]'}`}>
        {issue.msg}
      </span>
      <button onClick={(e) => { e.stopPropagation(); onDismiss(); }} className="ml-auto shrink-0 w-5 h-5 flex items-center justify-center rounded hover:bg-black/5 text-[#8b8d98] transition-colors">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>
  );
}

export default function DispositionTable({
  rows, isEditable, rowIssues, selected, globalSearch,
  onUpdateCell, onToggleSelect, onSelectAll, onRemoveRow, onAddRow,
}) {
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [columnSizing, setColumnSizing] = useState({});
  const [editingCellId, setEditingCellId] = useState(null);
  const [focusedRowUid, setFocusedRowUid] = useState(null);
  const containerRef = useRef(null);
  const tableRef = useRef(null);
  const initializedRef = useRef(false);

  const columns = useMemo(() => {
    const cols = [];

    cols.push(
      columnHelper.display({
        id: 'rowNum', size: DEFAULT_SIZES.rowNum, minSize: 40, maxSize: 56,
        enableResizing: false, enableSorting: false, enableColumnFilter: false,
        header: () => <span className="text-[10px]">#</span>,
        cell: ({ row, table: t }) => {
          const idx = t.getSortedRowModel().rows.indexOf(row);
          const issue = rowIssues[row.original.uid];
          return (
            <div className="cell-pad row-num justify-center gap-1">
              {issue && (
                <span className={`w-[6px] h-[6px] rounded-full shrink-0 ${issue.type === 'block' ? 'bg-[#e5484d]' : 'bg-[#e5a000]'}`} />
              )}
              {idx + 1}
            </div>
          );
        },
      })
    );

    if (isEditable) {
      cols.push(
        columnHelper.display({
          id: 'select', size: DEFAULT_SIZES.select, minSize: 36, maxSize: 36,
          enableResizing: false, enableSorting: false, enableColumnFilter: false,
          header: (props) => <SelectHeader {...props} />,
          cell: (props) => <SelectCell {...props} />,
        })
      );
    }

    cols.push(
      columnHelper.accessor('ticketType', {
        header: 'Type', size: DEFAULT_SIZES.ticketType, minSize: 80,
        cell: EditableCell, filterFn: 'equalsString',
      }),
      columnHelper.accessor('reason', {
        header: 'Reason', size: DEFAULT_SIZES.reason, minSize: 120,
        cell: EditableCell, filterFn: 'equalsString',
      }),
      columnHelper.accessor('subReason', {
        header: 'Sub Reason', size: DEFAULT_SIZES.subReason, minSize: 150,
        cell: EditableCell, filterFn: 'equalsString',
      }),
      columnHelper.accessor('cat', {
        header: 'Cat', size: DEFAULT_SIZES.cat, minSize: 70,
        cell: EditableCell,
        filterFn: (row, columnId, filterValue) => (row.getValue(columnId) || '') === filterValue,
      }),
      columnHelper.accessor('desc', {
        header: 'Description', size: DEFAULT_SIZES.desc, minSize: 150,
        cell: EditableCell, enableColumnFilter: false,
      }),
    );

    if (isEditable) {
      cols.push(
        columnHelper.display({
          id: 'actions', size: DEFAULT_SIZES.actions, minSize: 44, maxSize: 44,
          enableResizing: false, enableSorting: false,
          cell: ({ row }) => (
            <div className="cell-pad justify-center">
              <button
                onClick={() => onRemoveRow(row.original.uid)}
                className="w-5 h-5 flex items-center justify-center text-[#b0b0b8] hover:text-[#e5484d] hover:bg-[#ffe5e5] rounded transition-colors"
                title="Remove"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          ),
        })
      );
    }

    return cols;
  }, [isEditable, rowIssues, onRemoveRow]);

  useEffect(() => {
    if (initializedRef.current || !containerRef.current) return;
    const cw = containerRef.current.offsetWidth;
    if (cw <= 0) return;
    const activeColIds = columns.map(c => c.id ?? c.accessorKey);
    const defaultTotal = activeColIds.reduce((sum, id) => sum + (DEFAULT_SIZES[id] ?? 150), 0);
    const scale = cw / defaultTotal;
    const sizing = {};
    for (const id of activeColIds) sizing[id] = Math.round((DEFAULT_SIZES[id] ?? 150) * scale);
    setColumnSizing(sizing);
    initializedRef.current = true;
  }, [columns]);

  const handleColumnSizingChange = useCallback((updater) => {
    setColumnSizing(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const t = tableRef.current;
      if (!t) return next;
      const resizingId = t.getState().columnSizingInfo.isResizingColumn;
      if (!resizingId) return next;
      const cols = t.getVisibleLeafColumns();
      const idx = cols.findIndex(c => c.id === resizingId);
      if (idx < 0 || idx >= cols.length - 1) return next;
      const neighbor = cols[idx + 1];
      if (!neighbor.getCanResize()) return next;
      const oldSize = prev[resizingId] ?? cols[idx].columnDef.size ?? 150;
      const newSize = next[resizingId] ?? oldSize;
      const delta = newSize - oldSize;
      const neighborOldSize = prev[neighbor.id] ?? neighbor.columnDef.size ?? 150;
      const neighborMin = neighbor.columnDef.minSize ?? 60;
      let neighborNewSize = neighborOldSize - delta;
      if (neighborNewSize < neighborMin) {
        neighborNewSize = neighborMin;
        next[resizingId] = oldSize + (neighborOldSize - neighborNewSize);
      }
      const resizingMin = cols[idx].columnDef.minSize ?? 60;
      if ((next[resizingId] ?? newSize) < resizingMin) {
        next[resizingId] = resizingMin;
        neighborNewSize = neighborOldSize;
      }
      return { ...next, [neighbor.id]: neighborNewSize };
    });
  }, []);

  const globalFilterFn = useCallback((row, _columnId, filterValue) => {
    if (!filterValue) return true;
    const q = filterValue.toLowerCase();
    return ['ticketType', 'reason', 'subReason', 'cat', 'desc'].some(f => {
      const val = row.original[f];
      return val && String(val).toLowerCase().includes(q);
    });
  }, []);

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, columnFilters, columnSizing, globalFilter: globalSearch || '' },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnSizingChange: handleColumnSizingChange,
    globalFilterFn,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    columnResizeMode: 'onChange',
    enableColumnResizing: true,
    meta: { isEditable, selected, editingCellId, setEditingCellId, focusedRowUid, updateCell: onUpdateCell, toggleSelect: onToggleSelect, selectAll: onSelectAll },
  });
  tableRef.current = table;

  if (rows.length === 0) {
    return (
      <div ref={containerRef} className="flex-1 bg-white border-t border-[#e8e8ec]">
        <div className="py-16 text-center">
          <div className="text-[#d0d0d5] mb-2">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
          </div>
          <div className="text-[13px] text-[#60646c] font-medium">No dispositions</div>
          <div className="text-[12px] text-[#8b8d98] mt-0.5">Add rows to start building this version</div>
        </div>
        {isEditable && (
          <div className="border-t border-[#e8e8ec] px-3 py-1.5">
            <button onClick={onAddRow} className="flex items-center gap-1.5 text-[12px] text-[#8b8d98] hover:text-[#5b5bd6] transition-colors py-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Insert row
            </button>
          </div>
        )}
      </div>
    );
  }

  const visibleRows = table.getRowModel().rows;

  return (
    <div ref={containerRef} className="flex-1 flex flex-col bg-white border-t border-[#e8e8ec] overflow-hidden">
      <div className="table-scroll overflow-auto flex-1">
        <table className="disposition-table" style={{ width: '100%', minWidth: table.getCenterTotalSize(), tableLayout: 'fixed' }}>
          <colgroup>
            {table.getVisibleLeafColumns().map(col => <col key={col.id} style={{ width: col.getSize() }} />)}
          </colgroup>
          <thead>
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id}>
                {hg.headers.map(header => (
                  <th key={header.id} className={header.column.getCanSort() ? 'sortable' : ''} onClick={header.column.getToggleSortingHandler()}>
                    <div className="flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {{ asc: ' ↑', desc: ' ↓' }[header.column.getIsSorted()] ?? ''}
                    </div>
                    {header.column.getCanFilter() && <ColumnFilter column={header.column} table={table} />}
                    {header.column.getCanResize() && (
                      <div
                        onMouseDown={header.getResizeHandler()}
                        onTouchStart={header.getResizeHandler()}
                        className={`resizer ${header.column.getIsResizing() ? 'isResizing' : ''}`}
                      />
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {visibleRows.map(row => {
              const issue = rowIssues[row.original.uid];
              const isSel = selected.has(row.original.uid);
              const isFocused = focusedRowUid === row.original.uid;
              const colCount = row.getVisibleCells().length;
              return (
                <React.Fragment key={row.id}>
                  <tr
                    onClick={() => setFocusedRowUid(isFocused ? null : row.original.uid)}
                    className={`cursor-pointer ${issue?.type === 'block' ? 'row-block' : issue?.type === 'warn' ? 'row-warn' : ''} ${isSel ? 'selected' : ''} ${isFocused ? 'row-focused' : ''}`}
                  >
                    {row.getVisibleCells().map(cell => {
                      const isEditing = editingCellId === cell.id;
                      return (
                        <td key={cell.id} className={isEditing ? 'cell-editing' : ''} onClick={isEditing ? (e) => e.stopPropagation() : undefined}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                  {isFocused && issue && (
                    <tr className="issue-row">
                      <td colSpan={colCount} className="!p-0 !border-r-0 !overflow-visible">
                        <InlineIssue issue={issue} row={row.original} onDismiss={() => setFocusedRowUid(null)} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Footer */}
      <div className="border-t border-[#e8e8ec] px-3 py-1.5 flex items-center justify-between shrink-0 bg-white">
        {isEditable ? (
          <button onClick={onAddRow} className="flex items-center gap-1.5 text-[12px] text-[#8b8d98] hover:text-[#5b5bd6] transition-colors py-0.5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Insert row
          </button>
        ) : (
          <span />
        )}
        <span className="text-[11px] text-[#8b8d98] tabular">
          {visibleRows.length} rows{visibleRows.length < rows.length ? ` (filtered from ${rows.length})` : ''}
        </span>
      </div>
    </div>
  );
}
