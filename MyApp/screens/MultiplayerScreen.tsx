import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";

interface MultiplayerScreenProps {
  navigation: any;
}

type Step = "menu" | "join" | "create" | "waiting";

export default function MultiplayerScreen({ navigation }: MultiplayerScreenProps) {
  const [step, setStep] = useState<Step>("menu");
  const [roomId, setRoomId] = useState("");
  const [numPlayers, setNumPlayers] = useState<2 | 3>(2);
  const [numVertices, setNumVertices] = useState(5);
  const [numEdges, setNumEdges] = useState(6);
  const [waitingPlayers, setWaitingPlayers] = useState(1);

  
  useEffect(() => {
    if (step === "waiting" && waitingPlayers < numPlayers) {
      const timer = setTimeout(() => {
        setWaitingPlayers((prev) => prev + 1);
      }, 3000);

      return () => clearTimeout(timer);
    }

    if (waitingPlayers === numPlayers) {
      
      setTimeout(() => {  
        navigation.navigate("MultiplayerGameScreen", {
          roomId,
          numPlayers,
          numVertices,
          numEdges,
        });
      }, 1000);
    }
  }, [step, waitingPlayers]);

  
  
  

  
  if (step === "menu") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Chơi Nhiều Người</Text>

        <TouchableOpacity style={styles.button} onPress={() => setStep("join")}>
          <Text style={styles.buttonText}>🔗 Tham gia phòng</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={() => setStep("create")}>
          <Text style={styles.buttonText}>🧩 Tạo phòng mới</Text>
        </TouchableOpacity>
      </View>
    );
  }

  
  if (step === "join") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🔗 Tham gia phòng</Text>
        <TextInput
          style={styles.input}
          placeholder="Nhập mã phòng"
          value={roomId}
          onChangeText={setRoomId}
        />
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            if (!roomId.trim()) return alert("Vui lòng nhập mã phòng!");
            setStep("waiting");
          }}
        >
          <Text style={styles.buttonText}>Tham gia</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setStep("menu")}>
          <Text style={styles.backText}>⬅ Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  
  if (step === "create") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🧩 Tạo phòng mới</Text>

        <Text style={styles.label}>Số người chơi:</Text>
        <View style={styles.row}>
          {[2, 3].map((n) => (
            <TouchableOpacity
              key={n}
              style={[
                styles.option,
                numPlayers === n && styles.optionActive,
              ]}
              onPress={() => setNumPlayers(n as 2 | 3)}
            >
              <Text
                style={[
                  styles.optionText,
                  numPlayers === n && styles.optionTextActive,
                ]}
              >
                {n} người
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Số đỉnh (graph vertices):</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={String(numVertices)}
          onChangeText={(t) => setNumVertices(Number(t) || 0)}
        />

        <Text style={styles.label}>Số cạnh (graph edges):</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={String(numEdges)}
          onChangeText={(t) => setNumEdges(Number(t) || 0)}
        />

        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            const newRoomId = Math.random().toString(36).substr(2, 6).toUpperCase();
            setRoomId(newRoomId);
            setStep("waiting");
          }}
        >
          <Text style={styles.buttonText}>Tạo phòng</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setStep("menu")}>
          <Text style={styles.backText}>⬅ Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  
  if (step === "waiting") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🕒 Phòng chờ</Text>
        <Text style={styles.infoText}>Mã phòng: {roomId || "Đang tạo..."}</Text>
        <Text style={styles.infoText}>
          Người chơi: {waitingPlayers}/{numPlayers}
        </Text>

        <ActivityIndicator size="large" color="#00FFFF" style={{ marginVertical: 20 }} />
        <Text style={{ color: "#ccc" }}>
          Đang chờ người chơi khác tham gia...
        </Text>
      </View>
    );
  }

  return null;
}




const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a1a",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#00FFFF",
    marginBottom: 20,
  },
  input: {
    backgroundColor: "#1E1E2F",
    color: "#fff",
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    width: "80%",
    marginVertical: 8,
    textAlign: "center",
  },
  button: {
    backgroundColor: "#00AAFF",
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 12,
    marginVertical: 10,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  backText: {
    marginTop: 15,
    color: "#ccc",
    fontSize: 16,
  },
  label: {
    color: "#fff",
    marginTop: 10,
    fontSize: 16,
  },
  row: {
    flexDirection: "row",
    gap: 10,
    marginVertical: 10,
  },
  option: {
    backgroundColor: "#1E1E2F",
    padding: 10,
    borderRadius: 10,
  },
  optionActive: {
    backgroundColor: "#00FFFF55",
  },
  optionText: {
    color: "#ccc",
    fontSize: 16,
  },
  optionTextActive: {
    color: "#fff",
    fontWeight: "bold",
  },
  infoText: {
    color: "#fff",
    fontSize: 18,
    marginVertical: 5,
  },
});
