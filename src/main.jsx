import './migrate.js';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { notifyService } from './services/notifyService.js';
import { startLive } from './services/live.js';
import './index.css';

notifyService.register();
createRoot(document.getElementById('root')).render(<App />);
startLive();
