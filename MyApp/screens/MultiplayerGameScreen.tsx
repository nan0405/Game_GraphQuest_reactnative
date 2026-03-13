
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
} from "react-native";
import { useRoute } from "@react-navigation/native";
import axios from "axios";
import API_BASE_URL from "../config";
import { useSocket, Player, CurrentUser } from "./SocketContext";

const mockAvatars = [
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
const getAvatarSource = (index: number) =>
  mockAvatars[Math.min(Math.max(index - 1, 0), 9)];




const PlayerCard: React.FC<{ player: Player }> = ({ player }) => (
  <View style={playerStyles.card}>
    <View style={playerStyles.avatarContainer}>
      <Image
        source={getAvatarSource(player.user.avatar)}
        style={playerStyles.avatar}
      />
      {player.isHost && <Text style={playerStyles.hostBadge}>HOST</Text>}
    </View>
    <Text style={playerStyles.name} numberOfLines={1}>
      {player.user.name}
    </Text>
  </View>
);




export default function MultiplayerScreen({ navigation }: { navigation: any }) {
  const route = useRoute<any>();
  const email = route?.params?.email; 

  const {
    socket,
    currentUser,
    setCurrentUser,
    setRoomId: setContextRoomId,
    playersInRoom: contextPlayersInRoom,
    setPlayersInRoom: setContextPlayersInRoom,
  } = useSocket();

  const [step, setStep] = useState<"menu" | "join" | "create" | "waiting">(
    "menu"
  );
  const [localRoomId, setLocalRoomId] = useState("");
  const [numPlayers, setNumPlayers] = useState<2 | 3>(2);
  const [numVertices, setNumVertices] = useState(5);
  const [numEdges, setNumEdges] = useState(6);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  const isHost = currentUser?.isHost;
  const mockPlayers = contextPlayersInRoom;
  const roomId = localRoomId;

  
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await axios.post(`${API_BASE_URL}/api/get-user`, {
          email,
        });
        const userData = response.data.user;

        const avtIndex = Math.min(Math.max(userData.avt || 1, 1), 10);
        setUser(userData);

        const formattedUser: CurrentUser = {
          id: userData.id.toString(),
          name: userData.username || userData.name || "Người chơi",
          avatar: avtIndex,
          isHost: false,
        };
        setCurrentUser(formattedUser);
      } catch (error) {
        console.error("❌ Lỗi khi tải người dùng:", error);
        Alert.alert("Lỗi", "Không tìm thấy thông tin người dùng, vui lòng đăng nhập lại.");
        navigation.navigate("Home");
      } finally {
        setLoading(false);
      }
    };

    if (email) fetchUser();
    else {
      Alert.alert("Lỗi", "Không tìm thấy email người dùng.");
      navigation.navigate("Home");
    }
  }, [email]);

  
  useEffect(() => {
    if (!socket) return;

    const handleRoomCreated = ({ roomId, players }: any) => {
      setLocalRoomId(roomId);
      setContextRoomId(roomId);
      setContextPlayersInRoom(players);
      setCurrentUser((prev: CurrentUser) => ({ ...prev, isHost: true }));
      setStep("waiting");
      setLoading(false);
    };

    const handleRoomJoined = ({ players }: any) => {
      setContextPlayersInRoom(players);
      setCurrentUser((prev: CurrentUser) => ({ ...prev, isHost: false }));
      setStep("waiting");
      setLoading(false);
    };

    const handlePlayerJoined = ({ players }: any) => setContextPlayersInRoom(players);
    const handlePlayerLeft = ({ players }: any) => setContextPlayersInRoom(players);

    const handleStartGame = ({ roomId, numVertices, numEdges }: any) => {
      navigation.navigate("Playmul", { roomId, numPlayers, numVertices, numEdges });
    };

    const handleRoomError = (message: string) => {
      Alert.alert("Lỗi Phòng", message);
      setLoading(false);
      setStep("menu");
    };

    socket.on("room-created", handleRoomCreated);
    socket.on("room-joined", handleRoomJoined);
    socket.on("player-joined", handlePlayerJoined);
    socket.on("player-left", handlePlayerLeft);
    socket.on("start-game", handleStartGame);
    socket.on("roomError", handleRoomError);

    return () => {
      socket.off("room-created", handleRoomCreated);
      socket.off("room-joined", handleRoomJoined);
      socket.off("player-joined", handlePlayerJoined);
      socket.off("player-left", handlePlayerLeft);
      socket.off("start-game", handleStartGame);
      socket.off("roomError", handleRoomError);
    };
  }, [socket, navigation]);

  
  const handleCreateRoom = () => {
    if (!socket || !currentUser) return;
    const newRoomId = Math.random().toString(36).substring(2, 6).toUpperCase();
    setLoading(true);
    socket.emit("create-room", {
      roomId: newRoomId,
      user: currentUser,
      numPlayers,
      numVertices,
      numEdges,
    });
  };

  const handleJoinRoom = () => {
    if (!socket || !localRoomId) {
      Alert.alert("Lỗi", "Vui lòng nhập ID phòng");
      return;
    }
    setLoading(true);
    socket.emit("join-room", {
      roomId: localRoomId.toUpperCase(),
      user: currentUser,
    });
    setLocalRoomId(localRoomId.toUpperCase());
    setContextRoomId(localRoomId.toUpperCase());
  };

  const handleStartGame = () => {
    if (!socket) return;
    if (mockPlayers.length < numPlayers) {
      Alert.alert("Chưa đủ người", `Hiện tại có ${mockPlayers.length}/${numPlayers} người.`);
      return;
    }
    socket.emit("start-game", { roomId, numVertices, numEdges });
  };

  const handleLeaveRoom = () => {
    if (socket) socket.emit("leave-room", { roomId });
    setStep("menu");
    setContextPlayersInRoom([]);
    setCurrentUser((prev: CurrentUser) => ({ ...prev, isHost: false }));
    setContextRoomId(null);
    setLocalRoomId("");
  };

  
  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center" }]}>
        <ActivityIndicator size="large" color="#00FFFF" />
        <Text style={{ color: "#fff", marginTop: 10 }}>Đang tải thông tin người chơi...</Text>
      </View>
    );
  }

  const MenuStep = () => (
    <View style={styles.contentContainer}>
      <Text style={styles.title}>ĐẤU TRƯỜNG</Text>
      {user && (
        <>
          <Image
            source={getAvatarSource(user.avt || 1)}
            style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: "#00FFFF" }}
          />
          <Text style={{ color: "#fff", marginVertical: 10, fontSize: 16 }}>
            {user.username || user.name}
          </Text>
        </>
      )}
      <TouchableOpacity style={styles.button} onPress={() => setStep("create")}>
        <Text style={styles.buttonText}>TẠO PHÒNG MỚI</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={() => setStep("join")}>
        <Text style={styles.buttonText}>THAM GIA PHÒNG</Text>
      </TouchableOpacity>
    </View>
  );

  const CreateRoomStep = () => (
    <View style={styles.contentContainer}>
      <Text style={styles.title}>TẠO PHÒNG</Text>
      <View style={styles.configRow}>
        <Text style={styles.configLabel}>Số người chơi:</Text>
        <View style={styles.configOptions}>
          {[2, 3].map((n) => (
            <TouchableOpacity
              key={n}
              style={[styles.configButton, numPlayers === n && styles.configButtonActive]}
              onPress={() => setNumPlayers(n as 2 | 3)}
            >
              <Text style={styles.configButtonText}>{n}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <View style={styles.configRow}>
        <Text style={styles.configLabel}>Số đỉnh (5–10):</Text>
        <TextInput
          style={styles.configInput}
          keyboardType="numeric"
          value={String(numVertices)}
          onChangeText={(t) => setNumVertices(Math.min(10, Math.max(5, parseInt(t) || 5)))}
        />
      </View>
      <View style={styles.configRow}>
        <Text style={styles.configLabel}>Số cạnh (6–15):</Text>
        <TextInput
          style={styles.configInput}
          keyboardType="numeric"
          value={String(numEdges)}
          onChangeText={(t) => setNumEdges(Math.min(15, Math.max(numVertices, parseInt(t) || numVertices)))}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={handleCreateRoom}>
        <Text style={styles.buttonText}>TẠO PHÒNG</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setStep("menu")}>
        <Text style={styles.backText}>Quay lại</Text>
      </TouchableOpacity>
      {loading && <ActivityIndicator color="#00FFFF" style={{ marginTop: 10 }} />}
    </View>
  );

  const JoinRoomStep = () => (
    <View style={styles.contentContainer}>
      <Text style={styles.title}>THAM GIA PHÒNG</Text>
      <TextInput
        style={styles.input}
        placeholder="Nhập ID phòng"
        placeholderTextColor="#999"
        value={localRoomId}
        onChangeText={setLocalRoomId}
        autoCapitalize="characters"
        maxLength={4}
      />
      <TouchableOpacity style={styles.button} onPress={handleJoinRoom}>
        <Text style={styles.buttonText}>THAM GIA</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setStep("menu")}>
        <Text style={styles.backText}>Quay lại</Text>
      </TouchableOpacity>
      {loading && <ActivityIndicator color="#00FFFF" style={{ marginTop: 10 }} />}
    </View>
  );

  const WaitingStep = () => (
    <View style={styles.contentContainer}>
      <Text style={styles.title}>PHÒNG CHỜ</Text>
      <View style={styles.roomIdBox}>
        <Text style={styles.roomIdLabel}>ID Phòng:</Text>
        <Text style={styles.roomIdText}>{localRoomId || "N/A"}</Text>
      </View>
      <Text style={styles.waitingStatus}>
        Đã sẵn sàng: {mockPlayers.length}/{numPlayers}
      </Text>

      <View style={styles.playerListContainer}>
        {mockPlayers.map((p) => (
          <PlayerCard key={p.id} player={p} />
        ))}
      </View>

      {isHost ? (
        <TouchableOpacity
          style={[styles.button, mockPlayers.length < numPlayers && styles.buttonDisabled]}
          onPress={handleStartGame}
          disabled={mockPlayers.length < numPlayers}
        >
          <Text style={styles.buttonText}>BẮT ĐẦU GAME</Text>
        </TouchableOpacity>
      ) : (
        <Text style={styles.waitingHostText}>Đang chờ Host bắt đầu...</Text>
      )}

      <TouchableOpacity onPress={handleLeaveRoom}>
        <Text style={styles.backText}>Rời phòng</Text>
      </TouchableOpacity>
    </View>
  );

  const renderStep = () => {
    switch (step) {
      case "menu":
        return <MenuStep />;
      case "create":
        return <CreateRoomStep />;
      case "join":
        return <JoinRoomStep />;
      case "waiting":
        return <WaitingStep />;
      default:
        return null;
    }
  };

  return (
    <ImageBackground source={require("../assets/background.jpg")} style={styles.container}>
      <View style={styles.overlay} />
      {renderStep()}
    </ImageBackground>
  );
}


const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  contentContainer: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "rgba(30,30,47,0.9)",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
  },
  title: { fontSize: 26, fontWeight: "bold", color: "#00FFFF", marginBottom: 20 },
  input: {
    backgroundColor: "#1E1E2F",
    color: "#fff",
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    width: "80%",
    marginVertical: 8,
    textAlign: "center",
    borderWidth: 1,
    borderColor: "#00FFFF",
  },
  button: {
    backgroundColor: "#FF5733",
    paddingVertical: 14,
    borderRadius: 12,
    marginVertical: 10,
    width: "80%",
    alignItems: "center",
  },
  buttonDisabled: { backgroundColor: "#333" },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  backText: { marginTop: 15, color: "#ccc", fontSize: 16, textDecorationLine: "underline" },
  configRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "80%",
    marginVertical: 8,
    alignItems: "center",
  },
  configLabel: { color: "#fff", fontSize: 16 },
  configOptions: { flexDirection: "row", backgroundColor: "#333", borderRadius: 8 },
  configButton: { paddingVertical: 6, paddingHorizontal: 15 },
  configButtonActive: { backgroundColor: "#00FFFF" },
  configButtonText: { color: "#fff", fontWeight: "bold" },
  configInput: {
    width: 50,
    color: "#fff",
    borderWidth: 1,
    borderColor: "#00FFFF",
    textAlign: "center",
    borderRadius: 5,
  },
  roomIdBox: {
    flexDirection: "row",
    backgroundColor: "#000",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#00FFFF",
  },
  roomIdLabel: { fontSize: 16, color: "#999", marginRight: 10 },
  roomIdText: { fontSize: 22, fontWeight: "bold", color: "#FF5733" },
  waitingStatus: { fontSize: 18, color: "#fff", fontWeight: "500", marginBottom: 15 },
  playerListContainer: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  waitingHostText: { fontSize: 16, color: "#ccc", marginTop: 20, fontStyle: "italic" },
});

const playerStyles = StyleSheet.create({
  card: { width: 100, alignItems: "center", margin: 10 },
  avatarContainer: { position: "relative" },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: "#00FFFF",
  },
  hostBadge: {
    position: "absolute",
    bottom: -5,
    right: -5,
    backgroundColor: "#FF5733",
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
    paddingHorizontal: 5,
    borderRadius: 8,
  },
  name: { color: "#fff", marginTop: 5, fontSize: 14, fontWeight: "600", textAlign: "center" },
});
  