import React, { useState } from 'react';
import StarBackground from './components/StarBackground';
import ChatWidget from './components/ChatWidget';
import { UserInput, ViewState, FortuneResult } from './types';
import { fileToGenerativePart, generateFortune, generateAuraImage } from './services/geminiService';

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

function App() {
  const [viewState, setViewState] = useState<ViewState>(ViewState.HOME);
  const [formData, setFormData] = useState<UserInput>({
    name: '',
    birthDate: '',
    birthTime: '',
    zodiac: 'Aries',
    image: null,
    imageBase64: null,
  });
  const [result, setResult] = useState<FortuneResult | null>(null);
  const [auraImageUrl, setAuraImageUrl] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('Consulting the stars...');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64 = await fileToGenerativePart(file);
        setFormData(prev => ({ ...prev, image: file, imageBase64: base64 }));
      } catch (err) {
        console.error("Error processing image", err);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setViewState(ViewState.ANALYZING);

    try {
      // 1. Get Fortune and Physiognomy
      setLoadingMessage("Reading the celestial alignment...");
      const fortuneData = await generateFortune(
        formData.name,
        formData.birthDate,
        formData.birthTime,
        formData.zodiac,
        formData.imageBase64
      );
      setResult(fortuneData);

      // 2. Generate Aura Image based on result
      setLoadingMessage("Manifesting your aura visualization...");
      const auraImage = await generateAuraImage(
        fortuneData.personalityColor.colorName,
        fortuneData.personalityColor.meaning
      );
      setAuraImageUrl(auraImage);

      setViewState(ViewState.RESULTS);
    } catch (error) {
      console.error(error);
      setLoadingMessage("The stars are cloudy today. Please try again.");
      setTimeout(() => setViewState(ViewState.HOME), 3000);
    }
  };

  const handleReset = () => {
    setViewState(ViewState.HOME);
    setResult(null);
    setAuraImageUrl(null);
    setFormData({
      name: '',
      birthDate: '',
      birthTime: '',
      zodiac: 'Aries',
      image: null,
      imageBase64: null
    });
  };

  return (
    <div className="min-h-screen text-gray-100 font-sans relative flex flex-col items-center justify-center p-4">
      <StarBackground />
      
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
                    className="w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer"
                  />
                </div>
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

        {viewState === ViewState.RESULTS && result && (
          <div className="space-y-8 pb-20 animate-[fadeIn_1s_ease-out]">
            
            {/* Top Cards: Aura & Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Aura Image Card */}
              <div className="md:col-span-1 bg-slate-900/60 backdrop-blur-md rounded-3xl overflow-hidden border border-white/10 p-2 shadow-2xl">
                {auraImageUrl ? (
                   <img src={auraImageUrl} alt="Personality Aura" className="w-full h-auto aspect-square rounded-2xl object-cover hover:scale-105 transition-transform duration-700" />
                ) : (
                  <div className="w-full h-full bg-slate-800 flex items-center justify-center">Loading Aura...</div>
                )}
                <div className="p-4 text-center">
                  <h3 className="text-amber-200 font-bold text-xl uppercase tracking-widest">{result.personalityColor.colorName}</h3>
                  <div className="flex items-center justify-center gap-2 mt-2">
                    <div className="w-6 h-6 rounded-full border border-white/20" style={{backgroundColor: result.personalityColor.hexCode}}></div>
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
                <p className="text-lg text-indigo-100 leading-relaxed">
                  {result.ziWeiSummary}
                </p>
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
                  <h4 className="text-indigo-300 font-bold mb-2 uppercase text-xs tracking-wider">Moles & Marks</h4>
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

            {/* Back Button */}
            <div className="flex justify-center pt-8">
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
          </div>
        )}
      </div>

      <ChatWidget />
    </div>
  );
}

export default App;