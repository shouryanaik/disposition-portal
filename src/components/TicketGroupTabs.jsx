import { TICKET_GROUPS } from '../data/dispositions';

export default function TicketGroupTabs({ activeGroup, onSelect }) {
  return (
    <div className="px-6 pt-4 pb-0">
      <div className="flex gap-0 border-b border-[#e8e8ec]">
        {TICKET_GROUPS.map(g => (
          <button
            key={g}
            onClick={() => onSelect(g)}
            className={`relative px-3 pb-2 pt-1 text-[12px] font-medium transition-colors ${
              g === activeGroup
                ? 'text-[#1c2024]'
                : 'text-[#8b8d98] hover:text-[#60646c]'
            }`}
          >
            {g}
            {g === activeGroup && (
              <span className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-[#1c2024] rounded-full" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
