
export enum Sender {
  User = 'user',
  Bot = 'bot',
}

export enum MediaType {
  Image = 'image',
  Video = 'video',
  Audio = 'audio',
  Document = 'document',
}

export interface Attachment {
  type: MediaType;
  data: string; // Base64
  mimeType: string;
}

export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
  maps?: {
    uri?: string;
    title?: string;
    placeAnswerSources?: {
        reviewSnippets?: {
            reviewText?: string;
        }[]
    }
  };
}

export interface Message {
  id: string;
  sender: Sender;
  text: string;
  timestamp: Date;
  attachments?: Attachment[];
  groundingChunks?: GroundingChunk[];
  isThinking?: boolean;
}

export enum AnalysisMode {
  QuickScan = 'quick', // Flash + Search
  DeepInvestigation = 'deep', // Pro + Thinking + Tools
}

export interface AppState {
  messages: Message[];
  mode: AnalysisMode;
  isLoading: boolean;
  error: string | null;
}
