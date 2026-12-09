import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiUser } from './types';
import { Loader } from "./Loader";
import { Spinner } from "./Spinner";

declare global {
  interface Window {
    Telegram: any;
    onTelegramAuth: (user: any) => void;
  }
}

interface LoginProps {
  currentUserInitialized: boolean;
  updateCurrentUser: (user: ApiUser) => void;
  resetCurrentUser: () => void;
}

export const Login: React.FC<LoginProps> = ({
  currentUserInitialized,
  updateCurrentUser,
  resetCurrentUser,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isTgButtonSpinning, setIsTgButtonSpinning] = useState(false);
  const [tgBotId, setTgBotId] = useState(null);
  const [gitHubLoginLink, setGitHubLoginLink] = useState(null);

  const navigate = useNavigate();
  const tgSdkInitStarted = useRef(false);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/v1/config');
      const config = await res.json();
      setTgBotId(config.telegram_bot_id);
      setGitHubLoginLink(config.github_authorize_url);
    } catch (err) {
      console.error("Error fetching config:", err);
    }
  }

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch('/api/v1/auth/me');
      if (!res.ok && res.status === 401) {
        console.info("User isn't logged in, proceeding with login");
        resetCurrentUser();
        await fetchConfig();
        setIsLoading(false);
        return;
      }
      const currentUser: ApiUser = await res.json();
      updateCurrentUser(currentUser);
      navigate('/');
    } catch (err) {
      console.error("Error fetching current user:", err);
    }
  }

  const handleTgSignInClick = useCallback(() => {
    if (window.Telegram && window.Telegram.Login && !!tgBotId) {
      setIsTgButtonSpinning(true);
      window.Telegram.Login.auth(
          { client_id: tgBotId },
          window.onTelegramAuth,
      );
    } else {
      // Fallback or alert if SDK not loaded
      console.warn('Telegram SDK or config not yet loaded');
    }
  }, [tgBotId]);

  useEffect(() => {
    if (tgSdkInitStarted.current) return;
    tgSdkInitStarted.current = true;

    // Define the callback for Telegram auth
    window.onTelegramAuth = async (authData: any) => {
      const { id_token, user, error } = authData;
      if (error) {
        console.error('Telegram auth error:', error);
        setIsTgButtonSpinning(false);
        return;
      }

      console.info('Received Telegram user:', user);
      try {
        const response = await fetch('/api/v1/auth/login_via_telegram', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ id_token }),
        });

        if (response.ok) {
          const bcrUser: ApiUser = await response.json();
          updateCurrentUser(bcrUser);
          navigate('/');
        } else {
          setIsTgButtonSpinning(false);
          if (response.status === 422) {
            alert('New user registration is disabled at the moment');
          } else {
            console.error('Failed to authenticate with backend');
          }
        }
      } catch (error) {
        console.error('Auth error:', error);
        setIsTgButtonSpinning(false);
      }
    };

    // Load Telegram script
    const script = document.createElement('script');
    script.src = "https://oauth.telegram.org/js/telegram-login.js?5";
    script.async = true;
    document.getElementById('telegram-login-container').appendChild(script);

    // TODO: Figure out how to clean up without breaking the login flow
    // return () => {
    //   delete window.onTelegramAuth;
    // };
  }, []);

  useEffect(() => {
    if (!currentUserInitialized) return;
    setIsLoading(true);
    setTimeout(() => fetchCurrentUser(), 1000);
  }, [currentUserInitialized]);

  return (
      <div className="flex flex-col items-center justify-center bg-gray-900 text-white p-4 font-sans">
        <div id="telegram-login-container" className="empty:hidden"></div>
        {isLoading ? (
          <Loader message="Signing In" />
        ) : (
          <>
            <div className="max-w-md w-full bg-gray-800 p-10 rounded-2xl shadow-2xl border border-gray-700 flex flex-col items-center transition-all hover:border-blue-500/50">
              <div className="mb-8 p-4 shadow-inner">
                <img src="/bcr-logo_v1.png" alt="BCR Logo" className="w-64 h-64 object-contain" />
              </div>

              <h1 className="text-3xl font-extrabold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-600">
                Bot Clash
              </h1>
              <p className="text-blue-200/60 text-sm mb-8 uppercase tracking-widest font-semibold">
                Reassembled
              </p>

              <div className="w-full h-px bg-gradient-to-r from-transparent via-gray-600 to-transparent mb-8"></div>

              <p className="text-gray-400 mb-10 text-center leading-relaxed">
                Join the ultimate bot engineering arena. Assemble, simulate, and dominate.
              </p>

              <div className="flex flex-col items-center w-full gap-4">
                <button
                  className="w-full bg-[#54a9eb] hover:bg-[#4ea2e1] text-white font-bold py-3 px-8 rounded-xl flex items-center justify-center gap-3 transition-all active:scale-[0.98] shadow-[0_4px_14px_0_rgba(84,169,235,0.39)] hover:shadow-[0_6px_20px_rgba(84,169,235,0.23)] disabled:bg-gray-600 disabled:text-gray-400 disabled:cursor-not-allowed"
                  onClick={handleTgSignInClick}
                  disabled={isTgButtonSpinning}
                >
                  {isTgButtonSpinning ? (
                    <Spinner size="md" />
                  ) : (
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
                    </svg>
                  )}
                  Sign In with Telegram
                </button>
                <button
                  className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-8 rounded-xl flex items-center justify-center gap-3 transition-all active:scale-[0.98] shadow-[0_4px_14px_0_rgba(0,0,0,0.3)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.25)] disabled:bg-gray-600 disabled:text-gray-400 disabled:cursor-not-allowed"
                  onClick={() => gitHubLoginLink && window.open(gitHubLoginLink, '_self')}
                  disabled={!gitHubLoginLink}
                >
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 015.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .31.21.67.8.56A10.52 10.52 0 0023.5 12C23.5 5.65 18.35.5 12 .5z"/>
                  </svg>
                  Sign In with GitHub
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
};
