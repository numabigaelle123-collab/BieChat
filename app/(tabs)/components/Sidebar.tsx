import { useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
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
  onTogglePin: (conversationId: string) => void;
};

export default function Sidebar({
  visible,
  conversations,
  activeChatId,
  onClose,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onTogglePin,
}: SidebarProps) {
  const [searchText, setSearchText] = useState("");
  const [hoveredChatId, setHoveredChatId] = useState<string | null>(
    null
  );

  const filteredConversations = useMemo(() => {
    const search = searchText.trim().toLowerCase();

    if (search === "") {
      return conversations;
    }

    return conversations.filter((conversation) =>
      conversation.title.toLowerCase().includes(search)
    );
  }, [conversations, searchText]);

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

        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search conversations..."
          placeholderTextColor="#9CA3AF"
          style={styles.searchInput}
        />

        <Text style={styles.sectionTitle}>Conversations</Text>

        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No conversations found.
            </Text>
          }
          renderItem={({ item }) => {
            const showActions =
              Platform.OS !== "web" ||
              hoveredChatId === item.id;

            return (
              <View
                style={[
                  styles.conversationRow,
                  item.id === activeChatId &&
                    styles.activeConversation,
                ]}
                {...(Platform.OS === "web"
                  ? {
                      onMouseEnter: () =>
                        setHoveredChatId(item.id),
                      onMouseLeave: () =>
                        setHoveredChatId(null),
                    }
                  : {})}
              >
                <TouchableOpacity
                  style={styles.conversationButton}
                  onPress={() => onSelectChat(item.id)}
                >
                  <View style={styles.titleRow}>
                    {item.pinned && (
                      <Text style={styles.pinnedIndicator}>📌</Text>
                    )}

                    <Text
                      style={styles.conversationTitle}
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                  </View>
                </TouchableOpacity>

                {showActions && (
                  <View style={styles.actions}>
                    <Pressable
                      style={styles.actionButton}
                      onPress={() => onTogglePin(item.id)}
                    >
                      <Text style={styles.actionIcon}>
                        {item.pinned ? "📍" : "📌"}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={styles.actionButton}
                      onPress={() => onDeleteChat(item.id)}
                    >
                      <Text style={styles.actionIcon}>🗑️</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          }}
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
    width: 320,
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
    marginBottom: 14,
  },

  newChatText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },

  searchInput: {
    backgroundColor: "#1F2937",
    color: "white",
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#374151",
    marginBottom: 20,
  },

  sectionTitle: {
    color: "#9CA3AF",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 12,
  },

  conversationRow: {
    minHeight: 48,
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

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  pinnedIndicator: {
    fontSize: 13,
    marginRight: 6,
  },

  conversationTitle: {
    color: "white",
    fontSize: 15,
    flexShrink: 1,
  },

  actions: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 6,
  },

  actionButton: {
    paddingHorizontal: 5,
    paddingVertical: 8,
  },

  actionIcon: {
    fontSize: 15,
  },

  emptyText: {
    color: "#9CA3AF",
    textAlign: "center",
    marginTop: 20,
  },
});