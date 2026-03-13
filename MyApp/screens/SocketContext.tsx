
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { Alert } from 'react-native';
import API_BASE_URL from "../config";

const SERVER_URL = `${API_BASE_URL}`;

export interface Player {
    id: string;
    user: { name: string; avatar: number };
    isHost: boolean;
    score: number;
    finished?: boolean; 
}
export interface CurrentUser {
    id: string;
    name: string;
    avatar: number;
    isHost: boolean;
}

export interface RoomData {
    id: string;
    maxPlayers: number;
    players: Player[];
    gameState: any;
}


export interface SocketContextType {
    socket: Socket | null;
    isConnected: boolean;
    roomId: string | null;
    setRoomId: (id: string | null) => void;
    playersInRoom: Player[];
    setPlayersInRoom: (players: Player[]) => void;
    currentUser: CurrentUser;
    setCurrentUser: (user: CurrentUser | ((prev: CurrentUser) => CurrentUser)) => void;
    winnerId: string | null; 
    isGameActive: boolean;
    stopGame: () => void;

    
    isRestarting: boolean; 
    resetGameStates: () => void; 
    clearRestartingFlag: () => void; 
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const useSocket = () => {
    const context = useContext(SocketContext);
    if (context === undefined) {
        throw new Error('useSocket must be used within a SocketProvider');
    }
    return context;
};

interface SocketProviderProps {
    children: ReactNode;
}


const MOCK_CURRENT_USER: CurrentUser = { 
    id: "mock_user_1", 
    name: "Player 1", 
    avatar: 1, 
    isHost: false 
};

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [roomId, setRoomId] = useState<string | null>(null);
    const [playersInRoom, setPlayersInRoom] = useState<Player[]>([]);
    const [currentUser, setCurrentUser] = useState<CurrentUser>(MOCK_CURRENT_USER);
    const [winnerId, setWinnerId] = useState<string | null>(null);
    const [isGameActive, setIsGameActive] = useState(false); 
    
    const [isRestarting, setIsRestarting] = useState(false); 

    
    const stopGame = () => {
        setIsGameActive(false);
    };

    
    const resetGameStates = () => {
        setWinnerId(null);
        setIsGameActive(true); 
        setIsRestarting(true); 
    };

    
    const clearRestartingFlag = () => {
        setIsRestarting(false);
    };
    
    useEffect(() => {
        if (!currentUser.id) return; 

        const newSocket = io(SERVER_URL, {
            query: { userId: currentUser.id, userName: currentUser.name, userAvatar: currentUser.avatar },
        });

        newSocket.on('connect', () => {
            setIsConnected(true);
        });

        newSocket.on('disconnect', () => {
            setIsConnected(false);
        });

        newSocket.on('room-update', ({ players, roomId }: { players: Player[], roomId: string }) => {
            setPlayersInRoom(players);
            setRoomId(roomId);
            
            const host = players.find(p => p.isHost);
            setCurrentUser(prev => ({
                ...prev,
                isHost: host?.id === prev.id,
            }));
        });

        newSocket.on('start-game', ({ roomId, numVertices, numEdges }: { roomId: string, numVertices: number, numEdges: number }) => {
            
            setWinnerId(null);
            setIsGameActive(true);
        });

        
        newSocket.on('game-winner', ({ winnerId }: { winnerId: string }) => {
            setWinnerId(winnerId);
            
            stopGame();
        });

        newSocket.on('player-finished-update', ({ players }: { players: Player[] }) => {
            setPlayersInRoom(players);
        });

        newSocket.on('restart-game', () => {
            resetGameStates(); 
            Alert.alert('Game đã được làm mới', 'Bắt đầu chơi lại!');
        });

        newSocket.on('end-game', () => {
            setRoomId(null);
            setPlayersInRoom([]);
            setWinnerId(null);
            setIsGameActive(false);
            Alert.alert('Game đã kết thúc', 'Phòng game đã bị đóng.');
        });

        setSocket(newSocket);

        return () => {
            newSocket.off('game-winner');
            newSocket.off('player-finished-update');
            newSocket.off('restart-game');
            newSocket.off('end-game');
            newSocket.disconnect();
        };
    }, [currentUser.id]);

    const contextValue: SocketContextType = {
        socket,
        isConnected,
        roomId,
        setRoomId,
        playersInRoom,
        setPlayersInRoom, 
        currentUser,
        setCurrentUser,
        winnerId,
        isGameActive,
        stopGame, 
        
        isRestarting, 
        resetGameStates,
        clearRestartingFlag,
    };

    return (
        <SocketContext.Provider value={contextValue}>
            {children}
        </SocketContext.Provider>
    );
};