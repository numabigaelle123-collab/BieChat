import { useEffect, useState } from "react";

import { requestBieChatReply } from "../services/chatApi";
import { requestGeneratedImage } from "../services/imageApi";
import { requestWordDocument } from "../services/wordApi";
import {
  saveAttachment,
} from "../storage/attachmentStorage";
import {
  loadSavedConversations,
  saveActiveChat,
  saveConversations,
} from "../storage/chatStorage";
import type {
  ChatMessage,
  Conversation,
} from "../types/chat";

type PdfAttachment = {
  name: string;
  data: string;
};

const sortConversations = (
  conversations: Conversation[]
) => {
  return [...conversations].sort((first, second) => {
    if (first.pinned !== second.pinned) {
      return first.pinned ? -1 : 1;
    }

    return second.updatedAt - first.updatedAt;
  });
};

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
  pinned: false,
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
    const normalized = savedConversations.map(
      (conversation) => ({
        ...conversation,
        pinned: conversation.pinned ?? false,
        messages: conversation.messages.map(
          (savedMessage) => ({
            ...savedMessage,
            createdAt:
              savedMessage.createdAt ??
              conversation.updatedAt ??
              Date.now(),
          })
        ),
      })
    );

    return sortConversations(normalized);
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

          await saveConversations(
            parsed,
            selectedChatId
          );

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

    const updatedConversations = sortConversations([
      newConversation,
      ...conversations,
    ]);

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

  const togglePinConversation = async (
    conversationId: string
  ) => {
    const updatedConversations = sortConversations(
      conversations.map((conversation) =>
        conversation.id === conversationId
          ? {
              ...conversation,
              pinned: !conversation.pinned,
            }
          : conversation
      )
    );

    setConversations(updatedConversations);

    await saveConversations(
      updatedConversations,
      activeChatId
    );
  };

  const updateAndSaveConversation = async (
    conversationId: string,
    updatedMessages: ChatMessage[],
    updatedTitle?: string
  ) => {
    const updatedConversations = sortConversations(
      conversations.map((conversation) => {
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
    );

    setConversations(updatedConversations);

    await saveConversations(
      updatedConversations,
      conversationId
    );

    return updatedConversations;
  };

  const addBotReply = async (
    conversationId: string,
    messagesBeforeReply: ChatMessage[],
    userText: string,
    currentConversations: Conversation[],
    image?: string | null,
    pdf?: PdfAttachment | null
  ) => {
    const reply = await requestBieChatReply(
      userText,
      image,
      pdf
    );

    const botMessage: ChatMessage = {
      id: `${Date.now()}-bot`,
      text: reply,
      sender: "bot",
      createdAt: Date.now(),
    };

    const messagesWithReply = [
      ...messagesBeforeReply,
      botMessage,
    ];

    const updatedConversations = sortConversations(
      currentConversations.map((conversation) =>
        conversation.id === conversationId
          ? {
              ...conversation,
              messages: messagesWithReply,
              updatedAt: Date.now(),
            }
          : conversation
      )
    );

    setConversations(updatedConversations);

    await saveConversations(
      updatedConversations,
      conversationId
    );
  };

  const sendMessage = async (
    image?: string | null,
    pdf?: PdfAttachment | null
  ) => {
    const trimmedMessage = message.trim();

    const hasImage =
      typeof image === "string" &&
      image.length > 0;

    const hasPdf =
      Boolean(pdf?.name) &&
      Boolean(pdf?.data);

    if (
      (!trimmedMessage && !hasImage && !hasPdf) ||
      isTyping ||
      !activeConversation
    ) {
      return false;
    }

    const conversationId =
      activeConversation.id;

    const displayedText =
      trimmedMessage ||
      (hasPdf
        ? "Please summarize and explain this PDF."
        : "Please describe and explain this image.");

    const attachmentLabel = hasPdf
      ? `📄 ${pdf?.name}\n${displayedText}`
      : hasImage
        ? `📷 ${displayedText}`
        : displayedText;

    setMessage("");
    setIsTyping(true);

    try {
      let savedAttachment:
        | ChatMessage["attachment"]
        | undefined;

      if (hasPdf && pdf) {
        const attachmentId = await saveAttachment({
          name: pdf.name,
          type: "pdf",
          data: pdf.data,
        });

        savedAttachment = {
          id: attachmentId,
          type: "pdf",
          name: pdf.name,
        };
      } else if (hasImage && image) {
        const attachmentId = await saveAttachment({
          name: "Image",
          type: "image",
          data: image,
        });

        savedAttachment = {
          id: attachmentId,
          type: "image",
          name: "Image",
        };
      }

      const userMessage: ChatMessage = {
        id: `${Date.now()}-user`,
        text: attachmentLabel,
        sender: "user",
        createdAt: Date.now(),
        attachment: savedAttachment,
      };

      const messagesWithUser = [
        ...activeConversation.messages,
        userMessage,
      ];

      const newTitle =
        activeConversation.title === "New Chat"
          ? displayedText.slice(0, 30)
          : activeConversation.title;

      const currentConversations =
        await updateAndSaveConversation(
          conversationId,
          messagesWithUser,
          newTitle
        );

      await addBotReply(
        conversationId,
        messagesWithUser,
        displayedText,
        currentConversations,
        image,
        pdf
      );

      return true;
    } catch (error) {
      console.log("Chat error:", error);
      return false;
    } finally {
      setIsTyping(false);
    }
  };

  const generateImage = async () => {
    const prompt = message.trim();

    if (
      prompt === "" ||
      isTyping ||
      !activeConversation
    ) {
      return false;
    }

    const conversationId =
      activeConversation.id;

    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      text: `🎨 Create an image: ${prompt}`,
      sender: "user",
      createdAt: Date.now(),
    };

    const messagesWithUser = [
      ...activeConversation.messages,
      userMessage,
    ];

    const newTitle =
      activeConversation.title === "New Chat"
        ? prompt.slice(0, 30)
        : activeConversation.title;

    setMessage("");
    setIsTyping(true);

    const currentConversations =
      await updateAndSaveConversation(
        conversationId,
        messagesWithUser,
        newTitle
      );

    try {
      const generatedImage =
        await requestGeneratedImage(prompt);

      const attachmentId = await saveAttachment({
        name: "BieChat generated image",
        type: "image",
        data: generatedImage,
      });

      const botMessage: ChatMessage = {
        id: `${Date.now()}-generated-image`,
        text: "Here is the image I created for you.",
        sender: "bot",
        createdAt: Date.now(),
        attachment: {
          id: attachmentId,
          type: "image",
          name: "BieChat generated image",
        },
      };

      const messagesWithGeneratedImage = [
        ...messagesWithUser,
        botMessage,
      ];

      const updatedConversations =
        sortConversations(
          currentConversations.map(
            (conversation) =>
              conversation.id === conversationId
                ? {
                    ...conversation,
                    messages:
                      messagesWithGeneratedImage,
                    updatedAt: Date.now(),
                  }
                : conversation
          )
        );

      setConversations(updatedConversations);

      await saveConversations(
        updatedConversations,
        conversationId
      );

      return true;
    } catch (error) {
      console.log(
        "Image generation error:",
        error
      );

      const errorText =
        error instanceof Error
          ? error.message
          : "BieChat could not generate the image.";

      const errorMessage: ChatMessage = {
        id: `${Date.now()}-image-error`,
        text: errorText,
        sender: "bot",
        createdAt: Date.now(),
      };

      const messagesWithError = [
        ...messagesWithUser,
        errorMessage,
      ];

      const updatedConversations =
        sortConversations(
          currentConversations.map(
            (conversation) =>
              conversation.id === conversationId
                ? {
                    ...conversation,
                    messages: messagesWithError,
                    updatedAt: Date.now(),
                  }
                : conversation
          )
        );

      setConversations(updatedConversations);

      await saveConversations(
        updatedConversations,
        conversationId
      );

      return false;
    } finally {
      setIsTyping(false);
    }
  };
const generateWordDocument = async () => {
  const userRequest = message.trim();

  if (
    userRequest === "" ||
    isTyping ||
    !activeConversation
  ) {
    return false;
  }

  const conversationId = activeConversation.id;

  const userMessage: ChatMessage = {
    id: `${Date.now()}-user`,
    text: userRequest,
    sender: "user",
    createdAt: Date.now(),
  };

  const messagesWithUser = [
    ...activeConversation.messages,
    userMessage,
  ];

  const newTitle =
    activeConversation.title === "New Chat"
      ? userRequest.slice(0, 30)
      : activeConversation.title;

  setMessage("");
  setIsTyping(true);

  const currentConversations =
    await updateAndSaveConversation(
      conversationId,
      messagesWithUser,
      newTitle
    );

  try {
    const generatedDocument =
      await requestWordDocument(userRequest);

    const attachmentId = await saveAttachment({
      name: generatedDocument.name,
      type: "docx",
      data: generatedDocument.data,
    });

    const botMessage: ChatMessage = {
      id: `${Date.now()}-word-document`,
      text:
        "Your Word document is ready.\n\n" +
        generatedDocument.preview,
      sender: "bot",
      createdAt: Date.now(),
      attachment: {
        id: attachmentId,
        type: "docx",
        name: generatedDocument.name,
      },
    };

    const messagesWithDocument = [
      ...messagesWithUser,
      botMessage,
    ];

    const updatedConversations =
      sortConversations(
        currentConversations.map(
          (conversation) =>
            conversation.id === conversationId
              ? {
                  ...conversation,
                  messages: messagesWithDocument,
                  updatedAt: Date.now(),
                }
              : conversation
        )
      );

    setConversations(updatedConversations);

    await saveConversations(
      updatedConversations,
      conversationId
    );

    return true;
  } catch (error) {
    console.log(
      "Word generation error:",
      error
    );

    const errorText =
      error instanceof Error
        ? error.message
        : "BieChat could not create the Word document.";

    const errorMessage: ChatMessage = {
      id: `${Date.now()}-word-error`,
      text: errorText,
      sender: "bot",
      createdAt: Date.now(),
    };

    const messagesWithError = [
      ...messagesWithUser,
      errorMessage,
    ];

    const updatedConversations =
      sortConversations(
        currentConversations.map(
          (conversation) =>
            conversation.id === conversationId
              ? {
                  ...conversation,
                  messages: messagesWithError,
                  updatedAt: Date.now(),
                }
              : conversation
        )
      );

    setConversations(updatedConversations);

    await saveConversations(
      updatedConversations,
      conversationId
    );

    return false;
  } finally {
    setIsTyping(false);
  }
};
  const regenerateResponse = async (
    botMessageId: string
  ) => {
    if (!activeConversation || isTyping) {
      return;
    }

    const botMessageIndex =
      activeConversation.messages.findIndex(
        (savedMessage) =>
          savedMessage.id === botMessageId
      );

    if (botMessageIndex === -1) {
      return;
    }

    let userMessageIndex = botMessageIndex - 1;

    while (
      userMessageIndex >= 0 &&
      activeConversation.messages[userMessageIndex]
        .sender !== "user"
    ) {
      userMessageIndex -= 1;
    }

    if (userMessageIndex < 0) {
      return;
    }

    const userMessage =
      activeConversation.messages[userMessageIndex];

    const conversationId =
      activeConversation.id;

    const messagesBeforeReply =
      activeConversation.messages.slice(
        0,
        botMessageIndex
      );

    setIsTyping(true);

    const currentConversations =
      await updateAndSaveConversation(
        conversationId,
        messagesBeforeReply
      );

    try {
      await addBotReply(
        conversationId,
        messagesBeforeReply,
        userMessage.text,
        currentConversations
      );
    } catch (error) {
      console.log(
        "Could not regenerate response:",
        error
      );
    } finally {
      setIsTyping(false);
    }
  };

  const editMessage = async (
    userMessageId: string,
    newText: string
  ) => {
    const trimmedText = newText.trim();

    if (
      trimmedText === "" ||
      !activeConversation ||
      isTyping
    ) {
      return;
    }

    const userMessageIndex =
      activeConversation.messages.findIndex(
        (savedMessage) =>
          savedMessage.id === userMessageId &&
          savedMessage.sender === "user"
      );

    if (userMessageIndex === -1) {
      return;
    }

    const conversationId =
      activeConversation.id;

    const editedUserMessage: ChatMessage = {
      ...activeConversation.messages[userMessageIndex],
      text: trimmedText,
      createdAt: Date.now(),
    };

    const messagesWithEditedUser = [
      ...activeConversation.messages.slice(
        0,
        userMessageIndex
      ),
      editedUserMessage,
    ];

    const updatedTitle =
      userMessageIndex === 1
        ? trimmedText.slice(0, 30)
        : activeConversation.title;

    setIsTyping(true);

    const currentConversations =
      await updateAndSaveConversation(
        conversationId,
        messagesWithEditedUser,
        updatedTitle
      );

    try {
      await addBotReply(
        conversationId,
        messagesWithEditedUser,
        trimmedText,
        currentConversations
      );
    } catch (error) {
      console.log(
        "Could not edit message:",
        error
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
    togglePinConversation,
    sendMessage,
    generateImage,
generateWordDocument,
regenerateResponse,
    editMessage,
  };
}