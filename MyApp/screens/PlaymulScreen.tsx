



























  











































































      
















































    


























    










































































        




        























































































































      





































  

































































































































































































































































































































































  














































































































































































































































import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
  Keyboard,
} from "react-native";

import Svg, { Circle, Line, Text as SvgText, Rect } from "react-native-svg";
import { useRoute, useNavigation } from "@react-navigation/native";
import { useSocket } from "./SocketContext";

type Node = { id: string; x: number; y: number; color: string };
type Edge = { from: string; to: string; weight: number };

interface RouteParams {
  roomId: string;
  numPlayers: number;
  numVertices: number;
  numEdges: number;
}

const { width } = Dimensions.get("window");

export default function PlaymulScreen() {
  const navigation = useNavigation<any>();
  
  const { socket, playersInRoom, currentUser, winnerId, isGameActive } = useSocket();
  const route = useRoute<any>();
  const { roomId, numVertices, numEdges } = route.params as RouteParams;

  
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [isWinner, setIsWinner] = useState(false);

  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [shortestPath, setShortestPath] = useState<string[]>([]);
  const [shortestCost, setShortestCost] = useState(0); 
  const [path, setPath] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [cost, setCost] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [finished, setFinished] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);

  const randomColor = () => {
    const colors = ["#A8E6CF","#A0C4FF","#FFD3B6","#B9FBC0","#BDB2FF","#FFC6FF","#FFB5C2","#FFF1A6"];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  
  const computeShortestPath = (nodes: Node[], edges: Edge[]): { path: string[], cost: number } => {
    if (nodes.length < 2) return { path: [], cost: 0 };
    const start = nodes[0].id;
    const end = nodes[nodes.length - 1].id;
    const distances: Record<string, number> = {};
    const prev: Record<string, string | null> = {};
    const unvisited = new Set(nodes.map((n) => n.id));
    nodes.forEach((n) => (distances[n.id] = Infinity));
    distances[start] = 0;

    
    const adj: Record<string, { neighbor: string, weight: number }[]> = {};
    nodes.forEach(n => adj[n.id] = []);
    edges.forEach(e => {
      adj[e.from].push({ neighbor: e.to, weight: e.weight });
      adj[e.to].push({ neighbor: e.from, weight: e.weight }); 
    });


    while (unvisited.size > 0) {
      let current = [...unvisited].reduce((a, b) =>
        distances[a] < distances[b] ? a : b
      );
      unvisited.delete(current);
      if (distances[current] === Infinity) break;

      adj[current].forEach(({ neighbor, weight }) => {
        if (!unvisited.has(neighbor)) return;
        const alt = distances[current] + weight;
        if (alt < distances[neighbor]) {
          distances[neighbor] = alt;
          prev[neighbor] = current;
        }
      });
    }

    const path: string[] = [];
    let u: string | null = end;
    let finalCost = distances[end] || 0;

    if (finalCost === Infinity) return { path: [], cost: 0 };
    
    while (u) {
      path.unshift(u);
      u = prev[u];
    }
    return { path, cost: finalCost };
  };

  const generateGraph = () => {
    const nodeList: Node[] = [];
    const edgeList: Edge[] = [];

    for (let i = 0; i < numVertices; i++) {
      const x = 50 + Math.random() * (width - 100);
      const y = 50 + Math.random() * 300; 
      nodeList.push({
        id: String.fromCharCode(65 + i),
        x,
        y,
        color: randomColor(),
      });
    }

    while (edgeList.length < numEdges) {
      const from = nodeList[Math.floor(Math.random() * nodeList.length)].id;
      const to = nodeList[Math.floor(Math.random() * nodeList.length)].id;
      if (
        from !== to &&
        !edgeList.find(
          (e) =>
            (e.from === from && e.to === to) ||
            (e.from === to && e.to === from)
        )
      ) {
        edgeList.push({ from, to, weight: Math.floor(Math.random() * 9) + 1 });
      }
    }

    setNodes(nodeList);
    setEdges(edgeList);

    const { path: shortest, cost: shortestCostValue } = computeShortestPath(nodeList, edgeList);
    setShortestPath(shortest);
    setShortestCost(shortestCostValue); 
    setPath([shortest[0]]);
    setCost(0);
    setWrongCount(0);
    setFinished(false);
    setTimeLeft(120);

    if (currentUser?.isHost) {
      socket?.emit("sync-graph", { roomId, nodes: nodeList, edges: edgeList, shortest });
    }
  };

  
  useEffect(() => {
    if (finished || !isGameActive) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setFinished(true);
          
          if (path.length > 0 && path[path.length-1] !== shortestPath[shortestPath.length-1]) {
             socket?.emit("player-finish", {
                roomId,
                id: currentUser?.id,
                userName: currentUser?.name,
                finishTime: 120, 
                wrongCount,
                cost: cost + 1000000, 
             });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isGameActive, finished, path, shortestPath, cost]);

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(
      2,
      "0"
    )}`;

  
  const handleLeaveRoom = () => {
    socket?.emit("leave-room", { roomId, userId: currentUser?.id });
    navigation.navigate("Home");
  };

  const findEdgeWeight = (from: string, to: string) => {
    const e = edges.find(
      (edge) =>
        (edge.from === from && edge.to === to) ||
        (edge.from === to && edge.to === from)
    );
    return e?.weight;
  };

  const edgeIsInPath = (u: string, v: string) => {
    for (let i = 0; i < path.length - 1; i++) {
      if (
        (path[i] === u && path[i + 1] === v) ||
        (path[i] === v && path[i + 1] === u) 
      )
        return true;
    }
    return false;
  };

  const handleSubmitNode = () => {
    if (!isGameActive || finished) return;

    const next = input.trim().toUpperCase();
    if (!nodes.find((n) => n.id === next)) {
      Alert.alert("Lỗi", "Node không hợp lệ");
      setInput("");
      return;
    }

    const current = path[path.length - 1];
    const weight = findEdgeWeight(current, next);
    if (weight === undefined) {
      Alert.alert("Sai!", "Không có cạnh nối");
      setWrongCount((w) => w + 1);
      setInput("");
      return;
    }

    const expectedNextIndex = shortestPath.indexOf(current) + 1;
    const expectedNext = shortestPath[expectedNextIndex];

    const isNextNodeInShortestPath = next === expectedNext;
    
    
    if (!isNextNodeInShortestPath) {
        Alert.alert("Cảnh báo", `Đường đi ngắn nhất từ ${current} là đến ${expectedNext}`);
    }

    setPath([...path, next]);
    setCost((c) => c + weight);
    setInput("");
    Keyboard.dismiss();

    const isGoal = next === shortestPath[shortestPath.length - 1];
    if (isGoal) {
      setFinished(true);
      const finishTime = 120 - timeLeft;
      socket?.emit("player-finish", {
        roomId,
        id: currentUser?.id,
        userName: currentUser?.name,
        finishTime,
        wrongCount,
        cost: cost + weight, 
      });
    }

  };

  
  useEffect(() => {
    const handleSyncGraph = (data: {
      nodes: Node[];
      edges: Edge[];
      shortest: string[];
    }) => {
      setNodes(data.nodes);
      setEdges(data.edges);
      setShortestPath(data.shortest);
      
      const { cost: shortestCostValue } = computeShortestPath(data.nodes, data.edges);
      setShortestCost(shortestCostValue);

      setPath([data.shortest[0]]);
      setCost(0);
      setWrongCount(0);
      setFinished(false);
      setTimeLeft(120);
    };

    const handlePlayerUpdate = (updatedPlayers: any[]) => {
      
    };

    const handleAnnounceWinner = (data: { winnerName: string }) => {
      setIsWinner(data.winnerName === currentUser?.name);
      setWinnerName(data.winnerName);
      setShowWinnerModal(true);
    };

    
    if (nodes.length === 0 && !currentUser?.isHost && socket?.connected) {
        socket?.emit('request-sync-graph', { roomId });
    }

    socket?.on("sync-graph", handleSyncGraph);
    socket?.on("announce-winner", handleAnnounceWinner);
    socket?.on("update-players", handlePlayerUpdate);

    return () => {
      socket?.off("sync-graph", handleSyncGraph);
      socket?.off("announce-winner", handleAnnounceWinner);
      socket?.off("update-players", handlePlayerUpdate);
    };
  }, [socket, currentUser?.name, currentUser?.isHost, nodes.length]);

  
  useEffect(() => {
    if (currentUser?.isHost && nodes.length === 0) {
      generateGraph();
    }
  }, [currentUser?.isHost, nodes.length]);


  const canTakeInput = isGameActive && !finished;
  const currentNode = path[path.length - 1];
  const currentPathDisplay = path.join(" → ");

  
  const renderGraph = () => (
    <View style={styles.graphArea}>
      {nodes.length === 0 || shortestPath.length === 0 ? (
          <Text style={styles.loadingText}>Đang chờ server đồng bộ đồ thị...</Text>
      ) : (
          <Svg height="400" width={width} viewBox={`0 0 ${width} 400`}>
              {edges.map((e, idx) => {
                  const fromNode = nodes.find((n) => n.id === e.from);
                  const toNode = nodes.find((n) => n.id === e.to);
                  if (!fromNode || !toNode) return null;

                  const highlight = edgeIsInPath(e.from, e.to);
                  
                  
                  const color = highlight ? "#A8E6CF" : "#00FFFF"; 
                  const strokeWidth = highlight ? 4 : 2;

                  const midX = (fromNode.x + toNode.x) / 2;
                  const midY = (fromNode.y + toNode.y) / 2 - 5;

                  return (
                      <React.Fragment key={`edge-${idx}`}>
                          {}
                          <Line
                              x1={fromNode.x}
                              y1={fromNode.y}
                              x2={toNode.x}
                              y2={toNode.y}
                              stroke={color}
                              strokeWidth={strokeWidth}
                          />

                          {}
                          <Rect
                              x={midX - 12}
                              y={midY - 12}
                              width={25}
                              height={22}
                              rx={6}
                              ry={6}
                              fill="rgba(0, 0, 0, 0.57)"
                              strokeWidth={1.5}
                          />

                          {}
                          <SvgText
                              x={midX}
                              y={midY + 5}
                              fill="#FFFFFF"
                              fontSize="14"
                              fontWeight="bold"
                              textAnchor="middle"
                          >
                              {String(e.weight)}
                          </SvgText>
                      </React.Fragment>
                  );
              })}

              {nodes.map((n) => {
                  const visited = path.includes(n.id);
                  const isStart = n.id === shortestPath[0];
                  const isGoal = n.id === shortestPath[shortestPath.length - 1];
                  const isActive = n.id === currentNode; 
                  
                  let fill = n.color;
                  if (isStart) fill = "#A8E6CF"; 
                  if (isGoal) fill = "#00FFFF"; 
                  if (visited && !isGoal) fill = "#FF5733"; 

                  return (
                      <React.Fragment key={`node-${n.id}`}>
                          <Circle
                              cx={n.x}
                              cy={n.y}
                              r={20} 
                              fill={fill}
                              stroke={isActive ? "#FFD700" : "#fff"} 
                              strokeWidth={isActive ? 4 : 2}
                          />
                          <SvgText
                              x={n.x}
                              y={n.y + 5}
                              fill="#222"
                              fontSize="16"
                              fontWeight="bold"
                              textAnchor="middle"
                          >
                              {n.id}
                          </SvgText>
                      </React.Fragment>
                  );
              })}
          </Svg>
      )}
    </View>
  );

  
  const renderGameResultModal = () => {
    return (
      <Modal visible={showWinnerModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text
              style={[
                styles.modalTitle,
                { color: isWinner ? "#A8E6CF" : "#FF5733" },
              ]}
            >
              {isWinner
                ? "🎉 CHÚC MỪNG! BẠN LÀ NGƯỜI NHANH NHẤT!"
                : `🏆 Người chiến thắng là: ${winnerName}`}
            </Text>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: "#555" }]}
              onPress={() => navigation.navigate("Home")}
            >
              <Text style={styles.modalButtonText}>Về Home</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };
  
  
  return (
    <ScrollView style={styles.container} contentContainerStyle={{ alignItems: "center" }}>
      {renderGameResultModal()}

      <Text style={styles.title}>Phòng: {roomId}</Text>
      
      {}
      <View style={styles.header}>
        <Text style={styles.timer}>Thời gian: {formatTime(timeLeft)}</Text>
        <Text style={styles.infoText}>Sai: {wrongCount}</Text>
        <Text style={styles.infoText}>Cost Ngắn nhất: {shortestCost}</Text>
      </View>
      
      {renderGraph()}

      <View style={styles.inputSection}>
        <Text style={styles.pathText}>Đường đi của bạn: {currentPathDisplay}</Text>
        <Text style={styles.infoText}>Chi phí hiện tại: {cost}</Text>
        
        {canTakeInput && (
          <View style={styles.actionRow}>
            <Text style={styles.currentNode}>{currentNode}</Text>
            <Text style={styles.arrow}>→</Text>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="Node tiếp theo..."
              placeholderTextColor="#ccc"
              maxLength={1}
              autoCapitalize="characters"
              onSubmitEditing={handleSubmitNode}
            />
            <TouchableOpacity style={styles.button} onPress={handleSubmitNode}>
              <Text style={styles.buttonText}>Xác nhận</Text>
            </TouchableOpacity>
          </View>
        )}
        
        {!isGameActive && <Text style={styles.gameStatusText}>Đang chờ game bắt đầu...</Text>}
        {finished && isGameActive && <Text style={styles.gameStatusText}>Đã hoàn thành</Text>}

      </View>

      <TouchableOpacity
        style={styles.leaveButton}
        onPress={handleLeaveRoom}
      >
        <Text style={styles.buttonText}>Rời Phòng</Text>
      </TouchableOpacity>
      
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#222", paddingTop: 20 },
  title: { fontSize: 24, color: "#00FFFF", marginBottom: 10, fontWeight: "bold" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: '90%',
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
  },
  timer: { fontSize: 18, color: "#fff", fontWeight: "bold" },
  infoText: { color: "#fff", fontSize: 16, fontWeight: "500" },
  
  
  graphArea: { 
    height: 400, 
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 15,
    marginVertical: 10,
    width: '90%', 
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#00FFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },

  inputSection: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 15,
    borderRadius: 15,
    width: '90%',
    marginBottom: 20,
  },
  pathText: { color: "#ddd", fontSize: 16, marginBottom: 5 },
  
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    backgroundColor: "#555",
    padding: 10,
    borderRadius: 12,
  },
  currentNode: { color: "#fff", fontWeight: "700", fontSize: 18 },
  arrow: { color: "#fff", fontSize: 18, marginHorizontal: 10 },
  input: {
    backgroundColor: "#FFF1A6",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    color: "#555",
    fontSize: 16,
    width: 120, 
    textAlign: "center",
    marginRight: 10,
    fontWeight: 'bold',
  },
  button: {
    backgroundColor: "#A8E6CF",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    justifyContent: "center",
  },
  buttonText: { color: "#222", fontWeight: "bold" },
  leaveButton: {
    backgroundColor: "#FF5733",
    paddingVertical: 10,
    paddingHorizontal: 40,
    borderRadius: 10,
  },
  gameStatusText: {
    color: '#00FFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 5,
  },

  
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "80%",
    backgroundColor: "#333",
    padding: 25,
    borderRadius: 16,
    alignItems: "center",
    borderWidth: 2,
    borderColor: '#00FFFF',
  },
  modalTitle: { fontSize: 22, fontWeight: "bold", marginBottom: 15 },
  modalButton: { marginTop: 10, padding: 10, borderRadius: 8 },
  modalButtonText: { color: "#fff", fontWeight: "bold" },
});