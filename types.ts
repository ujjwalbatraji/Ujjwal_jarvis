
export enum JarvisStatus {
  IDLE = 'IDLE',
  LISTENING = 'LISTENING',
  THINKING = 'THINKING',
  SPEAKING = 'SPEAKING',
  ERROR = 'ERROR'
}

export interface Message {
  role: 'user' | 'jarvis';
  content: string;
  timestamp: number;
}

export interface Memory {
  id: string;
  note: string;
  date: string;
}
