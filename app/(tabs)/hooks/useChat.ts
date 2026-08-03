import { useEffect, useState } from "react";

import { requestBieChatReply } from "../services/chatApi";
import {
    loadSavedConversations,
    saveActiveChat,
    saveConversations,
} from "../storage/chatStorage";
import type {
    ChatMessage,
    Conversation,
} from "../types/chat";

const createWelcomeMessage = (): ChatMessage => ({
  id: `${Date.now()}-welcome`,
  text: "👋 Hi! I'm BieChat. How can I help you today?",
  sender: "bot",
  createdAt: Date.now(),
});

const createNewConversation = (): Conversation => ({
  id: Date.now().toString(),
  title: "New Chat",
  messages: [createWelcomeMessage()],
  updatedAt: Date.now(),
});

export function useChat() {
  const [message, setMessage] = useState("");
  const [conversations, setConversations] = useState<
    Conversation[]
  >([]);
  const [activeChatId, setActiveChatId] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const activeConversation = conversations.find(
    (conversation) =>
      conversation.id === activeChatId
  );

  const messages = activeConversation?.messages ?? [];

  useEffect(() => {
    initializeConversations();
  }, []);

  const normalizeConversations = (
    savedConversations: Conversation[]
  ): Conversation[] => {
    return savedConversations.map((conversation) => ({
      ...conversation,
      messages: conversation.messages.map(
        (savedMessage) => ({
          ...savedMessage,
          createdAt:
            savedMessage.createdAt ??
            conversation.updatedAt ??
            Date.now(),
        })
      ),
    }));
  };

  const initializeConversations = async () => {
    try {
      const {
        savedConversations,
        activeChatId: savedActiveChatId,
      } = await loadSavedConversations();

      if (savedConversations) {
        const parsed = normalizeConversations(
          JSON.parse(savedConversations)
        );

        if (parsed.length > 0) {
          setConversations(parsed);

          const activeStillExists = parsed.some(
            (conversation) =>
              conversation.id === savedActiveChatId
          );

          const selectedChatId =
            savedActiveChatId && activeStillExists
              ? savedActiveChatId
              : parsed[0].id;

          setActiveChatId(selectedChatId);
          return;
        }
      }

      await createFirstConversation();
    } catch (error) {
      console.log(
        "Could not load conversations:",
        error
      );

      await createFirstConversation();
    }
  };

  const createFirstConversation = async () => {
    const firstConversation =
      createNewConversation();

    setConversations([firstConversation]);
    setActiveChatId(firstConversation.id);

    await saveConversations(
      [firstConversation],
      firstConversation.id
    );
  };

  const startNewChat = async () => {
    const newConversation =
      createNewConversation();

    const updatedConversations = [
      newConversation,
      ...conversations,
    ];

    setConversations(updatedConversations);
    setActiveChatId(newConversation.id);
    setMessage("");
    setIsTyping(false);

    await saveConversations(
      updatedConversations,
      newConversation.id
    );
  };

  const selectConversation = async (
    conversationId: string
  ) => {
    setActiveChatId(conversationId);
    setMessage("");
    setIsTyping(false);

    await saveActiveChat(conversationId);
  };

  const deleteConversation = async (
    conversationId: string
  ) => {
    const remainingConversations =
      conversations.filter(
        (conversation) =>
          conversation.id !== conversationId
      );

    if (remainingConversations.length === 0) {
      await createFirstConversation();
      return;
    }

    const nextActiveChatId =
      conversationId === activeChatId
        ? remainingConversations[0].id
        : activeChatId;

    setConversations(remainingConversations);
    setActiveChatId(nextActiveChatId);

    await saveConversations(
      remainingConversations,
      nextActiveChatId
    );
  };

  const updateConversation = async (
    conversationId: string,
    updatedMessages: ChatMessage[],
    updatedTitle?: string
  ) => {
    const updatedConversations = conversations
      .map((conversation) => {
        if (conversation.id !== conversationId) {
          return conversation;
        }

        return {
          ...conversation,
          messages: updatedMessages,
          title:
            updatedTitle ?? conversation.title,
          updatedAt: Date.now(),
        };
      })
      .sort(
        (first, second) =>
          second.updatedAt - first.updatedAt
      );

    setConversations(updatedConversations);

    await saveConversations(
      updatedConversations,
      conversationId
    );

    return updatedConversations;
  };

  const sendMessage = async () => {
    const trimmedMessage = message.trim();

    if (
      trimmedMessage === "" ||
      isTyping ||
      !activeConversation
    ) {
      return;
    }

    const conversationId =
      activeConversation.id;

    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      text: trimmedMessage,
      sender: "user",
      createdAt: Date.now(),
    };

    const messagesWithUser = [
      ...activeConversation.messages,
      userMessage,
    ];

    const newTitle =
      activeConversation.title === "New Chat"
        ? trimmedMessage.slice(0, 30)
        : activeConversation.title;

    setMessage("");
    setIsTyping(true);

    let currentConversations =
      await updateConversation(
        conversationId,
        messagesWithUser,
        newTitle
      );

    try {
      const reply = await requestBieChatReply(
        userMessage.text
      );

      const botMessage: ChatMessage = {
        id: `${Date.now()}-bot`,
        text: reply,
        sender: "bot",
        createdAt: Date.now(),
      };

      const messagesWithReply = [
        ...messagesWithUser,
        botMessage,
      ];

      currentConversations =
        currentConversations
          .map((conversation) =>
            conversation.id === conversationId
              ? {
                  ...conversation,
                  messages: messagesWithReply,
                  updatedAt: Date.now(),
                }
              : conversation
          )
          .sort(
            (first, second) =>
              second.updatedAt - first.updatedAt
          );

      setConversations(currentConversations);

      await saveConversations(
        currentConversations,
        conversationId
      );
    } catch (error) {
      console.log("Chat error:", error);

      const errorMessage: ChatMessage = {
        id: `${Date.now()}-error`,
        text: "Unable to connect to AI.",
        sender: "bot",
        createdAt: Date.now(),
      };

      const messagesWithError = [
        ...messagesWithUser,
        errorMessage,
      ];

      currentConversations =
        currentConversations.map(
          (conversation) =>
            conversation.id === conversationId
              ? {
                  ...conversation,
                  messages: messagesWithError,
                  updatedAt: Date.now(),
                }
              : conversation
        );

      setConversations(currentConversations);

      await saveConversations(
        currentConversations,
        conversationId
      );
    } finally {
      setIsTyping(false);
    }
  };

  return {
    message,
    setMessage,
    messages,
    conversations,
    activeChatId,
    isTyping,
    startNewChat,
    selectConversation,
    deleteConversation,
    sendMessage,
  };
}