import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SpaceshipCanvas } from './SpaceshipCanvas';
import { useActiveDesign, useCurrentUserParticipation, useCurrentUser } from "./hooks";
import { ApiNotification, ApiLeaderboardEntry, LOCAL_STORAGE_KEYS, COUNTRY_FLAGS_MAPPING } from './types';
import { InfoBanner } from './InfoBanner';

interface LeaderboardEntry {
  position: number;
  username: string;
  score: number;
  countryFlag: string;
}

const formatTimeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + "y ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + "mo ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + "d ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + "h ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + "m ago";
  return Math.floor(seconds) + "s ago";
};

const CountdownTimer: React.FC<{ targetDate: Date }> = ({ targetDate }) => {
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    if (!targetDate || isNaN(targetDate.getTime())) {
      setTimeLeft("");
      return;
    }

    const update = () => {
      const now = new Date();
      const diff = targetDate.getTime() - now.getTime();

      if (84600 * 1000 < diff || diff < 300 * 1000) {
        // Showing this message 5 minutes before the deadline and 30 minutes after the deadline
        setTimeLeft("Next battle starting shortly...");
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      const parts = [];
      if (days > 0) parts.push(`${days}d`);
      if (hours > 0 || days > 0) parts.push(`${hours}h`);
      if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes}m`);
      parts.push(`${seconds}s`);

      setTimeLeft(`Next battle in: ${parts.join(' ')}`);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  return <span>{timeLeft}</span>;
};

const DEFAULT_COUNTRY_FLAG = '🇺🇳';

export const Dashboard: React.FC = () => {
  const [leaderboardMode, setLeaderboardMode] = useState<'top' | 'user'>('top');
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [leagueName, setLeagueName] = useState<string>(null);
  const [leagueIsFinished, setLeagueIsFinished] = useState<boolean>(null);
  const [leagueNextMatchDate, setLeagueNextMatchDate] = useState<Date>(null);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);

  const navigate = useNavigate();
  const { activeDesign } = useActiveDesign();
  const { participation } = useCurrentUserParticipation();
  const { currentUser } = useCurrentUser();

  const fetchNotifications = async () => {
    try {
      const response = await fetch('/api/v1/notifications');
      const data = await response.json();
      setNotifications(data);
    }
    catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  }

  const fetchLeaderboard = async () => {
    try {
      const url = `/api/v1/leagues/my_leaderboard${leaderboardMode === "user" ? '?show_user_position=true' : ''}`
      const response = await fetch(url);
      if (response.status === 400 || response.status === 404) return;

      const data = await response.json();

      setLeagueName(data.league_name);
      setLeagueIsFinished(data.is_finished);
      if (data.next_match_date) {
        setLeagueNextMatchDate(new Date(data.next_match_date));
      }

      const mapped = data.entries.map((entry: ApiLeaderboardEntry) => ({
        position: entry.position,
        username: entry.username,
        score: entry.score,
        countryFlag: entry.country_code in COUNTRY_FLAGS_MAPPING ? COUNTRY_FLAGS_MAPPING[entry.country_code] : DEFAULT_COUNTRY_FLAG,
      }));
      setLeaderboardEntries(mapped);
    }
    catch (err) {
      console.error("Failed to fetch leaderboard:", err);
    }
  }

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [leaderboardMode]);

  const hasActiveDesign = activeDesign !== null;
  const leaderBoardIsEmpty = leaderboardEntries.length === 0;

  return (
    <div className="p-8 bg-gray-900 text-white font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        <InfoBanner
          storageKey={LOCAL_STORAGE_KEYS.dashboardInfoBannerDismissed}
          title="Welcome! Here's how it works:"
          items={[
            "Design your bot and enter tournament.",
            "The countdown timer tracks time to next battle.",
            "Get notified when you win or lose.",
            "Track your position on the leaderboard.",
          ]}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        
        {/* Current User's Design Section */}
        <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-blue-400">Current Design</h2>
            </div>
            
            {hasActiveDesign ? (
              <div className="flex flex-col items-center">
                <div 
                  className="cursor-pointer hover:scale-105 transition-transform bg-gray-700/50 p-4 rounded-lg w-full flex flex-col items-center mb-4"
                  onClick={() => navigate(`/designer?selectedSlot=${activeDesign.slot}`)}
                >
                  <SpaceshipCanvas color={activeDesign.color} width={150} height={80} />
                  <div className="mt-2 text-lg font-bold text-white tracking-wide">
                    {activeDesign.name}
                  </div>
                </div>
                {participation && <div className="w-full space-y-3">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-1">Battle Stats</h3>
                  <div 
                    className="flex justify-between items-center bg-gray-700/80 p-3 rounded-lg cursor-pointer hover:bg-gray-600 transition border border-gray-600 hover:border-blue-400 group"
                    onClick={() => navigate('/battle-list')}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">⚔️</span>
                      <span>Total</span>
                    </div>
                    <span className="font-mono text-xl text-yellow-400 group-hover:scale-110 transition-transform">{participation.battles_total}</span>
                  </div>
                  <div 
                    className="flex justify-between items-center bg-gray-700/80 p-3 rounded-lg cursor-pointer hover:bg-gray-600 transition border border-gray-600 hover:border-green-400 group"
                    onClick={() => navigate('/battle-list')}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🏆</span>
                      <span>Wins</span>
                    </div>
                    <span className="font-mono text-xl text-green-400 group-hover:scale-110 transition-transform">{participation.battles_won}</span>
                  </div>
                </div>}
              </div>
            ) : (
              <div 
                className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-gray-700/30 transition"
                onClick={() => navigate('/designer')}
              >
                <p className="text-gray-400 text-center px-4">No design in tournament.<br />Click here to enter the Designer and create one.</p>
              </div>
            )}
          </div>
          <div className="mt-6">
            <button 
              onClick={() => navigate('/designer')}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded transition"
            >
              Go to Designer
            </button>
          </div>
        </div>

        {/* Tournament Leaderboard Section */}
        <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700 lg:col-span-1">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-xl font-bold text-yellow-400">Leaderboard{leagueName ? `: ${leagueName}` : ''}</h2>
              {leagueIsFinished !== null && (
                <div className="text-sm text-gray-400 mt-1">
                  {leagueIsFinished ? (
                    "League is finished, no more battles!"
                  ) : (
                    leagueNextMatchDate && <CountdownTimer targetDate={leagueNextMatchDate} />
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setLeaderboardMode('top')}
                className={`text-xs px-2 py-1 rounded transition ${leaderboardMode === 'top' ? 'bg-yellow-600' : 'bg-gray-700 hover:bg-gray-600'}`}
              >
                Top
              </button>
              <button
                onClick={() => setLeaderboardMode('user')}
                className={`text-xs px-2 py-1 rounded transition ${leaderboardMode === 'user' ? 'bg-yellow-600' : 'bg-gray-700 hover:bg-gray-600'}`}
              >
                Me
              </button>
            </div>
          </div>
          <div className="space-y-1">
            {leaderboardEntries.map((entry) => (
              <div 
                key={entry.username} 
                className={`flex items-center p-2 rounded ${entry.username === currentUser?.full_name ? 'bg-blue-900/40 border border-blue-500/50' : 'hover:bg-gray-700/50'}`}
              >
                <span className="w-8 font-mono text-gray-400">{entry.position}.</span>
                <span className="mr-2">{entry.countryFlag}</span>
                <span className={`flex-grow truncate ${entry.username === currentUser?.full_name ? 'text-blue-300 font-bold' : ''}`}>
                  {entry.username}
                </span>
                <span className="font-mono text-yellow-500">{entry.score}</span>
              </div>
            ))}
            {leaderBoardIsEmpty && <div className="text-gray-400">Enter tournament to see leaderboard</div>}
          </div>
        </div>

        {/* Notifications Section */}
        <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700">
          <h2 className="text-xl font-bold text-green-400 mb-4">Notifications</h2>
          <div className="space-y-3">
            {notifications.length === 0 && <p>No notifications just yet</p>}
            {notifications.map((notif) => (
              <div key={notif.id} className="border-l-4 border-green-500 bg-gray-700/30 p-3 rounded-r">
                <p className="text-sm">{notif.message}</p>
                <span className="text-xs text-gray-500 mt-1 block">{formatTimeAgo(notif.date)}</span>
              </div>
            ))}
          </div>
          {/* TODO: Implement functionality */}
          {/*<button className="w-full mt-4 text-sm text-gray-400 hover:text-white transition">*/}
          {/*  View all notifications*/}
          {/*</button>*/}
        </div>

        </div>

      </div>
    </div>
  );
};
