import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useEffect, useState } from 'react';
import AppLayout from './components/AppLayout';
import DashboardPage from './pages/DashboardPage';
import BroadcastPage from './pages/BroadcastPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';
import './App.css';
import './pages.css';
const initialBroadcast = { status: 'idle', source: null, message: 'Ready to start a broadcast.' };
function App() {
  const [broadcast, setBroadcast] = useState(initialBroadcast),
    [video, setVideo] = useState(''),
    [streamKeys, setStreamKeys] = useState(['']),
    [loop, setLoop] = useState(true),
    [encodingProfile, setEncodingProfile] = useState('balanced'),
    [system, setSystem] = useState(null),
    [error, setError] = useState(''),
    [pending, setPending] = useState(false);
  const active = ['starting', 'live', 'stopping'].includes(broadcast.status);
  useEffect(() => {
    if (!window.electronAPI) return undefined;
    const off = window.electronAPI.onBroadcastStatus(setBroadcast);
    window.electronAPI
      .getBroadcastStatus()
      .then(setBroadcast)
      .catch((e) => setError(e.message));
    return off;
  }, []);
  const electron = () => {
    if (!window.electronAPI)
      throw new Error('Electron IPC is unavailable. Open the app with npm run dev.');
    return window.electronAPI;
  };
  const actions = {
    selectVideo: async () => {
      try {
        setError('');
        const selected = await electron().selectVideo();
        if (selected) setVideo(selected);
      } catch (e) {
        setError(e.message);
      }
    },
    startBroadcast: async () => {
      try {
        setPending(true);
        setError('');
        setBroadcast(
          await electron().startBroadcast({ source: video, streamKeys, loop, encodingProfile }),
        );
        setStreamKeys(['']);
      } catch (e) {
        setError(e.message);
      } finally {
        setPending(false);
      }
    },
    stopBroadcast: async () => {
      try {
        setPending(true);
        setBroadcast(await electron().stopBroadcast());
      } catch (e) {
        setError(e.message);
      } finally {
        setPending(false);
      }
    },
    refreshSystem: async () => {
      try {
        setSystem(await electron().getSystemInfo());
      } catch (e) {
        setError(e.message);
      }
    },
  };
  const model = {
    broadcast,
    video,
    streamKeys,
    loop,
    encodingProfile,
    system,
    error,
    pending,
    active,
    setStreamKeys,
    setLoop,
    setEncodingProfile,
    ...actions,
  };
  return (
    <BrowserRouter>
      <AppLayout active={active}>
        <Routes>
          <Route path="/" element={<DashboardPage model={model} />} />
          <Route path="/live" element={<BroadcastPage model={model} controlRoom />} />
          <Route path="/create-live" element={<BroadcastPage model={model} />} />
          <Route path="/settings" element={<SettingsPage model={model} />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}
export default App;
