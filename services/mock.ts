import { FortuneResult } from '../types';

/**
 * Demo mode. Enabled by `MOCK=1` in .env.local (or .env), injected at build
 * time via vite.config.ts. Skips every Gemini call so the UI can be exercised
 * without an API key — and so the success path is testable at all.
 */
export const IS_MOCK = process.env.MOCK === '1';

export const MOCK_FORTUNE: FortuneResult = {
  currentYearFortune:
    'A year ruled by the Tian Ji star in your Wealth Palace. Opportunities arrive through people you already trust rather than through cold outreach. Guard your energy in the third lunar month, when the Hua Ji influence makes small misunderstandings expensive.',
  futureMilestones: [
    {
      year: '2027',
      event: 'A quiet promotion',
      description:
        'Recognition arrives without you asking for it, most likely through a project you nearly turned down.',
    },
    {
      year: '2029',
      event: 'Relocation or a second base',
      description:
        'The Travel Palace activates — a move that looks impulsive will turn out to be well timed.',
    },
    {
      year: '2032',
      event: 'Consolidation',
      description:
        'Everything you built between 2027 and 2031 starts compounding instead of scattering.',
    },
  ],
  physiognomyAnalysis: {
    face: 'Broad forehead with a steady jawline.',
    ears: 'Rounded upper helix, thick lobe.',
    moles: 'A small mark near the left brow.',
  },
  personalityColor: {
    colorName: 'Violet Dusk',
    hexCode: '#7F77DD',
    meaning: 'You process the world inwardly before you answer it.',
  },
  ziWeiSummary:
    'Your Life Palace holds Zi Wei in the Wu month, which gives you the temperament of someone who leads without announcing it. The palace of Self is flanked by Tian Fu, so your instinct is to accumulate quietly rather than display. Where most charts show a single dominant star, yours shows a pair in conversation: ambition checked by patience. That tension is the source of both your slow start and your unusual durability. The years ahead reward the long position.',
};

const delay = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

export async function mockFortune(): Promise<FortuneResult> {
  await delay(900);
  return MOCK_FORTUNE;
}

/** Paints a gradient aura locally so the image pipeline gets exercised too. */
export async function mockAuraImage(hex: string): Promise<string> {
  await delay(600);

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');

  const gradient = ctx.createRadialGradient(size * 0.35, size * 0.3, 20, size / 2, size / 2, size * 0.75);
  gradient.addColorStop(0, '#f7d9a8');
  gradient.addColorStop(0.35, hex);
  gradient.addColorStop(1, '#0b1020');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 60; i++) {
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, Math.random() * 2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.5})`;
    ctx.fill();
  }

  return canvas.toDataURL('image/jpeg', 0.85);
}

export async function mockChatReply(): Promise<string> {
  await delay(500);
  return 'The stars are rehearsing, not speaking — this is demo mode, so my answers are fixed. In a live reading I would read your Life Palace before saying anything.';
}
