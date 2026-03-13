import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ImageBackground,
  Alert,
  ActivityIndicator,
} from "react-native";
import axios from "axios";
import API_BASE_URL from "../config"; 
import { Ionicons } from "@expo/vector-icons";




type LeaderboardItemType = {
  id: string;
  name: string;
  score: number;
  avatar: any; 
};




const LeaderboardItem: React.FC<{ item: LeaderboardItemType; rank: number }> = ({ item, rank }) => {
  let rankStyle = styles.itemContainer;
  let rankTextStyle = styles.rankText;
  let avatarStyle = styles.avatar;

  
  if (rank === 1) {
    rankStyle = { ...rankStyle, ...styles.itemContainerGold };
    rankTextStyle = { ...rankTextStyle, ...styles.rankTextGold };
    avatarStyle = { ...avatarStyle, ...styles.avatarGold };
  } else if (rank === 2) {
    rankStyle = { ...rankStyle, ...styles.itemContainerSilver };
    rankTextStyle = { ...rankTextStyle, ...styles.rankTextSilver };
    avatarStyle = { ...avatarStyle, ...styles.avatarSilver };
  } else if (rank === 3) {
    rankStyle = { ...rankStyle, ...styles.itemContainerBronze };
    rankTextStyle = { ...rankTextStyle, ...styles.rankTextBronze };
    avatarStyle = { ...avatarStyle, ...styles.avatarBronze };
  }

  const avatarSource = item.avatar || require("../assets/avt_1.png");

  return (
    <TouchableOpacity style={rankStyle} onPress={() => {  }}>
      <Text style={rankTextStyle}>{rank}</Text>
      <Image source={avatarSource} style={avatarStyle} />
      <View style={styles.infoColumn}>
        <Text style={styles.nameText}>{item.name}</Text>
        <Text style={styles.scoreText}>Điểm: {item.score}</Text>
      </View>
      {rank <= 3 && (
        <Ionicons
          name={rank === 1 ? "trophy" : "star"}
          size={24}
          color={rank === 1 ? "#FFD700" : (rank === 2 ? "#C0C0C0" : "#CD7F32")}
          style={styles.icon}
        />
      )}
    </TouchableOpacity>
  );
};




export default function LeaderboardScreen() {
  const [data, setData] = useState<LeaderboardItemType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      
      const response = await axios.get(`${API_BASE_URL}/api/leaderboards`);
      
      
      const users = response.data.map((u: any) => ({
        id: u.id.toString(),
        name: u.name,
        score: u.score,
        
        avatar: require("../assets/avt_1.png"), 
      }));
      setData(users);

    } catch (error) {
      console.error("Lỗi khi tải bảng xếp hạng:", error);
      
      let errorMessage = "Đã xảy ra lỗi không xác định.";
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = `Lỗi từ Server: ${error.response.status} - ${error.response.data.message || 'Không có thông báo'}`;
      } else if (axios.isAxiosError(error)) {
        errorMessage = `Lỗi kết nối mạng: ${error.message}`;
      }

      Alert.alert("Lỗi", `Không thể tải bảng xếp hạng. Vui lòng kiểm tra kết nối mạng và Server. Chi tiết: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require("../assets/background.jpg")}
      style={styles.container}
    >
      <View style={styles.overlay} />
      <Text style={styles.header}>🏆 BẢNG XẾP HẠNG</Text>
      {/* <View style={styles.header}>
        <Text style={styles.headerText}>🥇 BẢNG XẾP HẠNG 🥈</Text>
      </View> */}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00FFFF" />
          <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => <LeaderboardItem item={item} rank={index + 1} />}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}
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
  headerText: { fontSize: 24, fontWeight: "bold", color: "#00FFFF", textAlign: 'center' },
  refreshButton: {
    flexDirection: 'row',
    alignItems: "center", 
    backgroundColor: '#00AEEF',
    padding: 8,
    borderRadius: 8,
  },
  refreshText: {
    color: '#fff',
    marginLeft: 5,
    fontWeight: 'bold',
  },
  itemContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#B9D6F3",
    marginHorizontal: 20,
    marginVertical: 5,
    borderRadius: 12,
    padding: 10,
    borderWidth: 2,
    borderColor: "#00AEEF",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  
  itemContainerGold: {
    backgroundColor: "#FFF1A6", 
    borderColor: "#FFD700", 
    transform: [{ scale: 1.05 }],
  },
  
  itemContainerSilver: {
    backgroundColor: "#C0C0C0", 
    borderColor: "#A9A9A9", 
  },
  
  itemContainerBronze: {
    backgroundColor: "#CD7F32", 
    borderColor: "#8B4513", 
  },
  rankText: { 
    fontSize: 18, 
    fontWeight: "bold", 
    color: "#fff", 
    width: 30, 
    textAlign: "center", 
    backgroundColor: "#1e88e5",
    borderRadius: 8,
    paddingVertical: 5,
  },
  rankTextGold: { backgroundColor: "#FFD700", color: "#222" },
  rankTextSilver: { backgroundColor: "#A9A9A9", color: "#222" },
  rankTextBronze: { backgroundColor: "#8B4513", color: "#fff" },
  avatar: { width: 40, height: 40, borderRadius: 20, marginHorizontal: 15, borderWidth: 2, borderColor: '#fff' },
  avatarGold: { borderColor: "#FFD700" },
  avatarSilver: { borderColor: "#A9A9A9" },
  avatarBronze: { borderColor: "#8B4513" },
  infoColumn: { flex: 1 },
  nameText: { fontSize: 16, fontWeight: "bold", color: "#333" },
  scoreText: { fontSize: 14, color: "#555" },
  icon: { marginLeft: 10 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.1)' },
  loadingText: { color: '#fff', marginTop: 10, fontSize: 16 },
});