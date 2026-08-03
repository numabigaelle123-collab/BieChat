import { FontAwesome6 } from "@expo/vector-icons";
import {
    StyleSheet,
    Text,
    View,
} from "react-native";

import type { ChatMessage } from "../types/chat";

type ChatBubbleProps = Pick<
  ChatMessage,
  "text" | "sender" | "createdAt"
>;

export default function ChatBubble({
  text,
  sender,
  createdAt,
}: ChatBubbleProps) {
  const isUser = sender === "user";

  const time = new Date(createdAt).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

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
        style={[
          styles.bubble,
          isUser
            ? styles.userBubble
            : styles.botBubble,
        ]}
      >
        <Text style={styles.messageText}>{text}</Text>
        <Text style={styles.timeText}>{time}</Text>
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
    marginVertical: 7,
    width: "100%",
  },

  userMessageRow: {
    justifyContent: "flex-end",
  },

  botMessageRow: {
    justifyContent: "flex-start",
  },

  bubble: {
    maxWidth: "75%",
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 7,
    borderRadius: 18,
  },

  botBubble: {
    backgroundColor: "#1F2937",
    borderBottomLeftRadius: 5,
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