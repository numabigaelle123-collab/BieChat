import { FontAwesome6 } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import {
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { loadAttachment } from "../storage/attachmentStorage";
import type { ChatMessage } from "../types/chat";

type ChatBubbleProps = Pick<
  ChatMessage,
  | "id"
  | "text"
  | "sender"
  | "createdAt"
  | "attachment"
> & {
  onRegenerate: (messageId: string) => void;
  onEdit: (messageId: string, newText: string) => void;
};

export default function ChatBubble({
  id,
  text,
  sender,
  createdAt,
  attachment,
  onRegenerate,
  onEdit,
}: ChatBubbleProps) {
  const isUser = sender === "user";

  const [showActions, setShowActions] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(text);
  const [imageModalVisible, setImageModalVisible] =
    useState(false);

  const [attachmentData, setAttachmentData] =
    useState<string | null>(null);

  const [attachmentLoading, setAttachmentLoading] =
    useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadSavedAttachment = async () => {
      if (!attachment?.id) {
        setAttachmentData(null);
        return;
      }

      try {
        setAttachmentLoading(true);

        const savedAttachment =
          await loadAttachment(attachment.id);

        if (isMounted) {
          setAttachmentData(
            savedAttachment?.data ?? null
          );
        }
      } catch (error) {
        console.log(
          "Could not load message attachment:",
          error
        );

        if (isMounted) {
          setAttachmentData(null);
        }
      } finally {
        if (isMounted) {
          setAttachmentLoading(false);
        }
      }
    };

    loadSavedAttachment();

    return () => {
      isMounted = false;
    };
  }, [attachment?.id]);

  const time = new Date(createdAt).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  const copyMessage = async () => {
    await Clipboard.setStringAsync(text);

    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 1200);
  };

  const startEditing = () => {
    setEditedText(text);
    setIsEditing(true);
    setShowActions(false);
  };

  const cancelEditing = () => {
    setEditedText(text);
    setIsEditing(false);
  };

  const saveEdit = () => {
    const trimmedText = editedText.trim();

    if (trimmedText === "") {
      return;
    }

    onEdit(id, trimmedText);
    setIsEditing(false);
  };

  const openPdf = async () => {
    if (
      attachment?.type !== "pdf" ||
      !attachmentData
    ) {
      return;
    }

    try {
      if (
        Platform.OS === "web" &&
        typeof window !== "undefined"
      ) {
        const pdfWindow = window.open(
          attachmentData,
          "_blank"
        );

        if (!pdfWindow) {
          alert(
            "Please allow pop-ups so BieChat can open this PDF."
          );
        }

        return;
      }

      const canOpen =
        await Linking.canOpenURL(attachmentData);

      if (canOpen) {
        await Linking.openURL(attachmentData);
      }
    } catch (error) {
      console.log("Could not open PDF:", error);
    }
  };

  const openWordDocument = async () => {
    if (
      attachment?.type !== "docx" ||
      !attachmentData
    ) {
      return;
    }

    try {
      if (
        Platform.OS === "web" &&
        typeof document !== "undefined"
      ) {
        const link = document.createElement("a");

        link.href = attachmentData;
        link.download =
          attachment.name || "biechat-document.docx";

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        return;
      }

      const canOpen =
        await Linking.canOpenURL(attachmentData);

      if (canOpen) {
        await Linking.openURL(attachmentData);
      }
    } catch (error) {
      console.log(
        "Could not open Word document:",
        error
      );
    }
  };

  return (
    <>
      <View
        style={[
          styles.messageRow,
          isUser
            ? styles.userMessageRow
            : styles.botMessageRow,
        ]}
      >
        {!isUser && (
          <View style={styles.botAvatar}>
            <FontAwesome6
              name="glasses"
              size={16}
              color="#60A5FA"
            />
          </View>
        )}

        <View
          style={styles.messageContent}
          {...(Platform.OS === "web"
            ? {
                onMouseEnter: () =>
                  setShowActions(true),
                onMouseLeave: () =>
                  setShowActions(false),
              }
            : {})}
        >
          <Text
            style={[
              styles.senderName,
              isUser
                ? styles.userSenderName
                : styles.botSenderName,
            ]}
          >
            {isUser ? "You" : "BieChat"}
          </Text>

          {isEditing ? (
            <View style={styles.editContainer}>
              <TextInput
                value={editedText}
                onChangeText={setEditedText}
                style={styles.editInput}
                multiline
                autoFocus
                placeholder="Edit your message"
                placeholderTextColor="#94A3B8"
              />

              <View style={styles.editButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={cancelEditing}
                >
                  <Text style={styles.cancelButtonText}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={saveEdit}
                >
                  <Text style={styles.saveButtonText}>
                    Save
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <Pressable
                onLongPress={() =>
                  setShowActions(true)
                }
                delayLongPress={350}
                style={[
                  styles.bubble,
                  isUser
                    ? styles.userBubble
                    : styles.botBubble,
                ]}
              >
                {attachmentLoading && (
                  <View style={styles.loadingAttachment}>
                    <Text style={styles.loadingText}>
                      Loading attachment...
                    </Text>
                  </View>
                )}

                {attachment?.type === "image" &&
                  attachmentData && (
                    <Pressable
                      onPress={() =>
                        setImageModalVisible(true)
                      }
                      style={styles.imageAttachmentButton}
                    >
                      <Image
                        source={{ uri: attachmentData }}
                        style={styles.messageImage}
                        resizeMode="cover"
                      />

                      <View style={styles.openImageLabel}>
                        <FontAwesome6
                          name="expand"
                          size={12}
                          color="white"
                        />

                        <Text style={styles.openImageText}>
                          Open image
                        </Text>
                      </View>
                    </Pressable>
                  )}

                {attachment?.type === "pdf" && (
                  <Pressable
                    style={[
                      styles.pdfAttachment,
                      !attachmentData &&
                        styles.unavailableAttachment,
                    ]}
                    onPress={openPdf}
                    disabled={!attachmentData}
                  >
                    <View style={styles.pdfIcon}>
                      <FontAwesome6
                        name="file-pdf"
                        size={24}
                        color="#F87171"
                      />
                    </View>

                    <View style={styles.pdfDetails}>
                      <Text
                        style={styles.pdfName}
                        numberOfLines={1}
                      >
                        {attachment.name}
                      </Text>

                      <Text style={styles.pdfOpenText}>
                        {attachmentData
                          ? "Click to open PDF"
                          : "PDF unavailable"}
                      </Text>
                    </View>

                    {attachmentData && (
                      <FontAwesome6
                        name="arrow-up-right-from-square"
                        size={13}
                        color="#CBD5E1"
                      />
                    )}
                  </Pressable>
                )}

                {attachment?.type === "docx" && (
                  <Pressable
                    style={[
                      styles.wordAttachment,
                      !attachmentData &&
                        styles.unavailableAttachment,
                    ]}
                    onPress={openWordDocument}
                    disabled={!attachmentData}
                  >
                    <View style={styles.wordIcon}>
                      <FontAwesome6
                        name="file-word"
                        size={24}
                        color="#60A5FA"
                      />
                    </View>

                    <View style={styles.wordDetails}>
                      <Text
                        style={styles.wordName}
                        numberOfLines={1}
                      >
                        {attachment.name}
                      </Text>

                      <Text style={styles.wordOpenText}>
                        {attachmentData
                          ? "Click to download Word document"
                          : "Word document unavailable"}
                      </Text>
                    </View>

                    {attachmentData && (
                      <FontAwesome6
                        name="download"
                        size={14}
                        color="#CBD5E1"
                      />
                    )}
                  </Pressable>
                )}

                <Text style={styles.messageText}>
                  {text}
                </Text>

                <Text style={styles.timeText}>
                  {time}
                </Text>
              </Pressable>

              {showActions && (
                <View
                  style={[
                    styles.actions,
                    isUser
                      ? styles.userActions
                      : styles.botActions,
                  ]}
                >
                  <Pressable
                    onPress={copyMessage}
                    style={styles.actionButton}
                  >
                    <FontAwesome6
                      name="copy"
                      size={14}
                      color="#CBD5E1"
                    />

                    <Text style={styles.actionText}>
                      {copied ? "Copied" : "Copy"}
                    </Text>
                  </Pressable>

                  {isUser && (
                    <Pressable
                      onPress={startEditing}
                      style={styles.actionButton}
                    >
                      <FontAwesome6
                        name="pen"
                        size={13}
                        color="#CBD5E1"
                      />

                      <Text style={styles.actionText}>
                        Edit
                      </Text>
                    </Pressable>
                  )}

                  {!isUser && (
                    <Pressable
                      onPress={() =>
                        onRegenerate(id)
                      }
                      style={styles.actionButton}
                    >
                      <FontAwesome6
                        name="rotate-right"
                        size={13}
                        color="#CBD5E1"
                      />

                      <Text style={styles.actionText}>
                        Regenerate
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
            </>
          )}
        </View>

        {isUser && (
          <View style={styles.userAvatar}>
            <FontAwesome6
              name="user"
              size={14}
              color="white"
            />
          </View>
        )}
      </View>

      <Modal
        visible={imageModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setImageModalVisible(false)
        }
      >
        <View style={styles.modalBackground}>
          <Pressable
            style={styles.modalCloseButton}
            onPress={() =>
              setImageModalVisible(false)
            }
          >
            <FontAwesome6
              name="xmark"
              size={22}
              color="white"
            />
          </Pressable>

          {attachment?.type === "image" &&
            attachmentData && (
              <Image
                source={{ uri: attachmentData }}
                style={styles.fullImage}
                resizeMode="contain"
              />
            )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginVertical: 8,
    width: "100%",
  },

  userMessageRow: {
    justifyContent: "flex-end",
  },

  botMessageRow: {
    justifyContent: "flex-start",
  },

  messageContent: {
    maxWidth: "75%",
  },

  senderName: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },

  botSenderName: {
    color: "#60A5FA",
    marginLeft: 4,
  },

  userSenderName: {
    color: "#93C5FD",
    textAlign: "right",
    marginRight: 4,
  },

  bubble: {
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 7,
    borderRadius: 18,
  },

  botBubble: {
    backgroundColor: "#1F2937",
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: "#374151",
  },

  userBubble: {
    backgroundColor: "#2563EB",
    borderBottomRightRadius: 5,
  },

  messageText: {
    color: "white",
    fontSize: 16,
    lineHeight: 22,
  },

  timeText: {
    color: "#D1D5DB",
    fontSize: 10,
    textAlign: "right",
    marginTop: 5,
  },

  loadingAttachment: {
    paddingVertical: 15,
    paddingHorizontal: 10,
    marginBottom: 10,
    borderRadius: 10,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },

  loadingText: {
    color: "#CBD5E1",
    fontSize: 12,
    fontStyle: "italic",
  },

  imageAttachmentButton: {
    marginBottom: 10,
  },

  messageImage: {
    width: 260,
    height: 190,
    borderRadius: 12,
    backgroundColor: "#111827",
  },

  openImageLabel: {
    position: "absolute",
    right: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },

  openImageText: {
    color: "white",
    fontSize: 11,
    fontWeight: "600",
  },

  pdfAttachment: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    borderWidth: 1,
    borderColor: "#93C5FD",
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    minWidth: 250,
  },

  unavailableAttachment: {
    opacity: 0.6,
  },

  pdfIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#1F2937",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  pdfDetails: {
    flex: 1,
    marginRight: 8,
  },

  pdfName: {
    color: "white",
    fontSize: 14,
    fontWeight: "700",
  },

  pdfOpenText: {
    color: "#CBD5E1",
    fontSize: 11,
    marginTop: 3,
  },

  wordAttachment: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    borderWidth: 1,
    borderColor: "#60A5FA",
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    minWidth: 250,
  },

  wordIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#1F2937",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  wordDetails: {
    flex: 1,
    marginRight: 8,
  },

  wordName: {
    color: "white",
    fontSize: 14,
    fontWeight: "700",
  },

  wordOpenText: {
    color: "#CBD5E1",
    fontSize: 11,
    marginTop: 3,
  },

  actions: {
    flexDirection: "row",
    marginTop: 6,
    gap: 8,
  },

  botActions: {
    justifyContent: "flex-start",
  },

  userActions: {
    justifyContent: "flex-end",
  },

  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: "#172033",
  },

  actionText: {
    color: "#CBD5E1",
    fontSize: 12,
  },

  editContainer: {
    backgroundColor: "#1F2937",
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: "#3B82F6",
  },

  editInput: {
    minWidth: 250,
    minHeight: 80,
    color: "white",
    fontSize: 16,
    lineHeight: 22,
    padding: 10,
    textAlignVertical: "top",
  },

  editButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 8,
  },

  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#374151",
  },

  cancelButtonText: {
    color: "white",
    fontWeight: "600",
  },

  saveButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#2563EB",
  },

  saveButtonText: {
    color: "white",
    fontWeight: "600",
  },

  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#172033",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#3B82F6",
  },

  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#2563EB",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },

  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.92)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  modalCloseButton: {
    position: "absolute",
    top: 35,
    right: 25,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(31, 41, 55, 0.9)",
    justifyContent: "center",
    alignItems: "center",
  },

  fullImage: {
    width: "100%",
    height: "90%",
  },
});