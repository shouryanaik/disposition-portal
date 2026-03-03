import { useMemo, useState } from 'react';
import { computeDiff } from '../data/dispositions';

const FIELD_LABELS = { ticketType: 'Type', reason: 'Reason', subReason: 'Sub Reason', cat: 'Category', desc: 'Description' };
const FIELDS = ['ticketType', 'reason', 'subReason', 'cat', 'desc'];

export default function DiffView({ baseVersion, targetVersion }) {
  const [viewMode, setViewMode] = useState('summary');
  const { pairs, stats } = useMemo(
    () => computeDiff(baseVersion.rows, targetVersion.rows),
    [baseVersion, targetVersion]
  );

  return (
    <div className="flex-1 flex flex-col fade-in overflow-hidden">
      <div className="flex items-center justify-between px-5 py-2 bg-[#f9f9fb] border-b border-[#e8e8ec] shrink-0">
        <div className="flex gap-2 text-[11px] text-[#8b8d98] items-center">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-[3px] bg-[#ddf3e4] inline-block border border-[#b4dfc4]" /> +{stats.added}</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-[3px] bg-[#ffe5e5] inline-block border border-[#f9c6c6]" /> -{stats.removed}</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-[3px] bg-[#fff0c0] inline-block border border-[#e5d590]" /> ~{stats.modified}</span>
          <span className="text-[#d0d0d5]">|</span>
          <span className="tabular">{stats.unchanged} unchanged</span>
          <span className="text-[#d0d0d5]">·</span>
          <span className="text-[#8b8d98]">v{baseVersion.number} → v{targetVersion.number}</span>
        </div>
        <div className="flex bg-[#e8e8ec] rounded-md p-0.5 gap-0.5">
          <button
            onClick={() => setViewMode('summary')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${viewMode === 'summary' ? 'bg-white text-[#1c2024] shadow-sm' : 'text-[#8b8d98] hover:text-[#60646c]'}`}
          >Summary</button>
          <button
            onClick={() => setViewMode('table')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${viewMode === 'table' ? 'bg-white text-[#1c2024] shadow-sm' : 'text-[#8b8d98] hover:text-[#60646c]'}`}
          >Table</button>
        </div>
      </div>

      {viewMode === 'summary'
        ? <SummaryView pairs={pairs} stats={stats} />
        : <TableView pairs={pairs} />
      }
    </div>
  );
}

function SummaryView({ pairs, stats }) {
  const added = pairs.filter(p => p.diff === 'added');
  const removed = pairs.filter(p => p.diff === 'removed');
  const modified = pairs.filter(p => p.diff === 'modified');

  const hasChanges = added.length + removed.length + modified.length > 0;

  return (
    <div className="flex-1 overflow-auto bg-white">
      {!hasChanges ? (
        <div className="py-16 text-center">
          <div className="text-[13px] text-[#60646c] font-medium">No differences</div>
          <div className="text-[12px] text-[#8b8d98] mt-0.5">These versions are identical</div>
        </div>
      ) : (
        <div className="px-5 py-4 space-y-5 max-w-3xl">
          {added.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[12px] font-semibold text-[#18794e]">Added</span>
                <span className="text-[10px] font-semibold text-[#18794e] bg-[#ddf3e4] px-1.5 py-px rounded tabular">{added.length}</span>
              </div>
              <div className="space-y-1">
                {added.map((p, i) => {
                  const row = p.right;
                  return (
                    <div key={i} className="flex items-start gap-2 pl-3 py-1.5 border-l-2 border-[#30a46c] bg-[#f7fdf9] rounded-r-md">
                      <div className="min-w-0">
                        <div className="text-[12px] text-[#1c2024]">
                          <span className="text-[#8b8d98]">{row.ticketType}</span>
                          <span className="text-[#d0d0d5] mx-1">›</span>
                          <span className="font-medium">{row.reason || '—'}</span>
                          <span className="text-[#d0d0d5] mx-1">›</span>
                          <span>{row.subReason || '—'}</span>
                        </div>
                        {row.cat && <span className="text-[11px] text-[#8b8d98] mt-0.5">Category: {row.cat}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {removed.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[12px] font-semibold text-[#cd2b31]">Removed</span>
                <span className="text-[10px] font-semibold text-[#cd2b31] bg-[#ffe5e5] px-1.5 py-px rounded tabular">{removed.length}</span>
              </div>
              <div className="space-y-1">
                {removed.map((p, i) => {
                  const row = p.left;
                  return (
                    <div key={i} className="flex items-start gap-2 pl-3 py-1.5 border-l-2 border-[#e5484d] bg-[#fff8f8] rounded-r-md">
                      <div className="min-w-0 line-through text-[#8b8d98]">
                        <div className="text-[12px]">
                          <span>{row.ticketType}</span>
                          <span className="text-[#d0d0d5] mx-1">›</span>
                          <span>{row.reason || '—'}</span>
                          <span className="text-[#d0d0d5] mx-1">›</span>
                          <span>{row.subReason || '—'}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {modified.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[12px] font-semibold text-[#ad7700]">Modified</span>
                <span className="text-[10px] font-semibold text-[#ad7700] bg-[#fff0c0] px-1.5 py-px rounded tabular">{modified.length}</span>
              </div>
              <div className="space-y-1.5">
                {modified.map((p, i) => {
                  const row = p.right;
                  const base = p.left;
                  return (
                    <div key={i} className="pl-3 py-2 border-l-2 border-[#e5a000] bg-[#fffdf5] rounded-r-md">
                      <div className="text-[12px] text-[#1c2024]">
                        <span className="text-[#8b8d98]">{row.ticketType}</span>
                        <span className="text-[#d0d0d5] mx-1">›</span>
                        <span className="font-medium">{row.reason || '—'}</span>
                        <span className="text-[#d0d0d5] mx-1">›</span>
                        <span>{row.subReason || '—'}</span>
                      </div>
                      <div className="mt-1.5 space-y-0.5">
                        {FIELDS.filter(f => p.changes[f]).map(f => (
                          <div key={f} className="text-[11px] flex items-baseline gap-1.5 pl-1">
                            <span className="text-[#8b8d98] shrink-0">{FIELD_LABELS[f]}:</span>
                            <span className="text-[#cd2b31] line-through">{base[f] || '—'}</span>
                            <span className="text-[#8b8d98]">→</span>
                            <span className="text-[#18794e] font-medium">{row[f] || '—'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {stats.unchanged > 0 && (
            <div className="text-[11px] text-[#8b8d98] pt-1">
              {stats.unchanged} unchanged row{stats.unchanged !== 1 ? 's' : ''} not shown
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TableView({ pairs }) {
  const headers = ['', 'Type', 'Reason', 'Sub Reason', 'Cat', 'Description'];

  return (
    <div className="flex-1 overflow-auto bg-white">
      <table className="disposition-table w-full">
        <thead>
          <tr>{headers.map(h => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {pairs.map((p, i) => {
            const row = p.right || p.left;
            const base = p.left;
            const isDiff = p.diff !== 'unchanged';

            if (p.diff === 'removed') {
              return (
                <tr key={i} className="diff-row-removed">
                  <td className="!w-1 !min-w-1 !max-w-1 !p-0"><div className="w-[3px] h-full bg-[#e5484d] absolute left-0 top-0 bottom-0" /></td>
                  {FIELDS.map(f => (
                    <td key={f}><div className="cell-pad truncate">{base[f] || '—'}</div></td>
                  ))}
                </tr>
              );
            }

            if (p.diff === 'added') {
              return (
                <tr key={i} className="diff-row-added">
                  <td className="!w-1 !min-w-1 !max-w-1 !p-0"><div className="w-[3px] h-full bg-[#30a46c] absolute left-0 top-0 bottom-0" /></td>
                  {FIELDS.map(f => (
                    <td key={f}><div className="cell-pad truncate">{row[f] || '—'}</div></td>
                  ))}
                </tr>
              );
            }

            return (
              <tr key={i} className={p.diff === 'modified' ? 'diff-row-modified' : ''}>
                <td className="!w-1 !min-w-1 !max-w-1 !p-0">
                  {p.diff === 'modified' && <div className="w-[3px] h-full bg-[#e5a000] absolute left-0 top-0 bottom-0" />}
                </td>
                {FIELDS.map(f => {
                  const changed = p.changes[f];
                  return (
                    <td key={f}>
                      {changed ? (
                        <div className="cell-pad">
                          <div>
                            <div className="text-[10px] text-[#cd2b31] line-through leading-tight">{base[f] || '—'}</div>
                            <div className="text-[12px] text-[#18794e] font-medium leading-tight">{row[f] || '—'}</div>
                          </div>
                        </div>
                      ) : (
                        <div className="cell-pad truncate">{row[f] || '—'}</div>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
