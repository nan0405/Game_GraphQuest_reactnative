
// navigator.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';

// Import các màn hình
import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import PlayScreen from '../screens/PlayScreen';
import ProfileScreen from '../screens/ProfileScreen';
import MultiplayerScreen from '../screens/MultiplayerScreen';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import AchievementsScreen from '../screens/AchievementsScreen';
import MultiplayerGameScreen from '../screens/MultiplayerGameScreen';
import PlaymulScreen from "../screens/PlaymulScreen";
import AdminScreen from "../screens/AdminScreen";
import RegisterScreen from "../screens/RegisterScreen";



// Định nghĩa kiểu params cho từng màn hình
export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Admin: { userId: number; email: string; userName: string };
  Home: { email: string; userId: number, userName: string };
  Profile: { email: string };
  Play: { levelNumber: number; userId: number; email: string };
  Multiplayer: undefined;
  Leaderboard: undefined;
  Achievements: undefined;
  // Cập nhật: Playmul cần roomId, numVertices, numEdges
  Playmul: { roomId: string; numVertices: number; numEdges: number; }; 
  // SỬA LỖI TS2345: MultiplayerGame cần nhận thông tin người dùng
  MultiplayerGame: { email: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// Navigator chính
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Register">

        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Register" 
          component={RegisterScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Play"
          component={PlayScreen}
          options={{ title: 'Chơi game' }}
        />
        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ title: 'Thông tin tài khoản' }}
        />
        <Stack.Screen
          name="Multiplayer"
          component={MultiplayerScreen}
          options={{ title: 'Đấu trường' }}
        />
        <Stack.Screen
          name="Leaderboard"
          component={LeaderboardScreen}
          options={{ title: 'Bảng xếp hạng' }}
        />
        <Stack.Screen
          name="Achievements"
          component={AchievementsScreen}
          options={{ title: 'Thành tích' }}
        />
        <Stack.Screen
          name="MultiplayerGame"
          component={MultiplayerGameScreen}
          options={{ title: 'Phòng đấu' }}
        />
        <Stack.Screen 
          name="Playmul" 
          component={PlaymulScreen} />

        <Stack.Screen 
          name="Admin" 
          component={AdminScreen} />

      </Stack.Navigator>
    </NavigationContainer>
  );
}