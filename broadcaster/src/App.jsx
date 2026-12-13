import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useEffect, useState } from 'react';
import AppLayout from './components/AppLayout';
import DashboardPage from './pages/DashboardPage';
import BroadcastPage from './pages/BroadcastPage';
import LiveStreamsPage from './pages/LiveStreamsPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';
function App() {
  const [broadcasts, setBroadcasts] = useState([]),
    [video, setVideo] = useState(''),
    [streamKeys, setStreamKeys] = useState(['']),
    [loop, setLoop] = useState(true),
    [encodingProfile, setEncodingProfile] = useState('balanced'),
    [system, setSystem] = useState(null),
    [error, setError] = useState(''),
    [pending, setPending] = useState(false);
  const active = broadcasts.some(({ status }) => ['starting', 'live', 'stopping'].includes(status));
  useEffect(() => {
    if (!window.electronAPI) return undefined;
    const updateBroadcast = (next) => setBroadcasts((current) => {
      const existing = current.findIndex(({ id }) => id === next.id);
      if (existing === -1) return [next, ...current];
      return current.map((broadcast) => (broadcast.id === next.id ? next : broadcast));
    });
    const off = window.electronAPI.onBroadcastStatus(updateBroadcast);
    window.electronAPI
      .listBroadcasts()
      .then(setBroadcasts)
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
        const started = await electron().startBroadcast({ source: video, streamKeys, loop, encodingProfile });
        setBroadcasts((current) => [started, ...current.filter(({ id }) => id !== started.id)]);
        setStreamKeys(['']);
      } catch (e) {
        setError(e.message);
      } finally {
        setPending(false);
      }
    },
    stopBroadcast: async (id) => {
      try {
        setPending(true);
        const stopped = await electron().stopBroadcast(id);
        setBroadcasts((current) => current.map((broadcast) => (broadcast.id === stopped.id ? stopped : broadcast)));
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
    broadcasts,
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
          <Route path="/live" element={<LiveStreamsPage model={model} />} />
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
