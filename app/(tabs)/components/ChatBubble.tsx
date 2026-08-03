import { FontAwesome6 } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import {
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import type { ChatMessage } from "../types/chat";

type ChatBubbleProps = Pick<
  ChatMessage,
  "id" | "text" | "sender" | "createdAt"
> & {
  onRegenerate: (messageId: string) => void;
  onEdit: (messageId: string, newText: string) => void;
};

export default function ChatBubble({
  id,
  text,
  sender,
  createdAt,
  onRegenerate,
  onEdit,
}: ChatBubbleProps) {
  const isUser = sender === "user";

  const [showActions, setShowActions] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(text);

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

  return (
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
              onMouseEnter: () => setShowActions(true),
              onMouseLeave: () => setShowActions(false),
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
              onLongPress={() => setShowActions(true)}
              delayLongPress={350}
              style={[
                styles.bubble,
                isUser
                  ? styles.userBubble
                  : styles.botBubble,
              ]}
            >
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
                    onPress={() => onRegenerate(id)}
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
});