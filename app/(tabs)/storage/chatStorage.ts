import AsyncStorage from "@react-native-async-storage/async-storage";

import type { Conversation } from "../types/chat";

const CONVERSATIONS_KEY = "biechat_conversations";
const ACTIVE_CHAT_KEY = "biechat_active_chat";

export async function loadSavedConversations() {
  const savedConversations = await AsyncStorage.getItem(
    CONVERSATIONS_KEY
  );

  const activeChatId = await AsyncStorage.getItem(
    ACTIVE_CHAT_KEY
  );

  return {
    savedConversations,
    activeChatId,
  };
}

export async function saveConversations(
  conversations: Conversation[],
  activeChatId: string
) {
  await AsyncStorage.setItem(
    CONVERSATIONS_KEY,
    JSON.stringify(conversations)
  );

  await AsyncStorage.setItem(
    ACTIVE_CHAT_KEY,
    activeChatId
  );
}

export async function saveActiveChat(
  activeChatId: string
) {
  await AsyncStorage.setItem(
    ACTIVE_CHAT_KEY,
    activeChatId
  );
}