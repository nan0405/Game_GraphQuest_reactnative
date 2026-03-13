import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  ImageBackground,
} from "react-native";

interface Achievement {
  id: number;
  title: string;
  description: string;
  unlocked: boolean;
  icon: any;
}

const achievements: Achievement[] = [
  {
    id: 1,
    title: "Người mới",
    description: "Hoàn thành màn đầu tiên",
    unlocked: true,
    icon: require("../assets/avt_1.png"),
  },
  {
    id: 2,
    title: "Chiến binh",
    description: "Hoàn thành 5 màn chơi",
    unlocked: false,
    icon: require("../assets/avt_1.png"),
  },
  {
    id: 3,
    title: "Ngôi sao vàng",
    description: "Đạt 3 sao tất cả màn",
    unlocked: false,
    icon: require("../assets/avt_1.png"),
  },
  {
    id: 4,
    title: "Đấu trường",
    description: "Thắng trận đấu đầu tiên",
    unlocked: true,
    icon: require("../assets/avt_1.png"),
  },
];

export default function AchievementsScreen() {
  const renderItem = ({ item }: { item: Achievement }) => (
    <View
      style={[
        styles.itemContainer,
        { backgroundColor: item.unlocked ? "#D1F7C4" : "#F3F3F3", borderColor: item.unlocked ? "#00CC33" : "#AAA", borderWidth: 1 },
      ]}
    >
      <Image
        source={item.icon}
        style={[
          styles.icon,
          { opacity: item.unlocked ? 1 : 0.3 },
        ]}
      />
      <View style={styles.textContainer}>
        <Text
          style={[
            styles.title,
            { color: item.unlocked ? "#006400" : "#888" },
          ]}
        >
          {item.title}
        </Text>
        <Text
          style={[
            styles.description,
            { color: item.unlocked ? "#333" : "#AAA" },
          ]}
        >
          {item.description}
        </Text>
      </View>
      {item.unlocked && (
        <Text style={styles.unlockedText}>✔️</Text>
      )}
    </View>
  );

  return (
    <ImageBackground
      source={require("../assets/background.jpg")}
      style={styles.container}
      resizeMode="cover"
    >
      <Text style={styles.header}>🥇 THÀNH TÍCH</Text>
      <FlatList
        data={achievements}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0, 0, 0, 0.5)", zIndex: 0 },
  container: { flex: 1, backgroundColor: "#F8DAE9" },
  header: { fontSize: 34, fontWeight: "bold", color: "#00FFFF", textAlign: 'center',
    paddingTop: 30, 
    paddingBottom: 15, 
    alignItems: "center", 
    backgroundColor: "rgba(0,0,0,0.7)",
    borderBottomWidth: 3,
    borderBottomColor: "#00FFFF",
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  itemContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginVertical: 5,
    borderRadius: 12,
    padding: 10,
  },
  icon: {
    width: 50,
    height: 50,
    marginRight: 15,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
  },
  description: {
    fontSize: 14,
  },
  unlockedText: {
    fontSize: 20,
    color: "#00CC33",
    marginLeft: 10,
  },
});
