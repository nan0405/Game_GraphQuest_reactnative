

import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  Keyboard,
  ImageBackground,
  Modal,
  ScrollView,
  ActivityIndicator, 
  Dimensions,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import axios from "axios";

import API_BASE_URL from "../config"; 
import { Ionicons } from "@expo/vector-icons";
import Svg, { Line, Circle, Rect, Text as SvgText, Defs, Marker, Path } from "react-native-svg";




type NodeKey = string;
type GameNode = { x: number; y: number; color: string; label: string };
type GameNodes = Record<NodeKey, GameNode>;
type GameEdge = [NodeKey, NodeKey, number]; 

interface RouteParams {
  levelNumber: number; 
  userId: number;
  email: string;
}


interface GraphListItem {
  id: number;
  name: string;
  directed: number; 
}
interface NodeData {
  id: number; 
  label: string;
  pos_x: number;
  pos_y: number;
}
interface EdgeData {
  from_node: number; 
  to_node: number; 
  weight: number;
}
interface GraphDetail extends GraphListItem {
  nodes: NodeData[];
  edges: EdgeData[];
}

const { width } = Dimensions.get("window");
const SVG_WIDTH = width - 40;
const SVG_HEIGHT = 400;
const NODE_RADIUS = 15;
const TIME_LIMIT = 120; 




const dijkstra = (
  nodes: GameNodes,
  edges: GameEdge[],
  startNode: NodeKey,
  endNode: NodeKey,
  isDirected: number
): { path: NodeKey[]; cost: number } => {
  if (!nodes[startNode] || !nodes[endNode] || startNode === endNode) {
    return { path: [], cost: 0 };
  }

  const graph: Record<NodeKey, [NodeKey, number][]> = {};
  Object.keys(nodes).forEach(node => {
    graph[node] = [];
  });

  edges.forEach(([u, v, weight]) => {
    graph[u].push([v, weight]);
    
    if (isDirected === 0) {
      graph[v].push([u, weight]);
    }
  });

  const distances: Record<NodeKey, number> = {};
  const previousNodes: Record<NodeKey, NodeKey | null> = {};
  const unvisited: Set<NodeKey> = new Set(Object.keys(nodes));

  Object.keys(nodes).forEach(node => {
    distances[node] = Infinity;
    previousNodes[node] = null;
  });
  distances[startNode] = 0;

  
  while (unvisited.size > 0) {
    let minDistance = Infinity;
    let current: NodeKey | null = null;
    
    Array.from(unvisited).forEach(node => {
      if (distances[node] < minDistance) {
        minDistance = distances[node];
        current = node;
      }
    });

    if (!current || distances[current] === Infinity) break;

    unvisited.delete(current);

    
    graph[current].forEach(([neighbor, weight]) => {
      if (unvisited.has(neighbor)) {
        const newDistance = distances[current!] + weight;
        if (newDistance < distances[neighbor]) {
          distances[neighbor] = newDistance;
          previousNodes[neighbor] = current;
        }
      }
    });
  }

  
  const shortestPath: NodeKey[] = [];
  let step: NodeKey | null = endNode;
  const finalCost = distances[endNode];

  if (finalCost === Infinity) {
    return { path: [], cost: Infinity }; 
  }

  while (step) {
    shortestPath.unshift(step);
    if (step === startNode) break;
    step = previousNodes[step];
  }

  return { path: shortestPath, cost: finalCost };
};





const calculateScore = (cost: number, shortestCost: number, timeTaken: number): number => {
    const MAX_BASE_SCORE = 1000;
    const timeBonus = Math.max(0, (TIME_LIMIT - timeTaken) * 5);
    const efficiencyFactor = shortestCost > 0 ? shortestCost / cost : 1;
    const baseScore = MAX_BASE_SCORE * efficiencyFactor;
    return Math.max(0, Math.floor(baseScore + timeBonus));
};

const calculateStars = (userCost: number, shortestCost: number): number => {
    if (userCost === shortestCost) return 3;
    if (userCost <= shortestCost * 1.2) return 2;
    if (userCost <= shortestCost * 1.5) return 1;
    return 0;
};





export default function PlayScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { levelNumber, userId, email } = route.params as RouteParams;

  const [graphName, setGraphName] = useState("Đang tải...");
  const [nodes, setNodes] = useState<GameNodes>({});
  const [edges, setEdges] = useState<GameEdge[]>([]);
  const [shortestPath, setShortestPath] = useState<NodeKey[]>([]);
  const [shortestPathCost, setShortestPathCost] = useState(0);
  const [startNode, setStartNode] = useState<NodeKey>("");
  const [endNode, setEndNode] = useState<NodeKey>("");
  const [isDirected, setIsDirected] = useState(0); 

  const [currentNode, setCurrentNode] = useState<NodeKey>("");
  const [pathInput, setPathInput] = useState("");
  const [currentPath, setCurrentPath] = useState<NodeKey[]>([]);
  const [currentCost, setCurrentCost] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isGameActive, setIsGameActive] = useState(true);
  const [showResultModal, setShowResultModal] = useState(false);
  const [modalMessage, setModalMessage] = useState("");
  const [starCount, setStarCount] = useState(0);
  const [startTime, setStartTime] = useState(Date.now()); 
  const pathInputRef = React.useRef<TextInput>(null);

  

  const mapAndSolveGraph = (graph: GraphDetail) => {
    const gameNodes: GameNodes = {};
    const nodeMap: Record<number, NodeKey> = {}; 
    const allLabels: NodeKey[] = [];

    
    graph.nodes.forEach(n => {
      gameNodes[n.label] = {
        x: n.pos_x,
        y: n.pos_y,
        color: "#FFFFFF", 
        label: n.label,
      };
      nodeMap[n.id] = n.label;
      allLabels.push(n.label);
    });

    
    const gameEdges: GameEdge[] = [];
    graph.edges.forEach(e => {
      const fromLabel = nodeMap[e.from_node];
      const toLabel = nodeMap[e.to_node];
      if (fromLabel && toLabel) {
        gameEdges.push([fromLabel, toLabel, e.weight]);
      }
    });
    
    
    const sortedLabels = allLabels.sort();
    const sNode = 'A';
    const eNode = sortedLabels.length > 0 ? sortedLabels[sortedLabels.length - 1] : '';

    if (!gameNodes[sNode] || !gameNodes[eNode] || gameEdges.length === 0) {
        Alert.alert("Lỗi", "Đồ thị không hợp lệ.");
        navigation.goBack();
        return;
    }

    
    const { path, cost } = dijkstra(gameNodes, gameEdges, sNode, eNode, graph.directed);

    if (path.length === 0 || cost === Infinity) {
      Alert.alert("Cảnh báo", `Không tìm thấy đường đi từ ${sNode} đến ${eNode}. Vui lòng thử lại.`);
      navigation.goBack();
      return;
    }

    
    setGraphName(graph.name);
    setNodes({ 
        ...gameNodes, 
        [sNode]: { ...gameNodes[sNode], color: "#00FFFF" } 
    });
    setEdges(gameEdges);
    setShortestPath(path); 
    setShortestPathCost(cost); 
    setStartNode(sNode);
    setEndNode(eNode);
    setCurrentNode(sNode);
    setCurrentPath([sNode]);
    setCurrentCost(0);
    setIsDirected(graph.directed);
    setIsGameActive(true);
  };
  
  const fetchRandomGraph = async () => {
    setLoading(true);
    setNodes({}); 
    try {
      
      const listResponse = await axios.get<GraphListItem[]>(`${API_BASE_URL}/api/admin/graphs`);
      const graphList = listResponse.data;

      if (graphList.length === 0) {
        Alert.alert("Lỗi", "Không có đồ thị nào được tạo.");
        navigation.goBack();
        return;
      }

      
      const randomIndex = Math.floor(Math.random() * graphList.length);
      const selectedGraphId = graphList[randomIndex].id;

      
      const detailResponse = await axios.get<GraphDetail>(`${API_BASE_URL}/api/admin/graphs/${selectedGraphId}`);
      const graphDetail = detailResponse.data;

      
      mapAndSolveGraph(graphDetail);
      
    } catch (error) {
      console.error("Lỗi khi tải/xử lý đồ thị:", error);
      Alert.alert("Lỗi", "Không thể tải đồ thị ngẫu nhiên. Vui lòng kiểm tra server.");
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRandomGraph();
    setStartTime(Date.now()); 
  }, [levelNumber]);

  
  
  const completeLevel = async (finalCost: number, stars: number) => {
    const timeTaken = Math.floor((Date.now() - startTime) / 1000);
    const finalScore = calculateScore(finalCost, shortestPathCost, timeTaken);
    
    setStarCount(stars);
    setIsGameActive(false);
    setShowResultModal(true);

    try {
      
      const res = await axios.post(`${API_BASE_URL}/api/complete-level`, {
        userId,
        levelNumber,
        stars,
        timeTaken,
        score: finalScore,
      });

      if (res.data.levelAdvanced) {
        
        Alert.alert("Chúc mừng!", `Bạn đã mở khóa Màn ${levelNumber + 1}!`);
      }
      console.log("Lưu level thành công");
    } catch (error) {
      console.error("Lỗi khi lưu level:", error);
      Alert.alert("Lỗi", "Không thể lưu kết quả màn chơi.");
    }
  };

  const handleConfirmNode = () => {
  if (!isGameActive) return;

  const nextNodeKey = pathInput.trim().toUpperCase();

  if (!nextNodeKey) {
    Alert.alert("Lỗi", "Vui lòng nhập tên nút tiếp theo.");
    return;
  }

  if (!nodes[nextNodeKey]) {
    Alert.alert("Lỗi", `Nút ${nextNodeKey} không tồn tại trong đồ thị.`);
    setPathInput("");
    return;
  }

  
  const currentIndex = shortestPath.indexOf(currentNode);

  
  const correctNextNode = shortestPath[currentIndex + 1];

  
  if (nextNodeKey !== correctNextNode) {
    Alert.alert(
      "Sai rồi!",
      `Nút ${nextNodeKey} không phải là bước tiếp theo đúng. Hãy thử lại!`
    );
    setPathInput("");
    return;
  }

  
  const edge = edges.find(([from, to, weight]) => {
    if (isDirected === 0) {
      return (
        (from === currentNode && to === nextNodeKey) ||
        (from === nextNodeKey && to === currentNode)
      );
    } else {
      return from === currentNode && to === nextNodeKey;
    }
  });

  if (!edge) {
    Alert.alert("Lỗi", `Không có đường đi trực tiếp từ ${currentNode} đến ${nextNodeKey}.`);
    setPathInput("");
    return;
  }

  const cost = edge[2];
  const finalCostAfterMove = currentCost + cost;

  
  setPathInput("");
  setCurrentNode(nextNodeKey);
  setCurrentPath(prev => [...prev, nextNodeKey]);
  setCurrentCost(finalCostAfterMove);

  
  setNodes(prevNodes => ({
    ...prevNodes,
    [currentNode]: { ...prevNodes[currentNode], color: "#00FF00" },
    [nextNodeKey]: { ...prevNodes[nextNodeKey], color: "#00FFFF" },
  }));

  
  if (nextNodeKey === endNode) {
    Keyboard.dismiss();
    const stars = calculateStars(finalCostAfterMove, shortestPathCost);
    let message = `🎉 Bạn đã tìm đúng đường đi ngắn nhất: ${shortestPath.join(" → ")} với chi phí ${shortestPathCost}.`;

    setModalMessage(message);
    completeLevel(finalCostAfterMove, stars);
  }
};


  const handleReset = () => {
    if (startNode) {
      const resetNodes = Object.keys(nodes).reduce((acc, label) => {
        acc[label] = { 
            ...nodes[label], 
            color: label === startNode ? "#00FFFF" : "#FFFFFF" 
        };
        return acc;
      }, {} as GameNodes);

      setNodes(resetNodes);
      setCurrentNode(startNode);
      setCurrentPath([startNode]);
      setCurrentCost(0);
      setIsGameActive(true);
      setShowResultModal(false);
      setModalMessage("");
      setStarCount(0);
      setPathInput("");
      setStartTime(Date.now()); 
      pathInputRef.current?.focus();
    }
  };

  const handleModalButton = (action: 'next' | 'home' | 'retry') => {
    setShowResultModal(false);
    if (action === 'home') {
      navigation.navigate("Home", { email, userId });
    } else {
      
      fetchRandomGraph();
      setStartTime(Date.now()); 
    }
  };

  
  const renderEdges = useMemo(() => {
    return edges.map(([from, to, weight], index) => {
      const fromNode = nodes[from];
      const toNode = nodes[to];
      if (!fromNode || !toNode) return null;

      const strokeColor = "#888";
      const strokeWidth = 2;

      const centerX = (fromNode.x + toNode.x) / 2;
      const centerY = (fromNode.y + toNode.y) / 2;

      const angle = Math.atan2(toNode.y - fromNode.y, toNode.x - fromNode.x);
      const targetX = toNode.x - NODE_RADIUS * Math.cos(angle);
      const targetY = toNode.y - NODE_RADIUS * Math.sin(angle);
      
      const isPathEdge = currentPath.includes(from) && currentPath.indexOf(to) === currentPath.indexOf(from) + 1;
      
      return (
        <React.Fragment key={index}>
          <Line
            x1={fromNode.x}
            y1={fromNode.y}
            x2={isDirected === 1 ? targetX : toNode.x} 
            y2={isDirected === 1 ? targetY : toNode.y}
            stroke={isPathEdge ? "#FF8FAB" : strokeColor}
            strokeWidth={isPathEdge ? 4 : strokeWidth}
            key={`line-${index}`}
            {...(isDirected === 1 && { markerEnd: "url(#arrow)" })}
          />
          <SvgText
            x={centerX}
            y={centerY - 5}
            fill="#FFD700" 
            fontSize="14"
            fontWeight="bold"
            textAnchor="middle"
            key={`text-${index}`}
          >
            {weight}
          </SvgText>
        </React.Fragment>
      );
    });
  }, [nodes, edges, currentPath, isDirected]);

  const renderNodes = useMemo(() => {
    return Object.values(nodes).map(node => (
      <React.Fragment key={node.label}>
        <Circle
          cx={node.x}
          cy={node.y}
          r={NODE_RADIUS}
          fill={node.color}
          stroke="#333"
          strokeWidth="2"
        />
        <SvgText
          x={node.x}
          y={node.y + 5}
          fill={node.color === "#FFFFFF" ? "#333" : "#000"}
          fontSize="14"
          fontWeight="bold"
          textAnchor="middle"
        >
          {node.label}
        </SvgText>
      </React.Fragment>
    ));
  }, [nodes]);

  const modalStarBorderStyle = useMemo(() => {
      switch (starCount) {
          case 3: return styles.modalCardStar3;
          case 2: return styles.modalCardStar2;
          case 1: return styles.modalCardStar1;
          case 0:
          default: return styles.modalCardStar0; 
      }
  }, [starCount]);


  
  if (loading || Object.keys(nodes).length === 0) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#00FFFF" />
        <Text style={{ color: '#fff', marginTop: 10 }}>Đang tải đồ thị ngẫu nhiên...</Text>
      </View>
    );
  }

  
  return (
    <ImageBackground 
        source={require("../assets/background_PlayScreen.jpg")}
        style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.title}>Màn {levelNumber}</Text>
        <Text style={styles.infoText}>
          Bắt đầu: <Text style={{ color: "#00FFFF", fontWeight: "bold" }}>{startNode}</Text> | Đích:{" "}
          <Text style={{ color: "#FF8FAB", fontWeight: "bold" }}>{endNode}</Text>
        </Text>

        <View style={styles.graphContainer}>
          <Svg height={SVG_HEIGHT} width={SVG_WIDTH}>
            {}
            <Defs>
                <Marker
                    id="arrow"
                    markerWidth="10"
                    markerHeight="10"
                    refX="5"
                    refY="5"
                    orient="auto"
                >
                    <Path d="M 0 0 L 10 5 L 0 10 z" fill="#888" />
                </Marker>
            </Defs>
            {renderEdges}
            {renderNodes}
          </Svg>
        </View>

        {}
        <View style={styles.controlContainer}>
            <View style={styles.pathStatus}>
                <Text style={styles.pathText}>Đường đi:</Text>
                <Text style={styles.pathCurrent}>{currentPath.join(" → ")}</Text>
                <Text style={styles.pathCost}>Chi phí hiện tại: {currentCost}</Text>
                <Text style={[styles.pathCost, {fontSize: 14, color: '#ccc'}]}>Chi phí ngắn nhất: {shortestPathCost}</Text>
            </View>
          <View style={styles.inputRow}>
            <Text style={styles.currentNode}>{currentNode} →</Text>
            <TextInput
              ref={pathInputRef}
              style={styles.nodeInput}
              placeholder="Nút tiếp theo"
              placeholderTextColor="#888"
              value={pathInput}
              onChangeText={setPathInput}
              maxLength={1}
              autoCapitalize="characters"
              editable={isGameActive}
              onSubmitEditing={handleConfirmNode}
            />
            {/* <TouchableOpacity
              style={[styles.confirmBtn, !isGameActive && styles.btnDisabled]}
              onPress={handleConfirmNode}
              disabled={!isGameActive}
            >
              <Text style={styles.confirmText}>Xác nhận</Text>
            </TouchableOpacity> */}
          </View>

          <TouchableOpacity 
            style={[styles.resetBtn, !isGameActive && styles.btnDisabled]} 
            onPress={handleReset}
            disabled={!isGameActive}
          >
            <Text style={styles.resetText}>Chơi lại</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {}
      <Modal visible={showResultModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, modalStarBorderStyle]}> 
                <Text style={styles.modalTitle}>Hoàn thành Màn chơi!</Text>
                <View style={styles.starContainer}>
                    {[1, 2, 3].map((s) => (
                        <Ionicons
                            key={s}
                            name={s <= starCount ? "star" : "star-outline"}
                            size={40}
                            color={s <= starCount ? "#FFD700" : "#777"}
                        />
                    ))}
                </View>
                <Text style={styles.modalMessage}>{modalMessage}</Text>
                
                <TouchableOpacity
                    style={[styles.modalButton, styles.modalButtonPrimary]}
                    onPress={() => handleModalButton('retry')}
                >
                    <Text style={styles.modalButtonText}>Chơi lại đồ thị khác</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                    style={styles.modalButton}
                    onPress={() => handleModalButton('home')}
                >
                    <Text style={styles.modalButtonText}>Quay về Trang chủ</Text>
                </TouchableOpacity>
            </View>
        </View>
      </Modal>
    </ImageBackground>
  );
}




const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#1C1C1E",
    paddingTop: 40
  },
  scrollContainer: {
    padding: 0,
    alignItems: "center",
    
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#00FFFF",
    marginBottom: 5,
    textAlign: "center",
    backgroundColor: "black",
    height: 35,
    width: 120,
    borderRadius: 10,
  },
  infoText: {
    color: "#ffffffff",
    fontSize: 16,
    marginBottom: 5,
    backgroundColor: "black",
  },
  graphContainer: {
    marginTop: 20,
    marginBottom: 30,
    borderWidth: 2,
    borderColor: "#00FFFF",
    borderRadius: 15,
    backgroundColor: "#333",
    width: SVG_WIDTH,
    height: SVG_HEIGHT,
    overflow: 'hidden',
  },
  controlContainer: {
    width: "100%",
    alignItems: "center",
    padding: 15,
    backgroundColor: "#292929",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#444"
  },
  pathStatus: {
    width: '100%',
    marginBottom: 15,
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#444'
  },
  pathText: {
    color: '#ccc',
    fontSize: 16,
    fontWeight: '500'
  },
  pathCurrent: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginVertical: 5,
    textAlign: 'center'
  },
  pathCost: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold'
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  currentNode: { 
    color: "#fff", 
    fontWeight: "700", 
    fontSize: 18,
    marginRight: 10
  },
  nodeInput: {
    backgroundColor: "#FFF1A6",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    color: "#555",
    fontSize: 16,
    minWidth: 60,
    textAlign: "center",
    marginRight: 15,
    fontWeight: 'bold'
  },
  confirmBtn: {
    backgroundColor: "#FF8FAB",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  confirmText: { 
    color: "#fff", 
    fontWeight: "700", 
    fontSize: 16 
  },
  resetBtn: {
    backgroundColor: "#555",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 40,
  },
  resetText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14
  },
  btnDisabled: {
      opacity: 0.5,
  },
  
  
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    backgroundColor: "#FFF",
    width: 300,
    borderRadius: 20,
    alignItems: "center",
    padding: 25,
    borderWidth: 3,
    borderColor: "#FF8FAB", 
  },
  modalCardStar3: {
      borderColor: "#FFD700", 
  },
  modalCardStar2: {
      borderColor: "#00FFFF", 
  },
  modalCardStar1: {
      borderColor: "#A8E6CF", 
  },
  modalCardStar0: {
      borderColor: "#FF8FAB", 
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
  },
  starContainer: {
      flexDirection: 'row',
      marginBottom: 15,
  },
  modalMessage: {
    textAlign: "center",
    marginBottom: 20,
    fontSize: 16,
    color: "#555",
  },
  modalButton: {
    width: "100%",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginVertical: 5,
    backgroundColor: "#777", 
  },
  modalButtonPrimary: {
    backgroundColor: "#00FFFF", 
  },
  modalButtonText: {
    color: "#222",
    fontWeight: "bold",
    fontSize: 16,
  },
});