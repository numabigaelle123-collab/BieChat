import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import type { Conversation } from "../types/chat";

type SidebarProps = {
  visible: boolean;
  conversations: Conversation[];
  activeChatId: string;
  onClose: () => void;
  onNewChat: () => void;
  onSelectChat: (conversationId: string) => void;
  onDeleteChat: (conversationId: string) => void;
};

export default function Sidebar({
  visible,
  conversations,
  activeChatId,
  onClose,
  onNewChat,
  onSelectChat,
  onDeleteChat,
}: SidebarProps) {
  if (!visible) {
    return null;
  }

  return (
    <View style={styles.overlay}>
      <View style={styles.sidebar}>
        <View style={styles.header}>
          <Text style={styles.title}>BieChat</Text>

          <TouchableOpacity onPress={onClose}>
            <Text style={styles.closeButton}>✕</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.newChatButton}
          onPress={onNewChat}
        >
          <Text style={styles.newChatText}>+ New Chat</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Conversations</Text>

        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View
              style={[
                styles.conversationRow,
                item.id === activeChatId &&
                  styles.activeConversation,
              ]}
            >
              <TouchableOpacity
                style={styles.conversationButton}
                onPress={() => onSelectChat(item.id)}
              >
                <Text
                  style={styles.conversationTitle}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onDeleteChat(item.id)}
              >
                <Text style={styles.deleteButton}>🗑️</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      </View>

      <TouchableOpacity
        style={styles.backdrop}
        onPress={onClose}
        activeOpacity={1}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    zIndex: 100,
  },

  sidebar: {
    width: 300,
    height: "100%",
    backgroundColor: "#111827",
    paddingTop: 55,
    paddingHorizontal: 16,
    borderRightWidth: 1,
    borderRightColor: "#374151",
  },

  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },

  title: {
    color: "white",
    fontSize: 22,
    fontWeight: "bold",
  },

  closeButton: {
    color: "white",
    fontSize: 22,
  },

  newChatButton: {
    backgroundColor: "#2563EB",
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 28,
  },

  newChatText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },

  sectionTitle: {
    color: "#9CA3AF",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 12,
  },

  conversationRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1F2937",
    borderRadius: 9,
    paddingHorizontal: 10,
    marginBottom: 8,
  },

  activeConversation: {
    backgroundColor: "#374151",
    borderWidth: 1,
    borderColor: "#60A5FA",
  },

  conversationButton: {
    flex: 1,
    paddingVertical: 13,
  },

  conversationTitle: {
    color: "white",
    fontSize: 15,
  },

  deleteButton: {
    fontSize: 16,
    paddingLeft: 8,
  },
});