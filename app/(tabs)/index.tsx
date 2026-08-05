import { FontAwesome6 } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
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

type PdfAttachment = {
  name: string;
  data: string;
};

export default function HomeScreen() {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const [selectedImageUri, setSelectedImageUri] =
    useState<string | null>(null);

  const [selectedImageBase64, setSelectedImageBase64] =
    useState<string | null>(null);

  const [selectedPdf, setSelectedPdf] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);

  const [selectedPdfData, setSelectedPdfData] =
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
generateImage,
generateWordDocument,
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

  const clearAttachments = () => {
    setSelectedImageUri(null);
    setSelectedImageBase64(null);
    setSelectedPdf(null);
    setSelectedPdfData(null);
  };

  const handleNewChat = async () => {
    await startNewChat();
    clearAttachments();
    setSidebarVisible(false);
  };

  const handleSelectConversation = async (
    conversationId: string
  ) => {
    await selectConversation(conversationId);
    clearAttachments();
    setSidebarVisible(false);
  };

  const readBlobAsDataUrl = (
    blob: Blob
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(
            new Error("The PDF could not be converted.")
          );
        }
      };

      reader.onerror = () => {
        reject(
          reader.error ||
            new Error("The PDF could not be read.")
        );
      };

      reader.readAsDataURL(blob);
    });
  };

  const convertPdfToDataUrl = async (
    asset: DocumentPicker.DocumentPickerAsset
  ) => {
    if (Platform.OS === "web" && asset.file) {
      return readBlobAsDataUrl(asset.file);
    }

    const response = await fetch(asset.uri);

    if (!response.ok) {
      throw new Error(
        "The selected PDF could not be opened."
      );
    }

    const blob = await response.blob();

    return readBlobAsDataUrl(blob);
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

    clearAttachments();
    setSelectedImageUri(asset.uri);

    if (asset.base64) {
      const mimeType =
        asset.mimeType || "image/jpeg";

      setSelectedImageBase64(
        `data:${mimeType};base64,${asset.base64}`
      );
    }
  };

  const pickPdf = async () => {
    try {
      const result =
        await DocumentPicker.getDocumentAsync({
          type: "application/pdf",
          copyToCacheDirectory: true,
          multiple: false,
        });

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];

      clearAttachments();
      setSelectedPdf(asset);

      const pdfData =
        await convertPdfToDataUrl(asset);

      setSelectedPdfData(pdfData);
    } catch (error) {
      console.log("PDF selection error:", error);

      clearAttachments();

      Alert.alert(
        "PDF error",
        "BieChat could not read this PDF. Please try another file."
      );
    }
  };

  const handleSendMessage = async () => {
  const cleanMessage = message.trim();

  const imageGenerationPattern =
    /\b(create|generate|make|draw|design)\b[\s\S]*\b(image|picture|photo|illustration|artwork|logo|poster|flyer)\b/i;

  const wordDocumentPattern =
    /\b(create|generate|make|write|prepare|export|give me)\b[\s\S]*\b(word document|word file|docx|\.docx)\b/i;

  const hasUploadedAttachment =
    Boolean(selectedImageBase64) ||
    Boolean(selectedPdf);

  if (
    wordDocumentPattern.test(cleanMessage) &&
    !hasUploadedAttachment
  ) {
    await generateWordDocument();
    return;
  }

  if (
    imageGenerationPattern.test(cleanMessage) &&
    !hasUploadedAttachment
  ) {
    await generateImage();
    return;
  }

  let pdfAttachment: PdfAttachment | null = null;

  if (selectedPdf) {
    if (!selectedPdfData) {
      Alert.alert(
        "PDF not ready",
        "Please wait a moment and try sending again."
      );
      return;
    }

    pdfAttachment = {
      name: selectedPdf.name,
      data: selectedPdfData,
    };
  }

  const sent = await sendMessage(
    selectedImageBase64,
    pdfAttachment
  );

  if (sent && !selectedPdf) {
    clearAttachments();
  }
};

  const startVoiceInput = () => {
    if (Platform.OS !== "web") {
      Alert.alert(
        "Voice input",
        "Voice input for the phone version will be added next."
      );
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      Alert.alert(
        "Voice input",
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
            attachment={item.attachment}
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
            style={styles.removeAttachmentButton}
            onPress={clearAttachments}
          >
            <FontAwesome6
              name="xmark"
              size={14}
              color="white"
            />
          </Pressable>
        </View>
      )}

      {selectedPdf && (
        <View style={styles.pdfPreviewContainer}>
          <View style={styles.pdfIconContainer}>
            <FontAwesome6
              name="file-pdf"
              size={24}
              color="#F87171"
            />
          </View>

          <View style={styles.pdfTextContainer}>
            <Text
              style={styles.pdfName}
              numberOfLines={1}
            >
              {selectedPdf.name}
            </Text>

            <Text style={styles.pdfLabel}>
              {selectedPdfData
                ? "PDF ready"
                : "Preparing PDF..."}
            </Text>
          </View>

          <Pressable
            style={styles.pdfRemoveButton}
            onPress={clearAttachments}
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
          style={[
            styles.generateButton,
            (isTyping || message.trim() === "") &&
              styles.disabledButton,
          ]}
          onPress={generateImage}
          disabled={
            isTyping || message.trim() === ""
          }
        >
          <FontAwesome6
            name="wand-magic-sparkles"
            size={17}
            color="white"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={pickPdf}
          disabled={isTyping}
        >
          <FontAwesome6
            name="file-pdf"
            size={17}
            color="white"
          />
        </TouchableOpacity>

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
              : selectedPdf
              ? "Ask something about this PDF..."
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
            isTyping &&
              styles.disabledButton,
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

  removeAttachmentButton: {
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

  pdfPreviewContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#1F2937",
    borderWidth: 1,
    borderColor: "#374151",
  },

  pdfIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#374151",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  pdfTextContainer: {
    flex: 1,
  },

  pdfName: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },

  pdfLabel: {
    color: "#9CA3AF",
    fontSize: 12,
    marginTop: 3,
  },

  pdfRemoveButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#DC2626",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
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

  generateButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#7C3AED",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },

  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#374151",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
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