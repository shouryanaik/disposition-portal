import { useMemo } from 'react';
import { computeRowDiff, getLinkedFields, SINGLE_SELECT_TYPES } from '../data/dispositions';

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

function StatBadge({ color, borderColor, count, label }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`w-2.5 h-2.5 rounded-[3px] ${color} inline-block border ${borderColor}`} />
      {label ? `${count} ${label}` : count}
    </span>
  );
}

export default function DiffView({ baseVersion, targetVersion, groupConfig }) {
  const linked = useMemo(() => {
    const fields = targetVersion?.fields || baseVersion?.fields || [];
    return getLinkedFields(fields).filter(f => SINGLE_SELECT_TYPES.includes(f.type));
  }, [baseVersion, targetVersion]);

  const linkedUids = useMemo(() => linked.map(f => f.uid), [linked]);
  const metadataKeys = useMemo(() => (groupConfig?.metadataFields || []).map(f => f.key), [groupConfig]);

  const diff = useMemo(
    () => computeRowDiff(
      baseVersion?.rows || [],
      targetVersion?.rows || [],
      linkedUids,
      metadataKeys,
    ),
    [baseVersion, targetVersion, linkedUids, metadataKeys],
  );

  if (!baseVersion || !targetVersion) {
    return <div className="flex-1 flex items-center justify-center text-[13px] text-[#8b8d98]">Select two versions to compare.</div>;
  }

  const { pairs, stats } = diff;
  const changed = pairs.filter(p => p.diff !== 'unchanged');

  return (
    <div className="flex-1 flex flex-col fade-in overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-2 bg-[#f9f9fb] border-b border-[#e8e8ec] shrink-0">
        <div className="flex gap-4 text-[11px] text-[#8b8d98] items-center">
          <span>v{baseVersion.number} → v{targetVersion.number}</span>
          <span className="text-[#d0d0d5]">|</span>
          <StatBadge color="bg-[#ddf3e4]" borderColor="border-[#b4dfc4]" count={stats.added} label="added" />
          <StatBadge color="bg-[#ffe5e5]" borderColor="border-[#f9c6c6]" count={stats.removed} label="removed" />
          <StatBadge color="bg-[#fff0c0]" borderColor="border-[#e5d590]" count={stats.modified} label="modified" />
          <span className="tabular">{stats.unchanged} unchanged</span>
        </div>
      </div>

      {/* Table diff */}
      {changed.length === 0 ? (
        <div className="flex-1 overflow-auto bg-white py-16 text-center">
          <div className="text-[13px] text-[#60646c] font-medium">No differences</div>
          <div className="text-[12px] text-[#8b8d98] mt-0.5">These versions have identical disposition paths</div>
        </div>
      ) : (
        <div className="flex-1 overflow-auto bg-white">
          <table className="disposition-table" style={{ width: '100%', tableLayout: 'fixed' }}>
            <colgroup>
              <col style={{ width: 44 }} />
              {linked.map(f => <col key={f.uid} style={{ width: 180 }} />)}
              {(groupConfig?.metadataFields || []).map(f => (
                <col key={f.key} style={{ width: f.type === 'select' ? 100 : 220 }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th />
                {linked.map(f => <th key={f.uid}>{f.label}</th>)}
                {(groupConfig?.metadataFields || []).map(f => (
                  <th key={f.key}>{f.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {changed.map((pair, idx) => {
                const row = pair.right || pair.left;
                const rowCls = pair.diff === 'added' ? 'diff-row-added' : pair.diff === 'removed' ? 'diff-row-removed' : 'diff-row-modified';
                const icon = pair.diff === 'added' ? '+' : pair.diff === 'removed' ? '−' : '~';
                const iconColor = pair.diff === 'added' ? 'text-[#18794e]' : pair.diff === 'removed' ? 'text-[#cd2b31]' : 'text-[#ad7700]';

                return (
                  <tr key={pair.right?.uid || pair.left?.uid || idx} className={rowCls}>
                    <td>
                      <div className={`cell-pad justify-center font-mono font-bold text-[12px] ${iconColor}`}>{icon}</div>
                    </td>
                    {linked.map(f => {
                      const val = row.cells[f.uid] || '';
                      const isChanged = pair.changes[f.uid];
                      return (
                        <td key={f.uid}>
                          <div className={`cell-pad truncate ${isChanged ? 'diff-field-changed' : ''}`} title={val}>
                            {val || <span className="text-[#d0d0d5]">&mdash;</span>}
                            {isChanged && pair.left && pair.diff === 'modified' && (
                              <span className="text-[10px] text-[#8b8d98] ml-1 line-through">
                                {pair.left.cells[f.uid] || ''}
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                    {(groupConfig?.metadataFields || []).map(mf => {
                      const val = row.metadata?.[mf.key] || '';
                      const isChanged = pair.changes['meta_' + mf.key];
                      return (
                        <td key={mf.key}>
                          <div className={`cell-pad ${isChanged ? 'diff-field-changed' : ''}`}>
                            {mf.type === 'select' ? (
                              <>
                                <CatChip value={val} />
                                {isChanged && pair.left && pair.diff === 'modified' && (
                                  <span className="ml-1.5 text-[10px]">
                                    <span className="text-[#8b8d98]">←</span>
                                    <CatChip value={pair.left.metadata?.[mf.key] || ''} />
                                  </span>
                                )}
                              </>
                            ) : (
                              <>
                                <span className="truncate">{val || <span className="text-[#d0d0d5]">&mdash;</span>}</span>
                                {isChanged && pair.left && pair.diff === 'modified' && (
                                  <span className="text-[10px] text-[#8b8d98] ml-1 line-through">
                                    {pair.left.metadata?.[mf.key] || ''}
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {stats.unchanged > 0 && (
            <div className="text-[11px] text-[#8b8d98] px-5 py-3">
              {stats.unchanged} unchanged row{stats.unchanged !== 1 ? 's' : ''} not shown
            </div>
          )}
        </div>
      )}
    </div>
  );
}
