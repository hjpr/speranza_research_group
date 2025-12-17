import React from 'react';
import { Reshaped, View } from 'reshaped';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import DemoPage from './components/DemoPage';
import AdminPage from './components/AdminPage';
import 'reshaped/themes/reshaped/theme.css'; // Import default theme
import './index.css';

function App() {
  return (
    <Reshaped theme="reshaped" defaultColorMode="dark">
      <View minHeight="100vh">
        <Router>
          <Routes>
            <Route path="/" element={<DemoPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </Router>
      </View>
    </Reshaped>
  );
}

export default App;
