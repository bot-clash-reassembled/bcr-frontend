import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronUp, ChevronDown, ScrollText } from 'lucide-react';
import { LOCAL_STORAGE_KEYS } from '../types';
import { PageHeader, PageHeaderButtonIcon } from '../PageHeader';
import { NarrowScreenStub } from "../NarrowScreenStub";
import { useScreenWidthAboveThresholdCheck } from "../hooks";
import { Spaceship } from './drawing';
import { useBattleSimulator } from "./hooks";

export const Main: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const logEndRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<React.ReactNode[]>([]);
  const [allMessages, setAllMessages] = useState<React.ReactNode[]>([]);
  const [isFullLogOpen, setIsFullLogOpen] = useState(null);
  const [battleResult, setBattleResult] = useState<{left: boolean, right: boolean}>({left: false, right: false});
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const mode = queryParams.get('mode') || 'simulation';
  const isReplay = mode === 'replay';
  
  const ship1Ref = useRef<Spaceship>(new Spaceship(100, 50, '#ff4757', 1));
  const ship2Ref = useRef<Spaceship>(new Spaceship(800, 50, '#2ed573', -1));

  const slotToOpenInDesigner = useRef<number>(null);
  const replayBattleId = useRef<string>(null);

  const screenWidthAboveThreshold = useScreenWidthAboveThresholdCheck(700);

  useBattleSimulator(
      ship1Ref,
      ship2Ref,
      isReplay,
      replayBattleId,
      slotToOpenInDesigner,
      canvasRef,
      containerRef,
      setMessages,
      setAllMessages,
      setBattleResult,
      screenWidthAboveThreshold,
  );

  useEffect(() => {
    if (isFullLogOpen) {
      logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [allMessages.length, isFullLogOpen]);

  useEffect(() => {
    const storedIsFullLogOpen = localStorage.getItem(LOCAL_STORAGE_KEYS.battleSimulatorIsFullLogOpen);
    setIsFullLogOpen(storedIsFullLogOpen ? JSON.parse(storedIsFullLogOpen) : false);
  }, []);

  useEffect(() => {
    if (isFullLogOpen === null) return;
    localStorage.setItem(LOCAL_STORAGE_KEYS.battleSimulatorIsFullLogOpen, JSON.stringify(isFullLogOpen));
  }, [isFullLogOpen]);

  const handleCloseReplay = () => navigate(`/battle-list?selectedBattleId=${replayBattleId.current}`);

  const handleBackToDesigner = () => navigate(`/designer?selectedSlot=${slotToOpenInDesigner.current}`);

  return (
    <div className="flex flex-col flex-grow bg-[#0b0b1d] text-[#eee] font-sans overflow-hidden">
      <div className="p-2 bg-gray-900 border-b border-gray-800">
        <PageHeader
          header="Battle Simulator"
          buttonCaption={isReplay ? "Battle List" : "Designer"}
          buttonIcon={PageHeaderButtonIcon.Back}
          onButtonClick={isReplay ? handleCloseReplay : handleBackToDesigner}
        >
          <>
            {isReplay ? (
                <>Replay Mode: Watching historical battle </>
            ) : (
                <>Simulation Mode: Testing ship designs in real-time </>
            )}
            <br />
            <span className={`text-[${ship1Ref.current.color}] font-semibold`}>{ship1Ref.current.name}</span>
            <span> VS </span>
            <span className={`text-[${ship2Ref.current.color}] font-semibold`}>{ship2Ref.current.name}</span>
          </>
        </PageHeader>
      </div>

      {screenWidthAboveThreshold ? (
        <div ref={containerRef} className="relative flex-1 overflow-hidden">
          <canvas ref={canvasRef} className="block" />

          {!isFullLogOpen && (
            <div className="absolute top-[33.33%] left-1/2 -translate-x-1/2 w-[60%] h-[60%] flex flex-col items-center pointer-events-none font-mono text-white text-xl">
              {messages.map((msg, i) => (
                <div key={i} className="bg-black/50 px-5 py-2.5 my-1.5 rounded-md animate-[slideIn_0.3s_ease-out_forwards] w-fit whitespace-pre-wrap text-center">
                  {msg}
                </div>
              ))}
            </div>
          )}

          {battleResult.left && (
            <button
              onClick={() => window.open('/designer?exploreBattleResult=left', '_blank')}
              className="absolute p-2 px-4 bg-[#ff4757]/20 text-white border-2 border-[#ff4757] rounded font-mono text-sm cursor-pointer hover:bg-[#ff4757]/40 hover:shadow-[0_0_10px_rgba(255,71,87,0.5)] transition-all -translate-x-1/2"
              style={{ left: ship1Ref.current.x, top: ship1Ref.current.y + 40 }}
            >
              View damages
            </button>
          )}

          {battleResult.right && (
            <button
              onClick={() => window.open('/designer?exploreBattleResult=right', '_blank')}
              className="absolute p-2 px-4 bg-[#2ed573]/20 text-white border-2 border-[#2ed573] rounded font-mono text-sm cursor-pointer hover:bg-[#2ed573]/40 hover:shadow-[0_0_10px_rgba(46,213,115,0.5)] transition-all -translate-x-1/2"
              style={{ left: ship2Ref.current.x, top: ship2Ref.current.y + 40 }}
            >
              View damages
            </button>
          )}

          {!isFullLogOpen ? (
            <div className="absolute bottom-4 right-4 z-20">
              <button
                onClick={() => setIsFullLogOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-900/90 hover:bg-gray-800 text-gray-200 border border-gray-700 hover:border-gray-500 rounded-lg shadow-lg backdrop-blur cursor-pointer transition-all font-mono text-sm group"
                title="Expand full battle log"
              >
                <ScrollText size={16} className="text-blue-400 group-hover:text-blue-300" />
                <span>Full Battle Log</span>
                {allMessages.length > 0 && (
                  <span className="text-xs bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded-full border border-gray-700">
                    {allMessages.length}
                  </span>
                )}
                <ChevronUp size={16} className="text-gray-400 group-hover:text-white group-hover:-translate-y-0.5 transition-transform" />
              </button>
            </div>
          ) : (
            <div className="absolute bottom-0 left-0 right-0 w-full z-20 h-[380px] max-h-[calc(100%-2rem)] bg-gray-900/95 border-t border-gray-700 shadow-2xl backdrop-blur-md flex flex-col overflow-hidden animate-[fadeIn_0.2s_ease-out]">
              <div
                onClick={() => setIsFullLogOpen(false)}
                className="flex items-center justify-between px-6 py-2.5 bg-gray-800/80 border-b border-gray-700 cursor-pointer select-none hover:bg-gray-800 transition"
                title="Click to collapse"
              >
                <div className="flex items-center gap-2">
                  <ScrollText size={16} className="text-blue-400" />
                  <span className="font-semibold text-sm text-gray-200 font-sans">Full Battle Log</span>
                  {allMessages.length > 0 && (
                    <span className="text-xs bg-gray-950 text-gray-400 px-2 py-0.5 rounded-full border border-gray-800 font-mono">
                      {allMessages.length}
                    </span>
                  )}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFullLogOpen(false);
                  }}
                  className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white transition"
                  title="Collapse battle log"
                  aria-label="Collapse battle log"
                >
                  <ChevronDown size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
                {allMessages.length === 0 ? (
                  <div className="text-gray-500 text-xs text-center py-8 font-mono">
                    No battle events recorded yet.
                  </div>
                ) : (
                  allMessages.map((msg, i) => (
                    <div
                      key={i}
                      className="bg-black/40 border border-gray-800/80 px-4 py-2 rounded text-xs sm:text-sm font-mono text-gray-300 text-left whitespace-pre-wrap break-words leading-relaxed"
                    >
                      {msg}
                    </div>
                  ))
                )}
                <div ref={logEndRef} />
              </div>
            </div>
          )}

          <style dangerouslySetInnerHTML={{ __html: `
            @keyframes slideIn {
              from { opacity: 0; transform: translateY(-20px); }
              to { opacity: 1; transform: translateY(0); }
            }
            @keyframes fadeIn {
              from { opacity: 0; transform: translateY(10px); }
              to { opacity: 1; transform: translateY(0); }
            }
          `}} />
        </div>
      ) : (
        <NarrowScreenStub subheader="Please use a larger screen to access the battle simulator">
          <>No battle <br/> for you!</>
        </NarrowScreenStub>
      )}
    </div>
  );
};
