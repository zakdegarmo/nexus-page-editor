export interface DoorData {
  id: number;
  model: string;
  link: string;
  comment?: string;
  modelName?: string;
}

export interface Version {
  id: string;
  name: string;
  content: string;
  createdAt: number;
}

export interface HighlightRule {
  id: string;
  text: string;
  color: string;
}
