const styles = {
  IER: 'bg-[#ddf3e4] text-[#18794e]',
  DER: 'bg-[#fff0c0] text-[#ad7700]',
  NER: 'bg-[#ffe5e5] text-[#cd2b31]',
};

export default function CatChip({ cat, onClick, editable }) {
  const label = cat || '\u2014';
  const cls = cat ? styles[cat] : 'bg-[#f0f0f3] text-[#8b8d98]';

  return (
    <span
      className={`cat-chip ${cls} ${editable ? 'cursor-pointer hover:opacity-75 transition-opacity' : ''}`}
      onClick={onClick}
    >
      {label}
    </span>
  );
}
