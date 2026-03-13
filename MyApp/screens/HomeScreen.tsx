    import React, { useEffect, useRef, useState } from "react";
    import {
    View,
    Text,
    ImageBackground,
    TouchableOpacity,
    StyleSheet,
    Image,
    Animated,
    Easing,
    DimensionValue,
    Modal,
    Alert,
    ActivityIndicator,
    } from "react-native";
    import 'react-native-reanimated';
    import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
    import { NativeStackNavigationProp } from '@react-navigation/native-stack';
    import axios from 'axios';
    import API_BASE_URL from "../config"; 
    import { RootStackParamList } from '../navigation/AppNavigator';
    import { Ionicons } from '@expo/vector-icons';
    import Svg, { Path, Defs, Filter, FeDropShadow, Circle } from "react-native-svg";

    // ==================================
    // TYPES & CONSTANTS
    // ==================================
    const MAX_LEVELS_PER_MAP = 5;
    const MAX_MAPS = 10;
    const TOTAL_LEVELS = MAX_LEVELS_PER_MAP * MAX_MAPS;

    interface LevelStatus {
        level_number: number;
        stars: number;
    }

    interface LevelBubbleProps {
        number: number;
        stars: number;
        top: DimensionValue;
        left: DimensionValue;
        active?: boolean;
        completed?: boolean;
        disabled?: boolean;
        onPress: () => void; // Thêm prop onPress
    }

    // ==================================
    // LEVEL BUBBLE Component (UI mới)
    // ==================================
    function LevelBubble({
        number,
        stars,
        top,
        left,
        active = false,
        completed = false,
        disabled = false,
        onPress,
    }: LevelBubbleProps) {
        const scaleAnim = useRef(new Animated.Value(1)).current;
        const glowAnim = useRef(new Animated.Value(0)).current;

        useEffect(() => {
            if (active) {
                Animated.loop(
                    Animated.sequence([
                        Animated.parallel([
                            Animated.timing(scaleAnim, {
                                toValue: 1.25,
                                duration: 800,
                                easing: Easing.inOut(Easing.ease),
                                useNativeDriver: true,
                            }),
                            Animated.timing(glowAnim, {
                                toValue: 1,
                                duration: 800,
                                useNativeDriver: false,
                            }),
                        ]),
                        Animated.parallel([
                            Animated.timing(scaleAnim, {
                                toValue: 1,
                                duration: 800,
                                easing: Easing.inOut(Easing.ease),
                                useNativeDriver: true,
                            }),
                            Animated.timing(glowAnim, {
                                toValue: 0,
                                duration: 800,
                                useNativeDriver: false,
                            }),
                        ]),
                    ])
                ).start();
            } else {
                scaleAnim.setValue(1);
                glowAnim.setValue(0);
            }
        }, [active]);

        const glowColor = glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: ["#ec8068ff", "#ff0000ff"],
        });

        const bubbleColor = completed ? "#33e888ff" : active ? glowColor : "#999596ff";
        const shadowColor = completed ? "#00FFAA" : active ? "#FF4500" : "#FFFFFF55";
        const opacity = disabled ? 0.4 : 1;

        return (
            <TouchableOpacity
                style={[styles.levelBubble, { top, left, opacity }]}
                onPress={onPress}
                disabled={disabled}
            >
                <Animated.View
                    style={[
                        {
                            transform: [{ scale: scaleAnim }],
                            shadowColor,
                            shadowOffset: { width: 0, height: 0 },
                            shadowOpacity: 0.9,
                            shadowRadius: active ? 12 : 8,
                        },
                    ]}
                >
                    <Animated.View
                        style={[
                            styles.levelCircle,
                            {
                                backgroundColor: bubbleColor,
                            },
                        ]}
                    >
                        <Text style={styles.levelNumber}>{number}</Text>
                    </Animated.View>
                </Animated.View>

                <View style={styles.starsContainer}>
                    {Array.from({ length: 3 }, (_, i) => (
                        <Ionicons
                            key={i}
                            name={i < stars ? "star" : "star-outline"}
                            size={12}
                            color="gold"
                            style={{ marginHorizontal: 1 }}
                        />
                    ))}
                </View>
            </TouchableOpacity>
        );
    }

    // ==================================
    // POPUP (TUPPO MODAL) Component
    // ==================================
    function TuppoModal({
        visible,
        onClose,
        onSelect,
    }: {
        visible: boolean;
        onClose: () => void;
        onSelect: (label: string) => void;
    }) {

        const options = [
            { label: "🧑‍💼 Thông tin tài khoản" },
            { label: "⚔️ Phòng đấu" },
            { label: "🏆 Bảng xếp hạng" },
            { label: "🎖️ Thành tích" },
            { label: "🚪 Đăng xuất" },
        ];

        return (
            <Modal transparent visible={visible} animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalBox}>
                        <Text style={styles.modalTitle}>TÙY CHỌN</Text>

                        {options.map((opt, index) => (
                            <TouchableOpacity
                                key={index}
                                style={styles.modalButton}
                                onPress={() => onSelect(opt.label)}
                            >
                                <Text style={styles.modalButtonText}>{opt.label}</Text>
                            </TouchableOpacity>
                        ))}

                        <TouchableOpacity onPress={onClose} style={styles.modalClose}>
                            <Text style={styles.modalCloseText}>Đóng</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        );
    }

    // ==================================
    // MAP CONFIG MODAL (Được tích hợp lại)
    // ==================================
    function MapConfigModal({
        visible,
        onClose,
        onStartGame,
        selectedLevel,
        mapStyle,
        setMapStyle,
        difficulty,
        setDifficulty,
    }: {
        visible: boolean;
        onClose: () => void;
        onStartGame: () => void;
        selectedLevel: number | null;
        mapStyle: string;
        setMapStyle: (style: string) => void;
        difficulty: string;
        setDifficulty: (diff: string) => void;
    }) {
        return (
            <Modal
                animationType="fade"
                transparent={true}
                visible={visible}
                onRequestClose={onClose}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalBox}>
                        <Text style={styles.modalTitle}>Màn {selectedLevel} - Cấu hình</Text>

                        <View style={styles.configRow}>
                            <Text style={styles.configLabel}>Bản đồ:</Text>
                            <View style={styles.configOptions}>
                                <TouchableOpacity
                                    style={[styles.configButton, mapStyle === "forest" && styles.configButtonActive]}
                                    onPress={() => setMapStyle("forest")}
                                >
                                    <Text style={styles.configButtonText}>Rừng</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.configButton, mapStyle === "desert" && styles.configButtonActive]}
                                    onPress={() => setMapStyle("desert")}
                                >
                                    <Text style={styles.configButtonText}>Sa mạc</Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={styles.configRow}>
                            <Text style={styles.configLabel}>Độ khó:</Text>
                            <View style={styles.configOptions}>
                                <TouchableOpacity
                                    style={[styles.configButton, difficulty === "easy" && styles.configButtonActive]}
                                    onPress={() => setDifficulty("easy")}
                                >
                                    <Text style={styles.configButtonText}>Dễ</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.configButton, difficulty === "medium" && styles.configButtonActive]}
                                    onPress={() => setDifficulty("medium")}
                                >
                                    <Text style={styles.configButtonText}>TB</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.configButton, difficulty === "hard" && styles.configButtonActive]}
                                    onPress={() => setDifficulty("hard")}
                                >
                                    <Text style={styles.configButtonText}>Khó</Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        <TouchableOpacity style={styles.playButtonModal} onPress={onStartGame}>
                            <Text style={styles.playText}>BẮT ĐẦU CHƠI</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.modalClose}
                            onPress={onClose}
                        >
                            <Text style={styles.modalCloseText}>Đóng</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        );
    }

    // ==================================
    // MAIN SCREEN (Đổi tên từ LevelSelectScreen)
    // ==================================
    export default function HomeScreen() {
        const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
        const route = useRoute<any>();

        const [userAvatar, setUserAvatar] = useState<number>(1);
        
        const { email } = route.params as { email: string };
        const { userName } = route.params as { userName: string };

        // --- State Cốt Lõi (Lấy từ logic cũ) ---
        const [userId, setUserId] = useState<number | null>(null);
        const [currentLevel, setCurrentLevel] = useState(1); // Cấp độ cao nhất đã mở khóa
        const [completedLevels, setCompletedLevels] = useState<LevelStatus[]>([]);
        const [loading, setLoading] = useState(true);

        // --- State UI Mới ---
        const [showTuppo, setShowTuppo] = useState(false);
        const [currentMap, setCurrentMap] = useState(1);
        const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
        const [showConfigModal, setShowConfigModal] = useState(false);
        const [mapStyle, setMapStyle] = useState("forest");
        const [difficulty, setDifficulty] = useState("medium");

        // ===========================
        // DỮ LIỆU MAPS VÀ VỊ TRÍ (Giữ nguyên cấu trúc của bạn)
        // ===========================
        const mapsData: Record<
            number,
            { number: number; stars: number; top: string; left: string; active?: boolean }[]
        > = {
            1: [
                { number: 1, stars: 0, top: "78%", left: "8%", active: false },
                { number: 2, stars: 0, top: "75%", left: "65%", active: false },
                { number: 3, stars: 0, top: "47%", left: "70%", active: false },
                { number: 4, stars: 0, top: "35%", left: "10%", active: false },
                { number: 5, stars: 0, top: "4%", left: "28%", active: false },
            ],
            2: [
                { number: 6, stars: 0, top: "85%", left: "50%", active: false },
                { number: 7, stars: 0, top: "60%", left: "15%", active: false },
                { number: 8, stars: 0, top: "45%", left: "65%", active: false },
                { number: 9, stars: 0, top: "15%", left: "55%", active: false },
                { number: 10, stars: 0, top: "0%", left: "15%", active: false },
            ],
            3: [
                { number: 11, stars: 0, top: "80%", left: "20%", active: false },
                { number: 12, stars: 0, top: "70%", left: "65%", active: false },
                { number: 13, stars: 0, top: "45%", left: "80%", active: false },
                { number: 14, stars: 0, top: "25%", left: "25%", active: false },
                { number: 15, stars: 0, top: "5%", left: "45%", active: false },
            ],
            4: [
                { number: 16, stars: 0, top: "75%", left: "20%", active: false },
                { number: 17, stars: 0, top: "75%", left: "75%", active: false },
                { number: 18, stars: 0, top: "45%", left: "58%", active: false },
                { number: 19, stars: 0, top: "30%", left: "15%", active: false },
                { number: 20, stars: 0, top: "0%", left: "7%", active: false },
            ],
            5: [
                { number: 21, stars: 0, top: "78%", left: "15%", active: false },
                { number: 22, stars: 0, top: "60%", left: "45%", active: false },
                { number: 23, stars: 0, top: "40%", left: "60%", active: false },
                { number: 24, stars: 0, top: "25%", left: "70%", active: false },
                { number: 25, stars: 0, top: "10%", left: "0%", active: false },
            ],
            6: [
                { number: 26, stars: 0, top: "75%", left: "10%", active: false },
                { number: 27, stars: 0, top: "70%", left: "77%", active: false },
                { number: 28, stars: 0, top: "50%", left: "10%", active: false },
                { number: 29, stars: 0, top: "25%", left: "65%", active: false },
                { number: 30, stars: 0, top: "5%", left: "20%", active: false },
            ],
            7: [
                { number: 31, stars: 0, top: "70%", left: "5%", active: false },
                { number: 32, stars: 0, top: "60%", left: "70%", active: false },
                { number: 33, stars: 0, top: "45%", left: "45%", active: false },
                { number: 34, stars: 0, top: "20%", left: "5%", active: false },
                { number: 35, stars: 0, top: "5%", left: "75%", active: false },
            ],
            8: [
                { number: 36, stars: 0, top: "85%", left: "45%", active: false },
                { number: 37, stars: 0, top: "55%", left: "20%", active: false },
                { number: 38, stars: 0, top: "30%", left: "40%", active: false },
                { number: 39, stars: 0, top: "15%", left: "20%", active: false },
                { number: 40, stars: 0, top: "0%", left: "50%", active: false },
            ],
            9: [
                { number: 41, stars: 0, top: "80%", left: "60%", active: false },
                { number: 42, stars: 0, top: "60%", left: "60%", active: false },
                { number: 43, stars: 0, top: "45%", left: "25%", active: false },
                { number: 44, stars: 0, top: "25%", left: "30%", active: false },
                { number: 45, stars: 0, top: "5%", left: "60%", active: false },
            ],
            10: [
                { number: 46, stars: 0, top: "85%", left: "20%", active: false },
                { number: 47, stars: 0, top: "65%", left: "40%", active: false },
                { number: 48, stars: 0, top: "45%", left: "10%", active: false },
                { number: 49, stars: 0, top: "25%", left: "40%", active: false },
                { number: 50, stars: 0, top: "5%", left: "35%", active: false },
            ],
        };

        const mapImages: Record<number, any> = {
            1: require("../assets/map_1.jpg"),
            2: require("../assets/map_2.jpg"),
            3: require("../assets/map_3.jpg"),
            4: require("../assets/map_4.jpg"),
            5: require("../assets/map_5.jpg"),
            6: require("../assets/map_6.jpg"),
            7: require("../assets/map_7.jpg"),
            8: require("../assets/map_8.jpg"),
            9: require("../assets/map_9.jpg"),
            10: require("../assets/map_10.jpg"),
        };


        // ===========================
        // LOGIC CỐT LÕI (Từ logic cũ)
        // ===========================

        // 1. Fetch User ID
        useEffect(() => {
            const fetchUser = async () => {
                try {
                    const response = await axios.post(`${API_BASE_URL}/api/get-user`, { email });
                    const user = response.data.user;
                    setUserId(user.id);
                } catch (error) {
                }
            };
            fetchUser();
        }, [email]);

        // 2. Fetch Level Status
        const fetchLevelStatus = async () => {
            if (userId === null) return;
            setLoading(true);
            try {
                const response = await axios.post(`${API_BASE_URL}/api/get-level-status`, { userId });
                const { currentLevel: apiCurrentLevel, completedLevels: apiCompletedLevels } = response.data;
                
                setCurrentLevel(apiCurrentLevel);
                setCompletedLevels(apiCompletedLevels);
                
                // Tự động chuyển đến map chứa cấp độ hiện tại
                const mapIndex = Math.ceil(apiCurrentLevel / MAX_LEVELS_PER_MAP);
                setCurrentMap(mapIndex);

            } catch (error) {
            } finally {
                setLoading(false);
            }
        };

        // 3. Tải trạng thái level khi user ID có và khi màn hình focus
        useFocusEffect(
            React.useCallback(() => {
                if (userId !== null) {
                    fetchLevelStatus();
                }
            }, [userId])
        );

        // 4. Xử lý khi bấm vào Level Bubble
        const handleLevelPress = (levelNum: number) => {
            const isCompleted = completedLevels.some(l => l.level_number === levelNum);
            
            if (levelNum > currentLevel && !isCompleted) {
                Alert.alert("Chưa Mở Khóa", `Bạn cần hoàn thành Màn ${currentLevel} để mở khóa Màn ${levelNum}.`);
                return;
            }

            setSelectedLevel(levelNum);
            setShowConfigModal(true);
        };

        // 5. Bắt đầu Game
        const handleStartGame = () => {
            setShowConfigModal(false);
            if (selectedLevel !== null && userId !== null) {
                // SỬ DỤNG LOGIC CỐT LÕI navigation.navigate("Play")
                navigation.navigate("Play", { levelNumber: selectedLevel, userId, email });
            }
        };
        
        // 6. Xử lý Tuppo Modal Navigation
        const handleOptionSelect = (label: string) => {
            setShowTuppo(false);
            switch (label) {
                case "🎖️ Thành tích":
                    navigation.navigate("Achievements");
                    break;
                case "🏆 Bảng xếp hạng":
                    navigation.navigate("Leaderboard");
                    break;
                case "🧑‍💼 Thông tin tài khoản":
                    navigation.navigate("Profile", { email });
                    break;
                case "⚔️ Phòng đấu":
                    if (email) {
                        navigation.navigate("MultiplayerGame", { email });
                    } else {
                        Alert.alert("Lỗi", "Không tìm thấy thông tin người dùng. Vui lòng đăng nhập lại.");
                        navigation.navigate("Login");
                    }
                    break;

                case "🚪 Đăng xuất":
                    // Logic đăng xuất
                    Alert.alert("Đăng xuất", "Bạn đã đăng xuất.");
                    navigation.navigate("Login");
                    break;
                default:
                    Alert.alert("🧭 Thông báo", `Bạn đã chọn: ${label}`);
                    break;
            }
        };
        
        
        // 7. Render Level Data cho Map hiện tại
        const currentMapLevels = mapsData[currentMap] || [];
        
        const levelsToRender = currentMapLevels.map((lvl) => {
            const status = completedLevels.find(l => l.level_number === lvl.number);
            const isCompleted = status !== undefined;
            const stars = status ? status.stars : 0;
            const isActive = lvl.number === currentLevel;
            const isDisabled = lvl.number > currentLevel;

            return {
                ...lvl,
                stars: stars,
                completed: isCompleted,
                active: isActive,
                disabled: isDisabled,
            };
        });


        if (loading || userId === null) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#00BFFF" />
                    <Text style={styles.loadingText}>Đang tải trạng thái người chơi...</Text>
                </View>
            );
        }
        
        // Tìm level cao nhất đang active để hiển thị trên nút PLAY lớn
        const nextLevelToPlay = Math.min(currentLevel, TOTAL_LEVELS);


        return (
            <ImageBackground
                source={mapImages[currentMap]} 
                style={styles.container}
                resizeMode="cover"
            >

                {/* HEADER */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.settingButton}
                        onPress={() => setShowTuppo(true)}
                    >
                        <Image
                            source={require("../assets/setting.png")}
                            style={styles.settingIcon}
                        />
                    </TouchableOpacity>

                    <View style={styles.headerCenter}>
                        {[
                            // Ví dụ về thông tin tài nguyên
                            { icon: require("../assets/ticket.png"), value: 61 },
                            { icon: require("../assets/heart.png"), value: 15 },
                            { icon: require("../assets/money.png"), value: 15 },
                        ].map((item, i) => (
                            <View key={i} style={styles.infoBox}>
                                <Image source={item.icon} style={styles.infoIcon} />
                                <View style={styles.infoBg}>
                                    <Text style={styles.infoText}>{item.value}</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                </View>

                {/* LEVEL BUBBLES */}
                <View style={styles.levelContainer}>
                    {levelsToRender.map((lvl) => (
                        <LevelBubble
                            key={lvl.number}
                            number={lvl.number}
                            stars={lvl.stars}
                            top={lvl.top as DimensionValue}
                            left={lvl.left as DimensionValue}
                            active={lvl.active}
                            completed={lvl.completed}
                            disabled={lvl.disabled}
                            onPress={() => handleLevelPress(lvl.number)}
                        />
                    ))}
                </View>

                {/* NÚT CHUYỂN MAP & CHƠI */}
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 65 }}>
                    <TouchableOpacity
                        style={[styles.switchMapBtn, { marginRight: 10, opacity: currentMap === 1 ? 0.5 : 1 }]}
                        disabled={currentMap === 1 || loading}
                        onPress={() => setCurrentMap((m) => Math.max(1, m - 1))}
                    >
                        <Text style={styles.playText}>⬅ MAP</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.playButton}
                        // Bấm nút PLAY lớn sẽ mở config modal cho cấp độ hiện tại (nextLevelToPlay)
                        onPress={() => handleLevelPress(nextLevelToPlay)} 
                    >
                        <Text style={styles.playText}>MÀN {nextLevelToPlay}</Text>
                    </TouchableOpacity>


                    <TouchableOpacity
                        style={[styles.switchMapBtn, { marginLeft: 10, opacity: currentMap === MAX_MAPS ? 0.5 : 1 }]}
                        disabled={currentMap === MAX_MAPS || loading}
                        onPress={() => setCurrentMap((m) => Math.min(MAX_MAPS, m + 1))}
                    >
                        <Text style={styles.playText}>MAP ➡</Text>
                    </TouchableOpacity>
                </View>

                {/* POPUPs */}
                <TuppoModal
                    visible={showTuppo}
                    onClose={() => setShowTuppo(false)}
                    onSelect={handleOptionSelect}
                />

                <MapConfigModal
                    visible={showConfigModal}
                    onClose={() => setShowConfigModal(false)}
                    onStartGame={handleStartGame}
                    selectedLevel={selectedLevel}
                    mapStyle={mapStyle}
                    setMapStyle={setMapStyle}
                    difficulty={difficulty}
                    setDifficulty={setDifficulty}
                />

            </ImageBackground>
        );
    }

    // ==================================
    // STYLES
    // ==================================
    const styles = StyleSheet.create({
        container: { flex: 1, alignItems: "center" },
        loadingContainer: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#1E1E2F',
        },
        loadingText: {
            color: '#fff',
            fontSize: 18,
            marginTop: 10,
        },
        header: {
            width: "100%",
            height: 80,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            marginTop: 30,
        },
        headerCenter: { flexDirection: "row", alignItems: "center", gap: 10 },
        infoBox: { flexDirection: "row", alignItems: "center" },
        infoIcon: { width: 32, height: 32, marginRight: -10, zIndex: 2 },
        infoBg: {
            backgroundColor: "rgba(0,0,0,0.8)",
            borderTopRightRadius: 12,
            borderBottomRightRadius: 12,
            paddingHorizontal: 15,
            height: 23,
            justifyContent: "center",
        },
        infoText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
        settingButton: {
            width: 40,
            height: 40,
            backgroundColor: "rgba(33, 37, 70, 0.84)",
            borderRadius: 10,
            justifyContent: "center",
            alignItems: "center",
            shadowColor: "#00FFFF",
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.9,
            shadowRadius: 8,
            elevation: 10,
        },
        settingIcon: { width: 38, height: 38, tintColor: "#fff" },
        levelContainer: { flex: 1, width: "100%", position: "relative" },
        levelBubble: { position: "absolute", alignItems: "center" },
        levelCircle: {
            width: 64,
            height: 64,
            borderRadius: 32,
            justifyContent: "center",
            alignItems: "center",
            borderWidth: 2,
            borderColor: "#FFFFFF55",
        },
        levelNumber: { color: "#fff", fontSize: 20, fontWeight: "bold" },
        starsContainer: { flexDirection: "row", marginTop: 4 },
        playButton: {
            backgroundColor: "#00CC33",
            paddingVertical: 12,
            paddingHorizontal: 50,
            borderRadius: 12,
        },
        playButtonModal: { // Nút chơi trong Modal
            backgroundColor: "#00CC33",
            paddingVertical: 14,
            paddingHorizontal: 60,
            borderRadius: 12,
            marginTop: 20,
            marginBottom: 10,
            width: '90%',
            alignItems: 'center',
        },
        switchMapBtn: {
            backgroundColor: "#3388FF",
            paddingVertical: 12,
            paddingHorizontal: 25,
            borderRadius: 12,
        },
        playText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
        // Modal & Config Styles
        modalOverlay: {
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.6)",
            justifyContent: "center",
            alignItems: "center",
        },
        modalBox: {
            backgroundColor: "#1E1E2F",
            padding: 25,
            borderRadius: 20,
            width: "80%",
            alignItems: "center",
            borderWidth: 2,
            borderColor: "#FFD700",
        },
        modalTitle: {
            fontSize: 20,
            fontWeight: "bold",
            color: "#fff",
            marginBottom: 15,
            borderBottomWidth: 1,
            borderBottomColor: "#444",
            paddingBottom: 5,
        },
        modalButton: {
            backgroundColor: "#333",
            paddingVertical: 10,
            paddingHorizontal: 20,
            borderRadius: 12,
            width: "100%",
            alignItems: "center",
            marginVertical: 5,
        },
        modalButtonText: {
            color: "#fff",
            fontSize: 16,
        },
        modalClose: {
            marginTop: 15,
            padding: 5,
        },
        modalCloseText: {
            color: "#00FFFF",
            fontWeight: "bold",
            fontSize: 16,
        },
        configRow: {
            flexDirection: "row",
            justifyContent: "space-between",
            width: "90%",
            marginVertical: 10,
            alignItems: "center",
        },
        configLabel: { color: "#fff", fontSize: 16, fontWeight: '500' },
        configOptions: { flexDirection: "row", backgroundColor: "#333", borderRadius: 8 },
        configButton: { paddingVertical: 8, paddingHorizontal: 15 },
        configButtonActive: { backgroundColor: "#FF4500", borderRadius: 8 },
        configButtonText: { color: "#fff", fontWeight: "bold" },
    });