/**
 * Dev-only preview harness for the share card.
 * Open http://localhost:3000/preview-card.html after `npm run dev`.
 * Not part of the build — Vite only bundles index.html. Safe to delete.
 */
import { buildShareCard } from '../services/shareCard';
import { HistoryRecord } from '../services/history';
import { MOCK_FORTUNE } from '../services/mock';

const mock: HistoryRecord = {
  id: 'preview-record',
  createdAt: Date.now(),
  input: {
    name: '桑延',
    birthDate: '1995-08-17',
    birthTime: '04:20',
    zodiac: 'Leo',
  },
  result: MOCK_FORTUNE,
  auraThumb: null,
};

const root = document.getElementById('root');
if (root) {
  root.innerHTML = '<p>Rendering share card…</p>';

  buildShareCard(mock)
    .then(blob => {
      const url = URL.createObjectURL(blob);
      root.innerHTML = '';

      const img = document.createElement('img');
      img.src = url;
      img.style.cssText = 'width: min(540px, 100%); border-radius: 12px; display: block;';
      root.appendChild(img);

      const link = document.createElement('a');
      link.href = url;
      link.download = 'share-card-preview.jpg';
      link.textContent = 'Download PNG';
      link.style.cssText = 'display:inline-block; margin-top:16px; color:#7f77dd;';
      root.appendChild(link);
    })
    .catch(error => {
      root.innerHTML = '';
      const p = document.createElement('pre');
      p.style.color = '#e24b4a';
      p.textContent = `Card render failed:\n${String(error)}`;
      root.appendChild(p);
    });
}
