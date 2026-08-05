export type MessageAttachment = {
  id: string;
  type: "image" | "pdf" | "docx";
  name: string;
};

export type ChatMessage = {
  id: string;
  text: string;
  sender: "user" | "bot";
  createdAt: number;
  attachment?: MessageAttachment;
};

export type Conversation = {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
  pinned: boolean;
};