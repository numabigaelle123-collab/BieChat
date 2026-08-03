import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import ChatBubble from "./components/ChatBubble";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import { useChat } from "./hooks/useChat";
import type { ChatMessage } from "./types/chat";

export default function HomeScreen() {
  const [sidebarVisible, setSidebarVisible] =
    useState(false);

  const flatListRef =
    useRef<FlatList<ChatMessage>>(null);

  const {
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
    regenerateResponse,
    editMessage,
  } = useChat();

  useEffect(() => {
    if (messages.length === 0) {
      return;
    }

    const timer = setTimeout(() => {
      flatListRef.current?.scrollToEnd({
        animated: true,
      });
    }, 100);

    return () => clearTimeout(timer);
  }, [messages, isTyping]);

  const handleNewChat = async () => {
    await startNewChat();
    setSidebarVisible(false);
  };

  const handleSelectConversation = async (
    conversationId: string
  ) => {
    await selectConversation(conversationId);
    setSidebarVisible(false);
  };

  return (
    <View style={styles.container}>
      <Header
        onMenuPress={() =>
          setSidebarVisible(true)
        }
        onNewChat={handleNewChat}
      />

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messageList}
        renderItem={({ item }) => (
          <ChatBubble
            id={item.id}
            text={item.text}
            sender={item.sender}
            createdAt={item.createdAt}
            onRegenerate={regenerateResponse}
            onEdit={editMessage}
          />
        )}
        ListFooterComponent={
          isTyping ? (
            <View style={styles.typingContainer}>
              <Text style={styles.typingText}>
                BieChat is typing...
              </Text>
            </View>
          ) : null
        }
      />

      <View style={styles.inputContainer}>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Type a message..."
          placeholderTextColor="#888"
          style={styles.input}
          onSubmitEditing={sendMessage}
          editable={!isTyping}
        />

        <TouchableOpacity
          style={[
            styles.button,
            isTyping && styles.disabledButton,
          ]}
          onPress={sendMessage}
          disabled={isTyping}
        >
          <Text style={styles.buttonText}>
            {isTyping ? "..." : "Send"}
          </Text>
        </TouchableOpacity>
      </View>

      <Sidebar
        visible={sidebarVisible}
        conversations={conversations}
        activeChatId={activeChatId}
        onClose={() =>
          setSidebarVisible(false)
        }
        onNewChat={handleNewChat}
        onSelectChat={handleSelectConversation}
        onDeleteChat={deleteConversation}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },

  messageList: {
    flexGrow: 1,
    paddingHorizontal: 15,
    paddingTop: 16,
    paddingBottom: 20,
  },

  typingContainer: {
    alignSelf: "flex-start",
    backgroundColor: "#1F2937",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginVertical: 7,
    marginLeft: 40,
  },

  typingText: {
    color: "#D1D5DB",
    fontSize: 15,
    fontStyle: "italic",
  },

  inputContainer: {
    flexDirection: "row",
    paddingHorizontal: 15,
    paddingTop: 10,
    paddingBottom: 25,
    borderTopWidth: 1,
    borderTopColor: "#1F2937",
    backgroundColor: "#111827",
  },

  input: {
    flex: 1,
    backgroundColor: "#1F2937",
    color: "white",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 20,
    marginRight: 10,
  },

  button: {
    backgroundColor: "#2563EB",
    justifyContent: "center",
    paddingHorizontal: 20,
    borderRadius: 20,
  },

  disabledButton: {
    opacity: 0.6,
  },

  buttonText: {
    color: "white",
    fontWeight: "bold",
  },
});