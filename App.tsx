import React, { useRef, useState } from 'react';
import StarBackground from './components/StarBackground';
import ChatWidget from './components/ChatWidget';
import FortuneReport from './components/FortuneReport';
import HistoryList from './components/HistoryList';
import { UserInput, ViewState, FortuneResult } from './types';
import { fileToGenerativePart, generateFortune, generateAuraImage } from './services/geminiService';
import { toFriendlyError } from './services/errors';
import { IS_MOCK, mockFortune, mockAuraImage } from './services/mock';
import {
  HistoryRecord,
  deleteRecord,
  formatRecordDate,
  loadHistory,
  newRecordId,
  saveRecord,
  clearHistory,
} from './services/history';
import { buildShareCard, toThumbnailDataUrl } from './services/shareCard';

// Inlined at build time by vite.config.ts — empty means the whole flow will fail.
// Mock mode doesn't touch the API, so the warning would be noise there.
const API_KEY_MISSING = !IS_MOCK && !process.env.API_KEY;

const ZODIAC_SIGNS = [
  { value: 'Aries', label: 'Aries (白羊座)' },
  { value: 'Taurus', label: 'Taurus (金牛座)' },
  { value: 'Gemini', label: 'Gemini (双子座)' },
  { value: 'Cancer', label: 'Cancer (巨蟹座)' },
  { value: 'Leo', label: 'Leo (狮子座)' },
  { value: 'Virgo', label: 'Virgo (处女座)' },
  { value: 'Libra', label: 'Libra (天秤座)' },
  { value: 'Scorpio', label: 'Scorpio (天蝎座)' },
  { value: 'Sagittarius', label: 'Sagittarius (射手座)' },
  { value: 'Capricorn', label: 'Capricorn (摩羯座)' },
  { value: 'Aquarius', label: 'Aquarius (水瓶座)' },
  { value: 'Pisces', label: 'Pisces (双鱼座)' },
];

const ShareButton: React.FC<{ busy: boolean; onClick: () => void; label?: string }> = ({
  busy,
  onClick,
  label = 'Share card',
}) => (
  <button
    onClick={onClick}
    disabled={busy}
    className="bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-900 font-bold px-6 py-3 rounded-full shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2 disabled:opacity-60 disabled:cursor-wait"
  >
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
      />
    </svg>
    {busy ? 'Rendering…' : label}
  </button>
);

function App() {
  const [viewState, setViewState] = useState<ViewState>(ViewState.HOME);
  const [formData, setFormData] = useState<UserInput>({
    name: '',
    birthDate: '',
    birthTime: '',
    zodiac: 'Aries',
    photo: null,
  });
  const [result, setResult] = useState<FortuneResult | null>(null);
  const [auraImageUrl, setAuraImageUrl] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('Consulting the stars...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isPhotoProcessing, setIsPhotoProcessing] = useState(false);
  const [history, setHistory] = useState<HistoryRecord[]>(() => loadHistory());
  const [currentRecord, setCurrentRecord] = useState<HistoryRecord | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<HistoryRecord | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  // A ref, not state: double-click fires two submits before React re-renders.
  const submittingRef = useRef(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError(null);
    setIsPhotoProcessing(true);
    try {
      const photo = await fileToGenerativePart(file);
      setFormData(prev => ({ ...prev, photo }));
    } catch (err) {
      console.error("Error processing image", err);
      setPhotoError(err instanceof Error ? err.message : 'Could not process that image.');
      setFormData(prev => ({ ...prev, photo: null }));
    } finally {
      setIsPhotoProcessing(false);
    }
  };

  /** Persist the reading without blocking the reveal — a slow thumbnail must not delay RESULTS. */
  const persistReading = (fortune: FortuneResult, aura: string | null) => {
    const base: HistoryRecord = {
      id: newRecordId(),
      createdAt: Date.now(),
      input: {
        name: formData.name,
        birthDate: formData.birthDate,
        birthTime: formData.birthTime,
        zodiac: formData.zodiac,
      },
      result: fortune,
      auraThumb: null,
    };

    void (async () => {
      let record = base;
      if (aura) {
        const thumb = await toThumbnailDataUrl(aura);
        if (thumb) record = { ...base, auraThumb: thumb };
      }
      setCurrentRecord(record);
      setHistory(saveRecord(record));
    })();
  };

  const runAnalysis = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setErrorMessage(null);
    setShareError(null);
    setViewState(ViewState.ANALYZING);

    try {
      // 1. Get Fortune and Physiognomy
      setLoadingMessage("Reading the celestial alignment...");
      const fortuneData = IS_MOCK
        ? await mockFortune()
        : await generateFortune(
            formData.name,
            formData.birthDate,
            formData.birthTime,
            formData.zodiac,
            formData.photo
          );
      setResult(fortuneData);

      // 2. Generate Aura Image based on result
      setLoadingMessage("Manifesting your aura visualization...");
      const auraImage = IS_MOCK
        ? await mockAuraImage(fortuneData.personalityColor.hexCode)
        : await generateAuraImage(
            fortuneData.personalityColor.colorName,
            fortuneData.personalityColor.meaning
          );
      setAuraImageUrl(auraImage);

      setViewState(ViewState.RESULTS);
      persistReading(fortuneData, auraImage);
    } catch (error) {
      console.error(error);
      setErrorMessage(toFriendlyError(error));
      setViewState(ViewState.ERROR);
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAnalysis();
  };

  const handleReset = () => {
    setViewState(ViewState.HOME);
    setResult(null);
    setAuraImageUrl(null);
    setCurrentRecord(null);
    setErrorMessage(null);
    setPhotoError(null);
    setFormData({
      name: '',
      birthDate: '',
      birthTime: '',
      zodiac: 'Aries',
      photo: null
    });
  };

  const openHistory = () => {
    // Re-read so a second tab's writes show up.
    setHistory(loadHistory());
    setViewState(ViewState.HISTORY);
  };

  const openDetail = (record: HistoryRecord) => {
    setSelectedRecord(record);
    setShareError(null);
    setViewState(ViewState.DETAIL);
  };

  const handleDeleteRecord = (id: string) => {
    setHistory(deleteRecord(id));
    if (selectedRecord?.id === id) {
      setSelectedRecord(null);
      setViewState(ViewState.HISTORY);
    }
    if (currentRecord?.id === id) setCurrentRecord(null);
  };

  const handleClearHistory = () => {
    setHistory(clearHistory());
    setSelectedRecord(null);
    setCurrentRecord(null);
  };

  const handleShare = async (record: HistoryRecord) => {
    setIsSharing(true);
    setShareError(null);

    const slug = (record.input.name || 'reading').replace(/[^\w\u4e00-\u9fff-]+/g, '-').toLowerCase();
    const fileName = `ziwei-${slug}.jpg`;

    const download = (blob: Blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
    };

    try {
      const blob = await buildShareCard(record);
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'Zi Wei Mystic',
            text: `${record.input.name || 'My'} destiny report`,
          });
          return;
        } catch (error) {
          // Dismissing the native sheet is not a failure — and not a reason to download.
          if ((error as Error)?.name === 'AbortError') return;
          // NotAllowedError (no user gesture, blocked by policy) etc: fall through.
          console.warn('System share unavailable, downloading the card instead.', error);
        }
      }

      download(blob);
    } catch (error) {
      console.error('Share failed', error);
      setShareError('Could not build the share card. Please try again.');
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div className="min-h-screen text-gray-100 font-sans relative flex flex-col items-center justify-center p-4">
      <StarBackground />

      {IS_MOCK && (
        <div className="fixed top-5 left-5 z-40 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold tracking-wider text-amber-200 backdrop-blur">
          MOCK DATA
        </div>
      )}

      {viewState !== ViewState.HISTORY && viewState !== ViewState.ANALYZING && (
        <button
          onClick={openHistory}
          className="fixed top-5 right-5 z-40 flex items-center gap-2 rounded-full border border-indigo-500/40 bg-slate-900/70 backdrop-blur px-4 py-2 text-xs text-indigo-300 hover:text-white hover:border-indigo-400 transition-all"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          History{history.length > 0 ? ` (${history.length})` : ''}
        </button>
      )}

      {/* Content Container */}
      <div className="relative z-10 w-full max-w-4xl">

        {/* Header */}
        <header className="text-center mb-10 animate-[fadeIn_1s_ease-out]">
          <h1 className="text-4xl md:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-200 drop-shadow-[0_0_10px_rgba(251,191,36,0.3)]">
            Zi Wei Mystic
          </h1>
          <p className="text-indigo-200 mt-2 text-lg tracking-wider uppercase">
            AI-Powered Destiny & Physiognomy
          </p>
        </header>

        {viewState === ViewState.HOME && (
          <>
          {API_KEY_MISSING && (
            <div className="max-w-lg mx-auto mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
              <strong className="font-bold">No API key detected.</strong>{' '}
              Add <code className="font-mono text-amber-100">API_KEY=your_key</code> to{' '}
              <code className="font-mono text-amber-100">.env</code> and restart the dev server —
              nothing below will work until you do.
            </div>
          )}
          <form onSubmit={handleSubmit} className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl max-w-lg mx-auto transform transition-all hover:border-indigo-500/30">
            <div className="space-y-6">
              
              <div>
                <label className="block text-indigo-300 text-sm font-bold mb-2">Your Name</label>
                <input 
                  required
                  type="text" 
                  name="name" 
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full bg-slate-800/50 border border-indigo-500/30 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white placeholder-indigo-400/30"
                  placeholder="Enter your name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-indigo-300 text-sm font-bold mb-2">Birth Date</label>
                  <input 
                    required
                    type="date" 
                    name="birthDate" 
                    value={formData.birthDate}
                    onChange={handleInputChange}
                    className="w-full bg-slate-800/50 border border-indigo-500/30 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white"
                  />
                </div>
                <div>
                  <label className="block text-indigo-300 text-sm font-bold mb-2">Birth Time</label>
                  <input 
                    required
                    type="time" 
                    name="birthTime" 
                    value={formData.birthTime}
                    onChange={handleInputChange}
                    className="w-full bg-slate-800/50 border border-indigo-500/30 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-indigo-300 text-sm font-bold mb-2">Zodiac Sign</label>
                <select 
                  name="zodiac" 
                  value={formData.zodiac}
                  onChange={handleInputChange}
                  className="w-full bg-slate-800/50 border border-indigo-500/30 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white"
                >
                  {ZODIAC_SIGNS.map(z => (
                    <option key={z.value} value={z.value}>{z.label}</option>
                  ))}
                </select>
              </div>

              <div className="border-t border-white/10 pt-4">
                <label className="block text-amber-200 text-sm font-bold mb-2 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                  Face/Ear Photo (Optional)
                </label>
                <p className="text-xs text-indigo-300 mb-3">Upload a clear photo of your face or ear for AI physiognomy analysis.</p>
                <div className="relative group">
                   <input 
                    type="file" 
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={isPhotoProcessing}
                    className="w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                  />
                </div>

                {isPhotoProcessing && (
                  <p className="text-xs text-indigo-300 mt-2">Processing photo…</p>
                )}

                {photoError && (
                  <p className="text-xs text-rose-300 mt-2">{photoError}</p>
                )}

                {formData.photo && !isPhotoProcessing && !photoError && (
                  <div className="flex items-center gap-3 mt-3">
                    <img
                      src={`data:${formData.photo.mimeType};base64,${formData.photo.data}`}
                      alt="Uploaded photo preview"
                      className="w-12 h-12 rounded-lg object-cover border border-white/15"
                    />
                    <span className="text-xs text-emerald-300">Photo ready · scaled to 1024px</span>
                  </div>
                )}
              </div>

              <button 
                type="submit" 
                className="w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 bg-[length:200%_auto] hover:bg-right transition-all duration-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-500/40 transform hover:scale-[1.02] flex justify-center items-center gap-2"
              >
                <span>Reveal Destiny</span>
                <span className="text-xl">✨</span>
              </button>
            </div>
          </form>
          </>
        )}

        {viewState === ViewState.ANALYZING && (
          <div className="flex flex-col items-center justify-center h-96">
            <div className="relative w-32 h-32 mb-8">
              <div className="absolute inset-0 border-4 border-indigo-500/30 rounded-full animate-[spin_4s_linear_infinite]"></div>
              <div className="absolute inset-2 border-4 border-t-purple-400 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-[spin_2s_linear_infinite]"></div>
              <div className="absolute inset-0 flex items-center justify-center text-4xl animate-pulse">
                👁️
              </div>
            </div>
            <h2 className="text-2xl font-serif text-indigo-200 animate-pulse text-center">{loadingMessage}</h2>
          </div>
        )}

        {viewState === ViewState.ERROR && (
          <div className="max-w-lg mx-auto bg-slate-900/70 backdrop-blur-xl border border-rose-500/30 p-8 rounded-3xl shadow-2xl text-center">
            <div className="text-5xl mb-4">🌫️</div>
            <h2 className="text-2xl font-serif text-rose-200 mb-3">The stars are cloudy</h2>
            <p className="text-indigo-200 text-sm leading-relaxed mb-6">{errorMessage}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => void runAnalysis()}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-indigo-500/30 transition-all"
              >
                Try again
              </button>
              <button
                onClick={handleReset}
                className="bg-transparent border border-indigo-500/50 hover:bg-indigo-900/30 text-indigo-300 px-6 py-3 rounded-xl transition-all"
              >
                Start over
              </button>
            </div>
            <p className="text-xs text-indigo-400/60 mt-6">Technical details are in the browser console.</p>
          </div>
        )}

        {viewState === ViewState.RESULTS && result && (
          <div className="pb-20">
            <FortuneReport result={result} auraImageUrl={auraImageUrl} />

            <div className="flex flex-wrap items-center justify-center gap-3 pt-8">
              {currentRecord && (
                <ShareButton busy={isSharing} onClick={() => void handleShare(currentRecord)} />
              )}
              <button
                onClick={handleReset}
                className="bg-transparent border border-indigo-500/50 hover:bg-indigo-900/30 text-indigo-300 px-8 py-3 rounded-full transition-all flex items-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Read Another Destiny
              </button>
            </div>

            {shareError && (
              <p className="text-center text-xs text-rose-300 mt-3">{shareError}</p>
            )}
          </div>
        )}

        {viewState === ViewState.HISTORY && (
          <HistoryList
            records={history}
            onOpen={openDetail}
            onDelete={handleDeleteRecord}
            onClear={handleClearHistory}
            onBack={() => setViewState(ViewState.HOME)}
          />
        )}

        {viewState === ViewState.DETAIL && selectedRecord && (
          <div className="pb-20">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <button
                onClick={openHistory}
                className="text-sm text-indigo-300 hover:text-white border border-indigo-500/40 hover:border-indigo-400 rounded-full px-5 py-2 transition-all flex items-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back to history
              </button>

              <div className="flex items-center gap-3">
                {shareError && <span className="text-xs text-rose-300">{shareError}</span>}
                <ShareButton busy={isSharing} onClick={() => void handleShare(selectedRecord)} />
              </div>
            </div>

            <p className="text-xs text-indigo-400/70 mb-6">
              {selectedRecord.input.name || 'Unknown Seeker'} · {selectedRecord.input.birthDate}{' '}
              {selectedRecord.input.birthTime} · {selectedRecord.input.zodiac} ·{' '}
              {formatRecordDate(selectedRecord.createdAt)}
            </p>

            <FortuneReport result={selectedRecord.result} auraImageUrl={selectedRecord.auraThumb} />
          </div>
        )}
      </div>

      <ChatWidget />
    </div>
  );
}

export default App;
