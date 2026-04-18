export interface Book {
  id: string;
  title: string;
  author: string;
  summary: string;
  genre: string[];
  rating?: number;
  status: 'to-read' | 'reading' | 'completed';
  coverUrl?: string;
  addedAt: string;
  mood?: string;
}

export interface UserPreferences {
  favoriteGenres: string[];
  favoriteAuthors: string[];
  dislikedGenres: string[];
  readingGoal: number; // books per year
}

export type Tab = 'discover' | 'library' | 'challenge' | 'chat' | 'settings';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface RecommendationRequest {
  mood: string;
  currentInterest?: string;
}
