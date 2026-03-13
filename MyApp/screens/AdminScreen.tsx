import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert,
  Dimensions, ActivityIndicator, Modal, Platform
} from 'react-native';
import axios from 'axios';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { AntDesign, Feather } from '@expo/vector-icons';
import API_BASE_URL from '../config'; 

const { width } = Dimensions.get('window');
const CANVAS_SIZE = width * 0.95;

interface Node {
  label: string;
  x: number;
  y: number;
  color: string;
}

interface Edge {
  from_label: string;
  to_label: string;
  weight: number | null;
}

interface Graph {
  id: number | null;
  name: string;
  directed: boolean;
  weighted: boolean;
  nodes: Node[];
  edges: Edge[];
}

export default function AdminScreen() {
  const [graphs, setGraphs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentGraph, setCurrentGraph] = useState<Graph>({
    id: null,
    name: '',
    directed: false,
    weighted: false,
    nodes: [],
    edges: [],
  });
  const [nextNodeLabel, setNextNodeLabel] = useState('A');
  const [edgeInput, setEdgeInput] = useState({ from: '', to: '', weight: '' });


  const ADMIN_USER_ID = 1; 

  useEffect(() => {
    fetchGraphs();
  }, []);

  const fetchGraphs = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/api/admin/graphs`);
      setGraphs(response.data);
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể tải danh sách đồ thị.');
    } finally {
      setLoading(false);
    }
  };

  const loadGraphForEdit = async (id: number) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/api/admin/graphs/${id}`);
      const data = response.data;
     
      const nodesWithLabel = data.nodes.map((n: any) => ({
        label: n.label,
        x: n.pos_x,
        y: n.pos_y,
        color: '#ffc107',
      }));


      const idToLabelMap = data.nodes.reduce((acc: any, n: any) => {
        acc[n.id] = n.label;
        return acc;
      }, {});

      const edgesWithLabel = data.edges.map((e: any) => ({
        from_label: idToLabelMap[e.from_node],
        to_label: idToLabelMap[e.to_node],
        weight: e.weight !== null ? String(e.weight) : '',
      }));

      setCurrentGraph({
        id: data.id,
        name: data.name,
        directed: data.directed === 1,
        weighted: data.weighted === 1,
        nodes: nodesWithLabel,
        edges: edgesWithLabel,
      });


      const labels = nodesWithLabel.map((n: any) => n.label);
      let nextChar = 'A';
      while (labels.includes(nextChar)) {
          nextChar = String.fromCharCode(nextChar.charCodeAt(0) + 1);
      }
      setNextNodeLabel(nextChar);
      
      setModalVisible(true);
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể tải chi tiết đồ thị.');
    } finally {
      setLoading(false);
    }
  };

  const handleCanvasPress = (event: any) => {
    if (currentGraph.nodes.length >= 26) {
      Alert.alert('Cảnh báo', 'Giới hạn 26 nodes (A-Z).');
      return;
    }
    const { locationX, locationY } = event.nativeEvent;
    

    const newX = Math.max(10, Math.min(CANVAS_SIZE - 10, locationX));
    const newY = Math.max(10, Math.min(CANVAS_SIZE - 10, locationY));

    const newNode: Node = {
      label: nextNodeLabel,
      x: newX,
      y: newY,
      color: '#ffc107',
    };
    
    setCurrentGraph(prev => ({ ...prev, nodes: [...prev.nodes, newNode] }));
    

    setNextNodeLabel(prev => String.fromCharCode(prev.charCodeAt(0) + 1));
  };

  const handleDeleteNode = (label: string) => {
    Alert.alert(
      'Xác nhận',
      `Bạn có chắc chắn muốn xóa node ${label}?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => {
            const newNodes = currentGraph.nodes.filter(n => n.label !== label);
            const newEdges = currentGraph.edges.filter(
              e => e.from_label !== label && e.to_label !== label
            );
            setCurrentGraph(prev => ({
              ...prev,
              nodes: newNodes,
              edges: newEdges,
            }));
            
          },
        },
      ]
    );
  };
  
  const handleAddEdge = () => {
    const { from, to, weight } = edgeInput;
    if (!from || !to) {
      Alert.alert('Lỗi', 'Vui lòng nhập node đầu và node cuối cho cạnh.');
      return;
    }
    
    const nodeLabels = currentGraph.nodes.map(n => n.label);
    if (!nodeLabels.includes(from) || !nodeLabels.includes(to)) {
        Alert.alert('Lỗi', 'Node không tồn tại. Vui lòng kiểm tra lại Label.');
        return;
    }

    const newEdge: Edge = {
      from_label: from,
      to_label: to,
      weight: currentGraph.weighted ? (Number(weight) || null) : null,
    };
    
    setCurrentGraph(prev => ({ ...prev, edges: [...prev.edges, newEdge] }));
    setEdgeInput({ from: '', to: '', weight: '' }); 
  };
  
  const handleDeleteEdge = (index: number) => {
      const newEdges = currentGraph.edges.filter((_, i) => i !== index);
      setCurrentGraph(prev => ({ ...prev, edges: newEdges }));
  };

  const handleSaveGraph = async () => {
    if (!currentGraph.name || currentGraph.nodes.length < 2) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên và cần ít nhất 2 nodes.');
      return;
    }
    

    const dataToSend = {
      id: currentGraph.id,
      name: currentGraph.name,
      created_by: ADMIN_USER_ID,
      directed: currentGraph.directed ? 1 : 0,
      weighted: currentGraph.weighted ? 1 : 0,
      nodes: currentGraph.nodes.map(n => ({ label: n.label, x: n.x, y: n.y })),
      edges: currentGraph.edges.map(e => ({
        from_label: e.from_label,
        to_label: e.to_label,
        weight: e.weight ? Number(e.weight) : null,
      })),
    };

    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/api/admin/graphs`, dataToSend);
      Alert.alert('Thành công', response.data.message);
      setModalVisible(false);
      fetchGraphs();
    } catch (error: any) {
      Alert.alert('Lỗi', error.response?.data?.message || 'Lỗi khi lưu đồ thị.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleDeleteGraph = (id: number) => {
    Alert.alert(
      'Xác nhận',
      'Bạn có chắc chắn muốn xóa đồ thị này? Thao tác này không thể hoàn tác.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const response = await axios.delete(`${API_BASE_URL}/api/admin/graphs/${id}`);
              Alert.alert('Thành công', response.data.message);
              fetchGraphs();
            } catch (error) {
              Alert.alert('Lỗi', 'Không thể xóa đồ thị.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };
  
  const createNewGraph = () => {
    setCurrentGraph({
        id: null,
        name: '',
        directed: false,
        weighted: false,
        nodes: [],
        edges: [],
    });
    setNextNodeLabel('A');
    setEdgeInput({ from: '', to: '', weight: '' });
    setModalVisible(true);
  }

  const renderGraphCanvas = () => (
    <View style={styles.canvasContainer}>
      <TouchableOpacity
        style={styles.canvas}
        onPress={handleCanvasPress}
        activeOpacity={1}
      >
        <Svg height={CANVAS_SIZE} width={CANVAS_SIZE}>
          {/* Render Edges */}
          {currentGraph.edges.map((edge, index) => {
            const fromNode = currentGraph.nodes.find(n => n.label === edge.from_label);
            const toNode = currentGraph.nodes.find(n => n.label === edge.to_label);
            if (!fromNode || !toNode) return null;

            return (
              <Line
                key={index}
                x1={fromNode.x}
                y1={fromNode.y}
                x2={toNode.x}
                y2={toNode.y}
                stroke="#ccc"
                strokeWidth="2"
                markerEnd={currentGraph.directed ? "url(#arrow)" : undefined}
              />
            );
          })}
          
          {/* Render Nodes */}
          {currentGraph.nodes.map((node, index) => (
            <React.Fragment key={index}>
              <Circle
                cx={node.x}
                cy={node.y}
                r="15"
                fill="#222"
                stroke={node.color}
                strokeWidth="3"
                onPress={() => handleDeleteNode(node.label)}
              />
              <SvgText
                x={node.x}
                y={node.y + 5}
                textAnchor="middle"
                fill="#fff"
                fontSize="14"
                fontWeight="bold"
              >
                {node.label}
              </SvgText>
            </React.Fragment>
          ))}
        </Svg>
      </TouchableOpacity>
      <Text style={styles.infoText}>Click vào canvas để thêm node mới ({nextNodeLabel})</Text>
      <Text style={styles.infoText}>Click vào node để xóa node</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bảng điều khiển Admin</Text>
      <TouchableOpacity style={styles.mainButton} onPress={createNewGraph} disabled={loading}>
        <Feather name="plus-circle" size={18} color="#fff" style={{marginRight: 5}} />
        <Text style={styles.mainButtonText}>Tạo Đề Mới</Text>
      </TouchableOpacity>
      
      {loading && <ActivityIndicator size="large" color="#00FFFF" style={{ marginVertical: 20 }} />}
      
      <Text style={styles.subtitle}>Danh sách Đồ thị (Đề bài):</Text>
      <ScrollView style={{ width: '95%' }}>
        {graphs.length > 0 ? (
          graphs.map(graph => (
            <View key={graph.id} style={styles.graphItem}>
              <Text style={styles.graphName}>{graph.name} (ID: {graph.id})</Text>
              <Text style={styles.graphInfo}>
                {graph.directed ? 'Có hướng' : 'Vô hướng'} | {graph.weighted ? 'Có trọng số' : 'Không trọng số'}
              </Text>
              <View style={styles.graphActions}>
                <TouchableOpacity style={[styles.actionButton, styles.editButton]} onPress={() => loadGraphForEdit(graph.id)}>
                  <Feather name="edit" size={16} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={() => handleDeleteGraph(graph.id)}>
                  <Feather name="trash-2" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          !loading && <Text style={styles.infoText}>Chưa có đề bài nào.</Text>
        )}
      </ScrollView>
      
      {/* Modal chỉnh sửa/tạo đồ thị */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{currentGraph.id ? 'Sửa Đồ thị' : 'Tạo Đồ thị Mới'}</Text>
            <ScrollView style={{ maxHeight: Dimensions.get('window').height * 0.7, width: '100%' }}>
              
              {/* Cài đặt chung */}
              <TextInput
                style={styles.input}
                placeholder="Tên đề bài/đồ thị"
                placeholderTextColor="#999"
                value={currentGraph.name}
                onChangeText={text => setCurrentGraph(prev => ({ ...prev, name: text }))}
              />
              <View style={styles.configRow}>
                <Text style={styles.configLabel}>Có hướng</Text>
                <TouchableOpacity 
                    style={[styles.configButton, currentGraph.directed && styles.configButtonActive]}
                    onPress={() => setCurrentGraph(prev => ({ ...prev, directed: !prev.directed }))}
                >
                    <Text style={styles.configButtonText}>{currentGraph.directed ? 'CÓ' : 'KHÔNG'}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.configRow}>
                <Text style={styles.configLabel}>Có trọng số</Text>
                <TouchableOpacity 
                    style={[styles.configButton, currentGraph.weighted && styles.configButtonActive]}
                    onPress={() => setCurrentGraph(prev => ({ ...prev, weighted: !prev.weighted }))}
                >
                    <Text style={styles.configButtonText}>{currentGraph.weighted ? 'CÓ' : 'KHÔNG'}</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.sectionTitle}>1. Vị trí Nodes (Nodes: {currentGraph.nodes.length})</Text>
              {renderGraphCanvas()}
              
              <Text style={styles.sectionTitle}>2. Cạnh (Edges: {currentGraph.edges.length})</Text>
              
              {/* Thêm Cạnh */}
              <View style={styles.edgeInputContainer}>
                <TextInput
                  style={[styles.inputSmall, { flex: 1 }]}
                  placeholder="Node đầu (Label)"
                  placeholderTextColor="#999"
                  autoCapitalize="characters"
                  value={edgeInput.from}
                  onChangeText={text => setEdgeInput(prev => ({ ...prev, from: text.toUpperCase() }))}
                />
                <Feather name={currentGraph.directed ? "arrow-right" : "git-commit"} size={20} color="#fff" style={{marginHorizontal: 5}}/>
                <TextInput
                  style={[styles.inputSmall, { flex: 1 }]}
                  placeholder="Node cuối (Label)"
                  placeholderTextColor="#999"
                  autoCapitalize="characters"
                  value={edgeInput.to}
                  onChangeText={text => setEdgeInput(prev => ({ ...prev, to: text.toUpperCase() }))}
                />
                {currentGraph.weighted && (
                    <TextInput
                      style={[styles.inputSmall, { width: 60 }]}
                      placeholder="Trọng số"
                      placeholderTextColor="#999"
                      keyboardType="numeric"
                      value={edgeInput.weight}
                      onChangeText={text => setEdgeInput(prev => ({ ...prev, weight: text }))}
                    />
                )}
                <TouchableOpacity style={styles.addEdgeButton} onPress={handleAddEdge}>
                  <Feather name="plus" size={20} color="#333" />
                </TouchableOpacity>
              </View>

              {/* Danh sách Cạnh */}
              <View style={styles.edgeList}>
                {currentGraph.edges.map((edge, index) => (
                    <View key={index} style={styles.edgeItem}>
                        <Text style={styles.edgeText}>
                            {edge.from_label} {currentGraph.directed ? '→' : '↔'} {edge.to_label} 
                            {currentGraph.weighted && ` (Trọng số: ${edge.weight !== null ? edge.weight : '?'})`}
                        </Text>
                        <TouchableOpacity onPress={() => handleDeleteEdge(index)}>
                            <Feather name="x-circle" size={18} color="#FF6347" />
                        </TouchableOpacity>
                    </View>
                ))}
              </View>
            </ScrollView>
            
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveGraph} disabled={loading}>
              <Text style={styles.mainButtonText}>{loading ? 'Đang lưu...' : (currentGraph.id ? 'Lưu Cập Nhật' : 'Tạo Đề Bài')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)}>
              <Text style={styles.closeButtonText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#222',
    padding: 10,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00FFFF',
    marginVertical: 10,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    alignSelf: 'flex-start',
    marginLeft: 10,
    marginTop: 20,
    marginBottom: 10,
  },
  mainButton: {
    backgroundColor: '#00FFFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  mainButtonText: {
    color: '#222',
    fontWeight: 'bold',
    fontSize: 16,
  },

  graphItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#333',
    padding: 15,
    borderRadius: 8,
    marginBottom: 8,
    width: '100%',
    borderLeftWidth: 5,
    borderLeftColor: '#00FFFF',
  },
  graphName: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    flexShrink: 1,
    marginRight: 10,
  },
  graphInfo: {
    color: '#ccc',
    fontSize: 12,
    flexShrink: 1,
    marginRight: 10,
  },
  graphActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 6,
    borderRadius: 4,
    marginLeft: 8,
  },
  editButton: {
    backgroundColor: '#FFD700',
  },
  deleteButton: {
    backgroundColor: '#FF6347',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '95%',
    backgroundColor: '#2b2b2b',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
  },
  input: {
    width: '100%',
    backgroundColor: '#444',
    color: '#fff',
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#00FFFF',
  },
  configRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginVertical: 10,
    alignItems: 'center',
  },
  configLabel: { 
    color: '#fff', 
    fontSize: 16 
  },
  configButton: { 
    paddingVertical: 8, 
    paddingHorizontal: 15, 
    borderRadius: 8, 
    backgroundColor: '#555' 
  },
  configButtonActive: { 
    backgroundColor: '#00FFFF' 
  },
  configButtonText: { 
    color: '#fff', 
    fontWeight: 'bold' 
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 20,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },

  canvasContainer: {
    borderWidth: 2,
    borderColor: '#00FFFF',
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  canvas: {
    width: CANVAS_SIZE,
    height: CANVAS_SIZE,
    backgroundColor: '#333',
  },
  infoText: {
    color: '#ccc',
    fontSize: 12,
    marginVertical: 5,
  },

  edgeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  inputSmall: {
    backgroundColor: '#444',
    color: '#fff',
    padding: 8,
    borderRadius: 5,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#888',
    textAlign: 'center',
    ...Platform.select({
      ios: { paddingVertical: 12 },
      android: { paddingVertical: 8 },
    }),
  },
  addEdgeButton: {
    backgroundColor: '#A8E6CF',
    padding: 8,
    borderRadius: 5,
    marginLeft: 5,
  },
  edgeList: {
      width: '100%',
      maxHeight: 150,
      marginBottom: 20,
  },
  edgeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#444',
    padding: 10,
    borderRadius: 5,
    marginVertical: 3,
  },
  edgeText: {
    color: '#fff',
    fontSize: 14,
  },
  saveButton: {
    backgroundColor: '#A8E6CF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginVertical: 10,
    width: '100%',
    alignItems: 'center',
  },
  closeButton: {
    padding: 10,
  },
  closeButtonText: {
    color: '#FF6347',
    fontWeight: 'bold',
  }
});