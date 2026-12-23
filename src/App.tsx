import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueueProvider } from './context/QueueContext';
import { ThemeProvider } from './context/ThemeContext';
import { DemoControlPage } from './pages/DemoControlPage';
import { LedDisplayPage } from './pages/LedDisplayPage';
import { TabletKioskPage } from './pages/TabletKioskPage';

export function App() {
  return (
    <ThemeProvider>
      <QueueProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<TabletKioskPage />} />
            <Route path="/display" element={<LedDisplayPage />} />
            <Route path="/demo" element={<DemoControlPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </QueueProvider>
    </ThemeProvider>
  );
}

export default App;
