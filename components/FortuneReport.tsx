import React from 'react';
import { FortuneResult } from '../types';

interface FortuneReportProps {
  result: FortuneResult;
  auraImageUrl: string | null;
}

/** Shared report body — rendered both after a fresh reading and from history. */
const FortuneReport: React.FC<FortuneReportProps> = ({ result, auraImageUrl }) => {
  return (
    <div className="space-y-8 animate-[fadeIn_1s_ease-out]">
      {/* Top Cards: Aura & Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Aura Image Card */}
        <div className="md:col-span-1 bg-slate-900/60 backdrop-blur-md rounded-3xl overflow-hidden border border-white/10 p-2 shadow-2xl">
          {auraImageUrl ? (
            <img
              src={auraImageUrl}
              alt="Personality Aura"
              className="w-full h-auto aspect-square rounded-2xl object-cover hover:scale-105 transition-transform duration-700"
            />
          ) : (
            <div className="w-full aspect-square bg-slate-800 rounded-2xl flex items-center justify-center text-sm text-indigo-300">
              No aura image
            </div>
          )}
          <div className="p-4 text-center">
            <h3 className="text-amber-200 font-bold text-xl uppercase tracking-widest">
              {result.personalityColor.colorName}
            </h3>
            <div className="flex items-center justify-center gap-2 mt-2">
              <div
                className="w-6 h-6 rounded-full border border-white/20"
                style={{ backgroundColor: result.personalityColor.hexCode }}
              ></div>
              <span className="text-sm text-indigo-200 font-mono">{result.personalityColor.hexCode}</span>
            </div>
            <p className="text-xs text-indigo-300 mt-2 italic">"{result.personalityColor.meaning}"</p>
          </div>
        </div>

        {/* Zi Wei Summary */}
        <div className="md:col-span-2 bg-slate-900/60 backdrop-blur-md rounded-3xl p-8 border border-white/10 shadow-2xl flex flex-col justify-center">
          <h2 className="text-3xl font-serif text-transparent bg-clip-text bg-gradient-to-r from-purple-200 to-indigo-200 mb-4">
            The Stars Speak
          </h2>
          <p className="text-lg text-indigo-100 leading-relaxed">{result.ziWeiSummary}</p>
          <div className="mt-6 p-4 bg-indigo-900/30 rounded-xl border border-indigo-500/20">
            <h4 className="text-amber-200 font-bold mb-2">Current Year Fortune</h4>
            <p className="text-indigo-200 text-sm">{result.currentYearFortune}</p>
          </div>
        </div>
      </div>

      {/* Physiognomy Section */}
      <div className="bg-slate-900/60 backdrop-blur-md rounded-3xl p-8 border border-white/10 shadow-2xl">
        <h3 className="text-2xl font-serif text-amber-100 mb-6 flex items-center gap-2">
          <span className="text-3xl">👺</span> Physiognomy Analysis
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/5 p-6 rounded-2xl hover:bg-white/10 transition-colors">
            <h4 className="text-indigo-300 font-bold mb-2 uppercase text-xs tracking-wider">Face Shape</h4>
            <p className="text-gray-300 text-sm">{result.physiognomyAnalysis.face}</p>
          </div>
          <div className="bg-white/5 p-6 rounded-2xl hover:bg-white/10 transition-colors">
            <h4 className="text-indigo-300 font-bold mb-2 uppercase text-xs tracking-wider">Ears</h4>
            <p className="text-gray-300 text-sm">{result.physiognomyAnalysis.ears}</p>
          </div>
          <div className="bg-white/5 p-6 rounded-2xl hover:bg-white/10 transition-colors">
            <h4 className="text-indigo-300 font-bold mb-2 uppercase text-xs tracking-wider">Moles &amp; Marks</h4>
            <p className="text-gray-300 text-sm">{result.physiognomyAnalysis.moles}</p>
          </div>
        </div>
      </div>

      {/* Future Timeline */}
      <div className="bg-slate-900/60 backdrop-blur-md rounded-3xl p-8 border border-white/10 shadow-2xl">
        <h3 className="text-2xl font-serif text-amber-100 mb-6 flex items-center gap-2">
          <span className="text-3xl">⏳</span> Future Milestones
        </h3>
        <div className="relative border-l-2 border-indigo-500/30 ml-4 space-y-8">
          {result.futureMilestones.map((milestone, idx) => (
            <div key={idx} className="relative pl-8">
              <div className="absolute -left-[9px] top-0 w-4 h-4 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>
              <h4 className="text-xl font-bold text-white mb-1">{milestone.year}</h4>
              <h5 className="text-amber-200 font-serif mb-2">{milestone.event}</h5>
              <p className="text-indigo-200 text-sm leading-relaxed">{milestone.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FortuneReport;
