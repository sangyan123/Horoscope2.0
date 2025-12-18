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
}

export interface UserInput {
  name: string;
  birthDate: string;
  birthTime: string;
  zodiac: string;
  image: File | null;
  imageBase64: string | null;
}