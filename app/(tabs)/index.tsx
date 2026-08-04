import { FontAwesome6 } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Image,
  Platform,
  Pressable,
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

declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

export default function HomeScreen() {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [selectedImageUri, setSelectedImageUri] =
    useState<string | null>(null);
  const [selectedImageBase64, setSelectedImageBase64] =
    useState<string | null>(null);

  const flatListRef = useRef<FlatList<ChatMessage>>(null);
  const recognitionRef = useRef<any>(null);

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
    togglePinConversation,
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

  const clearSelectedImage = () => {
    setSelectedImageUri(null);
    setSelectedImageBase64(null);
  };

  const handleNewChat = async () => {
    await startNewChat();
    clearSelectedImage();
    setSidebarVisible(false);
  };

  const handleSelectConversation = async (
    conversationId: string
  ) => {
    await selectConversation(conversationId);
    clearSelectedImage();
    setSidebarVisible(false);
  };

  const pickImage = async () => {
    const result =
      await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.8,
        base64: true,
      });

    if (result.canceled) {
      return;
    }

    const asset = result.assets[0];

    setSelectedImageUri(asset.uri);

    if (asset.base64) {
      const mimeType =
        asset.mimeType || "image/jpeg";

      setSelectedImageBase64(
        `data:${mimeType};base64,${asset.base64}`
      );
    } else {
      setSelectedImageBase64(null);
    }
  };

  const handleSendMessage = async () => {
    const sent = await sendMessage(
      selectedImageBase64
    );

    if (sent) {
      clearSelectedImage();
    }
  };

  const startVoiceInput = () => {
    if (Platform.OS !== "web") {
      alert(
        "Voice input for the phone version will be added next."
      );
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Speech recognition is not supported in this browser."
      );
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const spokenText =
        event.results[0][0].transcript;

      setMessage((currentMessage: string) =>
        currentMessage
          ? `${currentMessage} ${spokenText}`
          : spokenText
      );
    };

    recognition.onerror = (event: any) => {
      console.log(
        "Speech recognition error:",
        event.error
      );

      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopVoiceInput = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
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

      {selectedImageUri && (
        <View style={styles.imagePreviewContainer}>
          <Image
            source={{ uri: selectedImageUri }}
            style={styles.imagePreview}
          />

          <Pressable
            style={styles.removeImageButton}
            onPress={clearSelectedImage}
          >
            <FontAwesome6
              name="xmark"
              size={14}
              color="white"
            />
          </Pressable>
        </View>
      )}

      <View style={styles.inputContainer}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={pickImage}
          disabled={isTyping}
        >
          <FontAwesome6
            name="image"
            size={17}
            color="white"
          />
        </TouchableOpacity>

        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder={
            isListening
              ? "Listening..."
              : selectedImageUri
              ? "Ask something about this image..."
              : "Type a message..."
          }
          placeholderTextColor="#888"
          style={styles.input}
          onSubmitEditing={handleSendMessage}
          editable={!isTyping}
        />

        <TouchableOpacity
          style={[
            styles.voiceButton,
            isListening &&
              styles.listeningButton,
          ]}
          onPress={
            isListening
              ? stopVoiceInput
              : startVoiceInput
          }
          disabled={isTyping}
        >
          <FontAwesome6
            name={
              isListening
                ? "stop"
                : "microphone"
            }
            size={17}
            color="white"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            isTyping && styles.disabledButton,
          ]}
          onPress={handleSendMessage}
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
        onTogglePin={togglePinConversation}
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

  imagePreviewContainer: {
    alignSelf: "flex-start",
    marginLeft: 16,
    marginBottom: 8,
    position: "relative",
  },

  imagePreview: {
    width: 120,
    height: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3B82F6",
  },

  removeImageButton: {
    position: "absolute",
    top: -7,
    right: -7,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: "#DC2626",
    justifyContent: "center",
    alignItems: "center",
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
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
    marginHorizontal: 8,
  },

  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#374151",
    justifyContent: "center",
    alignItems: "center",
  },

  voiceButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#374151",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },

  listeningButton: {
    backgroundColor: "#DC2626",
  },

  button: {
    height: 46,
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