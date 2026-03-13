import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  Image,
  Modal,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import axios from "axios";
import API_BASE_URL from "../config";
import { useRoute } from '@react-navigation/native';

export default function ProfileScreen({ navigation, route }: any) {
  const [avatar, setAvatar] = useState(require("../assets/avt_1.png"));
  const [modalVisible, setModalVisible] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  
  const avatarList = [
    require("../assets/avt_1.png"),
    require("../assets/avt_2.png"),
    require("../assets/avt_3.png"),
    require("../assets/avt_4.png"),
    require("../assets/avt_5.png"),
    require("../assets/avt_6.png"),
    require("../assets/avt_7.png"),
    require("../assets/avt_8.png"),
    require("../assets/avt_9.png"),
    require("../assets/avt_10.png"),
  ];

  
  const email = route?.params?.email || "alice@gmail.com"; 

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await axios.post(`${API_BASE_URL}/api/get-user`, {
          email: email,
        });


        const userData = response.data.user; 

        
        const avtIndex = Math.min(Math.max(userData.avt || 1, 1), 10);
        const selectedAvatar = avatarList[avtIndex - 1];

        setUser(userData);
        setAvatar(selectedAvatar);
      } catch (error) {
        console.error("Lỗi khi lấy dữ liệu user:", error);
        alert("Không thể tải thông tin người dùng!");
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  const handleAvatarSelect = (selectedAvatar: any, index: number) => {
  setAvatar(selectedAvatar);
  setModalVisible(false);

  if (user) {
    axios
      .post(`${API_BASE_URL}/api/update-avatar`, {
        userId: user.id,
        avt: index + 1,
      })
      .catch((err) => console.error("Lỗi khi cập nhật avatar:", err));
  }
};


  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center" }]}>
        <ActivityIndicator size="large" color="#00FFCC" />
        <Text style={{ color: "#fff", marginTop: 10 }}>Đang tải...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.container, { justifyContent: "center" }]}>
        <Text style={{ color: "red" }}>Không tìm thấy dữ liệu người dùng!</Text>
      </View>
    );
  }

  return (
    <ImageBackground
      source={require("../assets/background.jpg")}
      style={styles.container}
      resizeMode="cover"
    >
      {}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>THÔNG TIN TÀI KHOẢN</Text>
        <View style={{ width: 30 }} />
      </View>

      {}
      <View style={styles.avatarContainer}>
        <TouchableOpacity onPress={() => setModalVisible(true)}>
          <Image source={avatar} style={styles.avatar} />
        </TouchableOpacity>
        <Text style={styles.username}>{user.username}</Text>
        <Text style={styles.email}>{user.email}</Text>
      </View>

      {}
      <View style={styles.infoBox}>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Cấp độ:</Text>
          <Text style={styles.value}>{user.level}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Thắng:</Text>
          <Text style={[styles.value, { color: "#00FF88" }]}>{user.wins}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Thua:</Text>
          <Text style={[styles.value, { color: "#FF6666" }]}>{user.losses}</Text>
        </View>
      </View>

      {}
      <TouchableOpacity
        style={styles.editButton}
        onPress={() => alert("Chức năng chỉnh sửa đang phát triển!")}
      >
        <Text style={styles.editText}>✏️ Chỉnh sửa thông tin</Text>
      </TouchableOpacity>

      {}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Chọn Avatar</Text>
            <ScrollView
              contentContainerStyle={styles.avatarGrid}
              horizontal={false}
            >
              {avatarList.map((img, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => handleAvatarSelect(img, i)}
                >
                  <Image source={img} style={styles.modalAvatar} />
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.modalCloseText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "flex-start" },
  header: {
    width: "100%",
    height: 80,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: 30,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  backButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  backText: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  avatarContainer: { alignItems: "center", marginTop: 10 },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "#00FFFF",
  },
  username: { color: "#fff", fontSize: 22, fontWeight: "bold", marginTop: 10 },
  email: { color: "#ccc", fontSize: 14, marginTop: 4 },
  infoBox: {
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 20,
    borderRadius: 15,
    width: "85%",
    marginTop: 20,
  },
  infoRow: { flexDirection: "row", justifyContent: "space-between", marginVertical: 4 },
  label: { color: "#aaa", fontSize: 16 },
  value: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  editButton: {
    backgroundColor: "#00CC33",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 12,
    marginTop: 25,
  },
  editText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#222",
    borderRadius: 15,
    padding: 20,
    width: "80%",
    maxHeight: "70%",
  },
  modalTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  avatarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },
  modalAvatar: { width: 60, height: 60, borderRadius: 30, margin: 5 },
  modalCloseButton: {
    backgroundColor: "#00CC33",
    padding: 10,
    borderRadius: 10,
    marginTop: 15,
    alignItems: "center",
  },
  modalCloseText: { color: "#fff", fontWeight: "bold" },
});
