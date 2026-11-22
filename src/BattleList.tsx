import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { deepEqual } from 'fast-equals';
import { Loader } from './Loader';
import { Spinner } from './Spinner';
import { SpaceshipCanvas } from './SpaceshipCanvas';
import { UiBattle, ApiDesign, SESSION_STORAGE_KEYS, ApiParticipation } from './types';
import { PageHeader, PageHeaderButtonIcon } from './PageHeader';
import { useActiveDesign, useCurrentUserParticipation } from "./hooks";

interface ApiBattle {
  id: number;
  date: string;
  designs: ApiDesign[];
  winner_design_id?: number;
}

enum LoadingType {
  None,
  Primary,
  Background,
}

const fetchBattlesPage = async (participation: ApiParticipation, pageNum) => {
  const response = await fetch(`/api/v1/battles?participation_id=${participation.id}&page=${pageNum}`);
  const data: ApiBattle[] = await response.json();
  const mappedData = data.map((apiBattle: ApiBattle): UiBattle => {
    const userDesign = apiBattle.designs.find(d => d.id === participation.design_id);
    if (!userDesign) return null;
    const opponentDesign = apiBattle.designs.find(d => d.id !== participation.design_id);
    const battleIsTie = !apiBattle.winner_design_id;
    const result = {
      id: apiBattle.id,
      date: apiBattle.date.replace('T', ' ').split('.')[0],
      userDesignId: userDesign.id,
      opponentDesignId: opponentDesign.id,
      userBotName: userDesign.name || 'Unknown',
      opponentBotName: opponentDesign.name || 'Unknown',
      userColor: userDesign.color || 'gray',
      opponentColor: opponentDesign.color || 'gray',
      battleIsTie,
    };
    if (!battleIsTie) result.winner = apiBattle.winner_design_id === participation.design_id ? 'user' : 'opponent' as const;
    return result;
  });
  return mappedData.filter(b => b !== null);
};

export const BattleList: React.FC = () => {
  const [battles, setBattles] = useState<UiBattle[]>(null);
  const [loadingType, setLoadingType] = useState<LoadingType>(LoadingType.None);
  const [hasMore, setHasMore] = useState(true);
  const [cachedPageNum, setCachedPageNum] = useState<number>(null);
  const [pageNumToFetch, setPageNumToFetch] = useState<number>(null);
  const [hasBattlesCacheUponMount, setHasBattlesCacheUponMount] = useState<boolean>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { activeDesign } = useActiveDesign();
  const { participation } = useCurrentUserParticipation();
  const battlesCacheInvalidateUponMount = useRef(false);

  const queryParams = new URLSearchParams(location.search);
  const selectedBattleIdQueryParamValue = queryParams.get('selectedBattleId');
  const battleIdSelectedViaQuery = !!selectedBattleIdQueryParamValue ? parseInt(selectedBattleIdQueryParamValue, 10) : null;

  const handleReplayBattle = (e) => {
    const battleId = parseInt(e.currentTarget.dataset.battleId || '0', 10);
    const battle = battles?.find(b => b.id === battleId);
    if (battle) {
      sessionStorage.setItem(SESSION_STORAGE_KEYS.replayBattle, JSON.stringify(battle));
      navigate('/battle-sim?mode=replay');
    }
  };

  const handleBackToDashboard = () => navigate("/dashboard");

  const invalidateBattlesCache = useCallback(async () => {
    try {
      const mapped = await fetchBattlesPage(participation, 1);
      const isCacheStale = mapped.length === 0 || !deepEqual(battles.slice(0, mapped.length), mapped);
      if (isCacheStale) {
        setBattles(mapped);
        setHasMore(mapped.length > 0);
        setCachedPageNum(mapped.length > 0 ? 1 : 0);
        setPageNumToFetch(null);
      }
      // Waiting a bit to ensure loaders won't flicker
      await new Promise(resolve => setTimeout(resolve, 600));
      setLoadingType(LoadingType.None);
    } catch (err) {
      console.error('Failed to invalidate battles cache: ', err);
    }
  }, [participation, battles]);

  const fetchAndCacheBattlesPage = useCallback(async (pageNum) => {
    try {
      const mapped = await fetchBattlesPage(participation, pageNum);
      // Waiting a bit to ensure loaders won't flicker
      await new Promise(resolve => setTimeout(resolve, 600));
      setBattles(prev => [...(prev || []), ...mapped]);
      setHasMore(mapped.length > 0);
      setCachedPageNum(mapped.length > 0 ? pageNum : pageNum - 1);
      setPageNumToFetch(null);
      setLoadingType(LoadingType.None);
    } catch (err) {
      console.error('Failed to fetch & cache battles page: ', err);
    }
  }, [participation]);

  const selectedBattleElementRef = useCallback((node) => {
    if (node !== null) node.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (
        window.innerHeight + document.documentElement.scrollTop + 100 >=
        document.documentElement.offsetHeight
      ) {
        if (hasMore && loadingType === LoadingType.None) {
          setLoadingType(LoadingType.Background);
          setPageNumToFetch(cachedPageNum + 1);
        }
      }
    };

    window.addEventListener('scroll', handleScroll);

    return () => window.removeEventListener('scroll', handleScroll);
  }, [hasMore, loadingType]);

  useEffect(() => {
    if (battles === null || cachedPageNum === null || hasBattlesCacheUponMount === null) return;
    sessionStorage.setItem(SESSION_STORAGE_KEYS.battleListCache, JSON.stringify({ pageNum: cachedPageNum, battles: battles }));
    if (hasBattlesCacheUponMount && !battlesCacheInvalidateUponMount.current) {
      // This should happen only once per mount
      battlesCacheInvalidateUponMount.current = true;
      invalidateBattlesCache();
    }
  }, [battles, cachedPageNum, hasBattlesCacheUponMount]);

  useEffect(() => {
    if (pageNumToFetch === null) return;
    fetchAndCacheBattlesPage(pageNumToFetch);
  }, [pageNumToFetch]);

  useEffect(() => {
    if (participation === null) return;

    const initState = async () => {
      const battleListCache = sessionStorage.getItem(SESSION_STORAGE_KEYS.battleListCache);
      const isBattleListCached = !!battleListCache;
      if (isBattleListCached) {
        setLoadingType(LoadingType.Background);
        try {
          const parsedCache = JSON.parse(battleListCache);
          setCachedPageNum(parsedCache.pageNum);
          setBattles(parsedCache.battles);
        } catch (e) {
          console.error("Failed to parse cache", e);
        }
      } else {
        setLoadingType(LoadingType.Primary);
      }
      setHasBattlesCacheUponMount(isBattleListCached);
      if (!isBattleListCached) {
        setPageNumToFetch(1);
      }
    };

    initState();
  }, [participation]);

  return (
    <div className="p-8 bg-gray-900 text-white font-sans">
      <div className="max-w-4xl mx-auto">
        <PageHeader
          header="Battle Logs"
          buttonCaption="Dashboard"
          buttonIcon={PageHeaderButtonIcon.Back}
          onButtonClick={handleBackToDashboard}
          auxClassNames="mb-8 border-b border-gray-800 pb-4"
        >
          <div className="flex items-center gap-4">
            {activeDesign && <span>Historical battle results for ship design <span className={`text-[${activeDesign.color}] font-semibold`}>{activeDesign.name}</span></span>}
            {loadingType === LoadingType.Background && <Spinner size="sm" className="text-blue-500" />}
          </div>
        </PageHeader>

        <div className="space-y-6 pb-12">
          {loadingType === LoadingType.Primary ? (
            <Loader message="Accessing Battle Logs" />
          ) : (
            <>
              {battles?.map((battle) => {
                const isBattleTie = battle.battleIsTie;
                const isUserWinner = battle.winner === 'user';

                return (
                  <div
                    key={battle.id}
                    className={`flex flex-col md:flex-row items-center justify-between p-6 rounded-xl border transition bg-gray-800/60 backdrop-blur-sm shadow-md cursor-pointer ${
                      isUserWinner
                        ? 'border-green-500/30 hover:border-green-500/60 bg-gradient-to-r from-gray-800/60 to-green-950/10'
                        : 'border-red-500/30 hover:border-red-500/60 bg-gradient-to-r from-gray-800/60 to-red-950/10'
                    }`}
                    data-battle-id={battle.id}
                    onClick={handleReplayBattle}
                    ref={battle.id === battleIdSelectedViaQuery ? selectedBattleElementRef : null}
                  >
                    {/* Left side: Date, rewards */}
                    <div className="flex flex-col items-center md:items-start mb-6 md:mb-0 w-full md:w-1/4">
                      <span className="text-xs font-mono text-gray-500 bg-gray-900 px-2 py-1 rounded">
                        {battle.date}
                      </span>
                      {isUserWinner ? (
                        <div className="mt-2 flex gap-2">
                          <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2.5 py-0.5 rounded border border-yellow-500/30 font-semibold">
                            +2 points
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs bg-gray-700 text-gray-400 px-2.5 py-0.5 rounded mt-2 font-semibold">
                          {isBattleTie ? "TIE" : "DEFEAT"}
                        </span>
                      )}
                    </div>

                    {/* Middle: Graphical VS matchup */}
                    <div className="flex items-center justify-center gap-6 w-full md:w-2/4">
                      {/* Current User Bot */}
                      <div className="flex flex-col items-center flex-1 text-center">
                        <span className="text-sm font-bold text-gray-300 truncate max-w-[120px] mb-2">
                          {battle.userBotName}
                        </span>
                        <div
                          className={`p-3 rounded-lg flex items-center justify-center transition-all ${
                            !isBattleTie && isUserWinner
                              ? 'bg-green-500/10 shadow-[0_0_15px_rgba(34,197,94,0.2)] border border-green-500/20 scale-105'
                              : 'bg-gray-900/40 opacity-40 grayscale border border-transparent'
                          }`}
                        >
                          <SpaceshipCanvas color={battle.userColor} width={90} height={45} direction={1} />
                        </div>
                        {!isBattleTie && isUserWinner && (
                          <span className="text-xs text-green-400 font-extrabold mt-1 animate-pulse flex items-center gap-1">
                            🏆 WINNER
                          </span>
                        )}
                      </div>

                      {/* VS Emblem */}
                      <div className="flex flex-col items-center shrink-0">
                        <span className="font-mono text-base font-black text-gray-600 bg-gray-950 p-2 rounded-full border border-gray-800">
                          VS
                        </span>
                      </div>

                      {/* Opponent Bot */}
                      <div className="flex flex-col items-center flex-1 text-center">
                        <span className="text-sm font-bold text-gray-300 truncate max-w-[120px] mb-2">
                          {battle.opponentBotName}
                        </span>
                        <div
                          className={`p-3 rounded-lg flex items-center justify-center transition-all ${
                            !isBattleTie && !isUserWinner
                              ? 'bg-red-500/10 shadow-[0_0_15px_rgba(239,68,68,0.2)] border border-red-500/20 scale-105'
                              : 'bg-gray-900/40 opacity-40 grayscale border border-transparent'
                          }`}
                        >
                          <SpaceshipCanvas color={battle.opponentColor} width={90} height={45} direction={-1} />
                        </div>
                        {!isBattleTie && !isUserWinner && (
                          <span className="text-xs text-red-400 font-extrabold mt-1 animate-pulse flex items-center gap-1">
                            🏆 WINNER
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right side: Summary badge / Detailed status */}
                    <div className="flex items-center justify-center md:justify-end w-full md:w-1/4 mt-4 md:mt-0">
                      {isUserWinner ? (
                        <div className="flex items-center gap-2 bg-green-500/10 text-green-400 border border-green-500/20 py-2 px-4 rounded-xl text-sm font-black tracking-wide">
                          <span className="text-base animate-bounce">⚡</span> VICTORY
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 bg-red-500/10 text-red-400 border border-red-500/20 py-2 px-4 rounded-xl text-sm font-black tracking-wide">
                          {isBattleTie ? "⚖️ TIE" : "💀 DEFEATED"}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {!!battles && battles.length === 0 && (
                <div className="flex justify-center">
                  <span className="text-gray-400 text-lg">No battles of this design yet</span>
                </div>
              )}
              {loadingType === LoadingType.Background && (
                <div className="flex justify-center">
                  <Spinner size="md" className="text-blue-500" />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
