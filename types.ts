export interface FortuneResult {
  currentYearFortune: string;
  futureMilestones: Array<{
    year: string;
    event: string;
    description: string;
  }>;
  physiognomyAnalysis: {
    face: string;
    ears: string;
    moles: string;
  };
  personalityColor: {
    colorName: string;
    hexCode: string;
    meaning: string;
  };
  ziWeiSummary: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  isLoading?: boolean;
}

export enum ViewState {
  HOME = 'HOME',
  ANALYZING = 'ANALYZING',
  RESULTS = 'RESULTS',
  ERROR = 'ERROR',
  HISTORY = 'HISTORY',
  DETAIL = 'DETAIL',
}

/**
 * A user-uploaded image, kept with its real MIME type.
 * `data` is the raw base64 payload (no `data:` prefix), `mimeType` comes from
 * the uploaded file — hardcoding image/jpeg breaks png/webp uploads.
 */
export interface ImagePart {
  data: string;
  mimeType: string;
}

export interface UserInput {
  name: string;
  birthDate: string;
  birthTime: string;
  zodiac: string;
  photo: ImagePart | null;
}