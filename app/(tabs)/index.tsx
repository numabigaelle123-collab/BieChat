import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type ChatMessage = {
  id: string;
  text: string;
  sender: "user" | "bot";
};

const WELCOME_MESSAGE: ChatMessage = {
  id: "1",
  text: "👋 Hi! I'm BieChat. How can I help you today?",
  sender: "bot",
};

export default function HomeScreen() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    const loadMessages = async () => {
      try {
        const saved = await AsyncStorage.getItem("biechat_messages");

        if (saved) {
          setMessages(JSON.parse(saved));
        } else {
          setMessages([WELCOME_MESSAGE]);
        }
      } catch (error) {
        console.log("Could not load messages:", error);
        setMessages([WELCOME_MESSAGE]);
      }
    };

    loadMessages();
  }, []);

  const saveMessages = async (newMessages: ChatMessage[]) => {
    try {
      await AsyncStorage.setItem(
        "biechat_messages",
        JSON.stringify(newMessages)
      );
    } catch (error) {
      console.log("Could not save messages:", error);
    }
  };

  const sendMessage = async () => {
    const trimmedMessage = message.trim();

    if (trimmedMessage === "") return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text: trimmedMessage,
      sender: "user",
    };

    const messagesWithUser = [...messages, userMessage];

    setMessages(messagesWithUser);
    setMessage("");
    await saveMessages(messagesWithUser);

    try {
      const response = await fetch("http://localhost:3001/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage.text,
        }),
      });

      const data = await response.json();

      const botMessage: ChatMessage = {
        id: `${Date.now()}-bot`,
        text: data.reply || "I could not create a response.",
        sender: "bot",
      };

      const messagesWithReply = [...messagesWithUser, botMessage];

      setMessages(messagesWithReply);
      await saveMessages(messagesWithReply);
    } catch (error) {
      console.log("Chat error:", error);

      const errorMessage: ChatMessage = {
        id: `${Date.now()}-error`,
        text: "Unable to connect to AI.",
        sender: "bot",
      };

      const messagesWithError = [...messagesWithUser, errorMessage];

      setMessages(messagesWithError);
      await saveMessages(messagesWithError);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🤖 BieChat</Text>

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View
            style={[
              styles.message,
              item.sender === "user"
                ? styles.userMessage
                : styles.botMessage,
            ]}
          >
            <Text style={styles.messageText}>{item.text}</Text>
          </View>
        )}
      />

      <View style={styles.inputContainer}>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Type a message..."
          placeholderTextColor="#888"
          style={styles.input}
          onSubmitEditing={sendMessage}
        />

        <TouchableOpacity style={styles.button} onPress={sendMessage}>
          <Text style={styles.buttonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#111827",
    paddingTop: 60,
    paddingHorizontal: 15,
  },

  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "white",
    marginBottom: 20,
    textAlign: "center",
  },

  message: {
    padding: 12,
    borderRadius: 12,
    marginVertical: 6,
    maxWidth: "80%",
  },

  botMessage: {
    backgroundColor: "#374151",
    alignSelf: "flex-start",
  },

  userMessage: {
    backgroundColor: "#2563EB",
    alignSelf: "flex-end",
  },

  messageText: {
    color: "white",
    fontSize: 16,
  },

  inputContainer: {
    flexDirection: "row",
    marginBottom: 25,
  },

  input: {
    flex: 1,
    backgroundColor: "#1F2937",
    color: "white",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 10,
    marginRight: 10,
  },

  button: {
    backgroundColor: "#2563EB",
    justifyContent: "center",
    paddingHorizontal: 20,
    borderRadius: 10,
  },

  buttonText: {
    color: "white",
    fontWeight: "bold",
  },
});