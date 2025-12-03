export enum Subject {
  MATHS = 'Mathematics',
  SCIENCE = 'Science',
  SST = 'Social Science',
  ENGLISH = 'English',
  GENERAL = 'General'
}

export enum ChatMode {
  CHAT = 'chat',
  SEARCH = 'search',
  IMAGE_EDIT = 'image_edit'
}

export enum ModelType {
  PRO = 'pro',         // gemini-3-pro-preview
  FAST = 'fast',       // gemini-2.5-flash-lite
  THINKING = 'thinking' // gemini-3-pro-preview with thinking budget
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isError?: boolean;
  image?: string; // Base64 string for user uploaded images or model generated images
  sources?: { uri: string; title: string }[];
  isThinking?: boolean;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  selectedSubject: Subject;
  chatMode: ChatMode;
  modelType: ModelType;
}

export interface GeminiConfig {
  temperature?: number;
  topK?: number;
  topP?: number;
  maxOutputTokens?: number;
}