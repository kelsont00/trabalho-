export interface Profile {
  id: string;
  name: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  attachments?: string[];
  created_at: string;
}

export interface Slide {
  title: string;
  content: string;
  bullets: string[];
  imageUrl?: string;
}

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface SearchImage {
  url: string;
  alt: string;
}

export interface SearchHistory {
  id: string;
  query: string;
  results: SearchResult[];
  created_at: string;
}

export interface SlideDeck {
  title: string;
  slides: Slide[];
}

export interface UserImage {
  id: string;
  user_id: string;
  prompt: string;
  url: string;
  created_at: string;
}
