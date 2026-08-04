export type ChatMessage = {
  id: string;
  text: string;
  sender: "user" | "bot";
  createdAt: number;
};

export type Conversation = {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
  pinned: boolean;
};