import React from 'react';
import AppNavigator from './navigation/AppNavigator';
import { SocketProvider } from './screens/SocketContext'; // nhớ đường dẫn chính xác

export default function App() {
  return (
    <SocketProvider>
      <AppNavigator />
    </SocketProvider>
  );
}
