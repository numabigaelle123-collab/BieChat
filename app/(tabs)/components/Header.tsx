import { FontAwesome6 } from "@expo/vector-icons";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

type HeaderProps = {
  onMenuPress: () => void;
  onNewChat: () => void;
};

export default function Header({
  onMenuPress,
  onNewChat,
}: HeaderProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onMenuPress}>
        <Text style={styles.menu}>☰</Text>
      </TouchableOpacity>

      <View style={styles.brand}>
        <FontAwesome6
          name="glasses"
          size={24}
          color="#3B82F6"
        />

        <Text style={styles.title}>BieChat</Text>
      </View>

      <TouchableOpacity onPress={onNewChat}>
        <Text style={styles.newChat}>+ New</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 75,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#374151",
    backgroundColor: "#111827",
  },

  menu: {
    color: "white",
    fontSize: 26,
  },

  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  title: {
    color: "white",
    fontSize: 22,
    fontWeight: "bold",
  },

  newChat: {
    color: "#60A5FA",
    fontSize: 16,
    fontWeight: "bold",
  },
});