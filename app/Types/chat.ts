export type MessageAttachment =
  | {
      type: "image";
      name: string;
      uri: string;
    }
  | {
      type: "pdf";
      name: string;
      uri: string;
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