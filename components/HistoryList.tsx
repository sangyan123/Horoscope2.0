import React, { useState } from 'react';
import { HistoryRecord, formatRecordDate } from '../services/history';

interface HistoryListProps {
  records: HistoryRecord[];
  onOpen: (record: HistoryRecord) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
  onBack: () => void;
}

const HistoryList: React.FC<HistoryListProps> = ({ records, onOpen, onDelete, onClear, onBack }) => {
  const [confirmingClear, setConfirmingClear] = useState(false);

  return (
    <div className="animate-[fadeIn_0.6s_ease-out] pb-20">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-serif text-amber-100">Your Readings</h2>
          <p className="text-sm text-indigo-300 mt-1">
            {records.length} saved locally in this browser
          </p>
        </div>
        <button
          onClick={onBack}
          className="text-sm text-indigo-300 hover:text-white border border-indigo-500/40 hover:border-indigo-400 rounded-full px-5 py-2 transition-all"
        >
          Back
        </button>
      </div>

      {records.length === 0 ? (
        <div className="bg-slate-900/60 backdrop-blur-md rounded-3xl border border-white/10 p-14 text-center">
          <div className="text-5xl mb-4">📜</div>
          <p className="text-indigo-200 mb-2">No readings yet.</p>
          <p className="text-sm text-indigo-400/70">
            Every reading you generate is saved here automatically.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {records.map(record => (
              <div
                key={record.id}
                onClick={() => onOpen(record)}
                className="group flex items-center gap-4 bg-slate-900/60 backdrop-blur-md rounded-2xl border border-white/10 p-4 cursor-pointer hover:border-indigo-400/40 hover:bg-slate-900/80 transition-all"
              >
                {record.auraThumb ? (
                  <img
                    src={record.auraThumb}
                    alt=""
                    className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
                  />
                ) : (
                  <div
                    className="w-16 h-16 rounded-xl border border-white/10 shrink-0"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${record.result.personalityColor.hexCode}, #0b1020)`,
                    }}
                  />
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-white font-bold truncate">
                    {record.input.name || 'Unknown Seeker'}
                  </p>
                  <p className="text-xs text-indigo-300 mt-1">
                    {record.result.personalityColor.colorName} · {record.input.zodiac}
                  </p>
                  <p className="text-xs text-indigo-400/60 mt-1">{formatRecordDate(record.createdAt)}</p>
                </div>

                <button
                  onClick={event => {
                    event.stopPropagation();
                    onDelete(record.id);
                  }}
                  aria-label={`Delete reading for ${record.input.name}`}
                  className="text-indigo-400/50 hover:text-rose-300 p-2 rounded-lg hover:bg-white/5 transition-colors shrink-0"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>

                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-400/40 group-hover:text-indigo-300 transition-colors shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            ))}
          </div>

          <div className="flex justify-center mt-8">
            {confirmingClear ? (
              <div className="flex items-center gap-3 text-sm">
                <span className="text-indigo-300">Delete all {records.length} readings?</span>
                <button
                  onClick={() => {
                    onClear();
                    setConfirmingClear(false);
                  }}
                  className="text-rose-300 border border-rose-500/40 hover:bg-rose-500/10 rounded-full px-4 py-1.5 transition-colors"
                >
                  Yes, clear
                </button>
                <button
                  onClick={() => setConfirmingClear(false)}
                  className="text-indigo-300 border border-indigo-500/40 hover:bg-indigo-500/10 rounded-full px-4 py-1.5 transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmingClear(true)}
                className="text-xs text-indigo-400/60 hover:text-rose-300 transition-colors"
              >
                Clear all history
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default HistoryList;
