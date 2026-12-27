import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine.ts';
import { ArenaRestModal } from './components/ArenaRestModal.tsx';
import { BattleModal } from './components/BattleModal.tsx';
import { BossTab } from './components/BossTab.tsx';
import { BottomNav, type TabId } from './components/BottomNav.tsx';
import { CompendiumTab } from './components/CompendiumTab.tsx';
import { CompanionsTab } from './components/CompanionsTab.tsx';
import { ExploreTab } from './components/ExploreTab.tsx';
import { GearTab } from './components/GearTab.tsx';
import { OfflineResultModal } from './components/OfflineResultModal.tsx';
import { StoryModal } from './components/StoryModal.tsx';
import { TopBar } from './components/TopBar.tsx';
import {
  abandonArena,
  bulkSellInventory,
  canCraftRelic,
  challengeAreaBoss,
  cloneState,
  craftLegendRelic,
  enhanceItem,
  equipCopyAbility,
  equipItem,
  equipRelicSlot,
  executeSmartDismantle,
  fightCurrentArenaBoss,
  markStorySeen,
  proceedArenaNextBoss,
  rerollItem,
  restEatTomato,
  sellItem,
  setCurrentArea,
  startArena,
  toggleCompanion,
  toggleItemLock,
  upgradeCopyAbility,
} from './engine/actions.ts';
import { AREA_MAP, BOSS_MAP } from './engine/data/areas.ts';
import {
  STORY_MAP,
  getAreaArrivalStoryId,
  getPostBossStoryId,
  getPreBossStoryId,
} from './engine/data/stories.ts';
import { resolveOfflineProgress, runSingleExploreEncounter, type RealtimeExploreOutcome } from './engine/offline.ts';
import { buyPrestigeUpgrade, canPrestige, performPrestige } from './engine/prestige.ts';
import {
  createInitialState,
  importSaveString,
  loadFromLocalStorage,
  saveToLocalStorage,
} from './engine/save.ts';
import { computePlayerStats } from './engine/stats.ts';
import { HOUR_MS } from './engine/time.ts';
import type {
  AreaId,
  ArenaMode,
  BattleResult,
  BossId,
  CompanionId,
  CopyAbilityId,
  GameSettings,
  GameState,
  OfflineReport,
  PrestigeUpgradeId,
  Rarity,
  SmartDismantleFilter,
  StoryId,
} from './engine/types.ts';

type ActiveBattle = {
  result: BattleResult;
  contextLabel: string;
  arenaStep?: boolean;
};

export function App({ offlineReady }: { offlineReady: boolean }) {
  const [state, setState] = useState<GameState>(() => {
    const loaded = loadFromLocalStorage();
    return loaded.state ?? createInitialState();
  });
  const [activeTab, setActiveTab] = useState<TabId>('explore');
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(null);
  const [activeBattle, setActiveBattle] = useState<ActiveBattle | null>(null);
  const [lastEncounter, setLastEncounter] = useState<RealtimeExploreOutcome | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [activeStory, setActiveStory] = useState<StoryId | null>(null);
  const storyQueueRef = useRef<StoryId[]>([]);
  const storyAfterRef = useRef<(() => void) | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Sync audio engine settings & unlock on first tap (iOS Safari requirement)
  useEffect(() => {
    soundEngine.syncSettings(state.settings);
  }, [state.settings]);

  useEffect(() => {
    const onFirstGesture = () => {
      soundEngine.unlock();
      if (stateRef.current.settings.soundEnabled && stateRef.current.settings.bgmEnabled) {
        soundEngine.startBgm('explore');
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { once: true });
    return () => window.removeEventListener('pointerdown', onFirstGesture);
  }, []);

  const commitState = useCallback((updater: (draft: GameState) => void) => {
    const next = cloneState(stateRef.current);
    updater(next);
    next.lastSavedAt = Date.now();
    saveToLocalStorage(next);
    stateRef.current = next;
    setState(next);
  }, []);

  const openStoryQueue = useCallback((ids: StoryId[], after?: () => void) => {
    if (ids.length === 0) {
      after?.();
      return;
    }
    const [first, ...rest] = ids;
    storyQueueRef.current = rest;
    storyAfterRef.current = after ?? null;
    setActiveStory(first);
  }, []);

  const handleFinishStory = useCallback(() => {
    const finishedId = activeStory;
    if (finishedId) {
      commitState((d) => {
        markStorySeen(d, finishedId);
      });
    }
    if (storyQueueRef.current.length > 0) {
      const [nextId, ...rest] = storyQueueRef.current;
      storyQueueRef.current = rest;
      setActiveStory(nextId);
      return;
    }
    setActiveStory(null);
    const after = storyAfterRef.current;
    storyAfterRef.current = null;
    after?.();
  }, [activeStory, commitState]);

  // Show Area 1 arrival story on fresh boot when unseen and no offline modal is open
  useEffect(() => {
    if (offlineReport || activeBattle || activeStory) return;
    if (stateRef.current.currentArea === 1 && !stateRef.current.seenStories.includes('area1_arrive')) {
      openStoryQueue(['area1_arrive']);
    }
  }, [activeBattle, activeStory, offlineReport, openStoryQueue]);

  // Process initial offline progress on boot (>= 60 seconds away)
  useEffect(() => {
    const now = Date.now();
    const diff = now - stateRef.current.lastSavedAt;
    if (diff >= 60_000 || diff < -1_000) {
      const next = cloneState(stateRef.current);
      const report = resolveOfflineProgress(next, now);
      saveToLocalStorage(next);
      setState(next);
      if (report.effectiveElapsedMs >= 60_000 || report.wasClockReversed) {
        setOfflineReport(report);
      }
    }
  }, []);

  // Auto-save every 30s + visibilitychange/pagehide guard + return offline check
  useEffect(() => {
    const saveNow = () => {
      saveToLocalStorage(stateRef.current);
    };
    const interval = window.setInterval(saveNow, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveNow();
      } else if (document.visibilityState === 'visible') {
        const now = Date.now();
        const diff = now - stateRef.current.lastSavedAt;
        if (diff >= 60_000) {
          const next = cloneState(stateRef.current);
          const report = resolveOfflineProgress(next, now);
          saveToLocalStorage(next);
          setState(next);
          if (report.effectiveElapsedMs >= 60_000) {
            setOfflineReport(report);
          }
        }
      }
    };
    window.addEventListener('pagehide', saveNow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('pagehide', saveNow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Realtime auto-battle ticker when not inside a blocking boss battle modal
  useEffect(() => {
    if (activeBattle || offlineReport || state.arena?.inRest || activeStory) return;
    const speedFactor = Math.max(1, computePlayerStats(stateRef.current).offlineSpeedMult);
    const intervalMs = Math.max(1800, Math.round(2800 / speedFactor));
    const timer = window.setInterval(() => {
      const next = cloneState(stateRef.current);
      const outcome = runSingleExploreEncounter(next, Date.now());
      if (outcome.isRareEnemy && outcome.won) {
        showToast(
          `レア撃破！${outcome.enemyName}（高レア装備＆オーブ+${outcome.rerollOrbsGained}）`,
        );
      }
      if (outcome.droppedItem && (outcome.droppedItem.rarity === 'legendary' || outcome.droppedItem.rarity === 'mythic')) {
        soundEngine.playSe('drop_legendary');
      } else if (outcome.droppedItem && (outcome.droppedItem.rarity === 'rare' || outcome.droppedItem.rarity === 'epic')) {
        soundEngine.playSe('drop_rare');
      }
      if (outcome.halberdUnlocked) {
        showToast('究極報酬「戦艦ハルバード」解放！');
      }
      stateRef.current = next;
      setState(next);
      setLastEncounter(outcome);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [activeBattle, activeStory, offlineReport, showToast, state.arena?.inRest, state.currentArea, state.equipped.relics]);

  const stats = useMemo(() => computePlayerStats(state), [state]);

  // Handlers
  const handleSelectArea = (area: AreaId) => {
    let changedOk = false;
    commitState((draft) => {
      const res = setCurrentArea(draft, area);
      changedOk = res.ok;
      showToast(res.message);
    });
    if (changedOk) {
      const arrId = getAreaArrivalStoryId(area);
      if (arrId && !stateRef.current.seenStories.includes(arrId)) {
        openStoryQueue([arrId]);
      }
    }
  };

  const handleGoCurrentBoss = () => {
    const bossId: BossId =
      state.currentArea === 'infinite'
        ? 'infinite_guardian'
        : AREA_MAP[state.currentArea].bossId;
    handleChallengeBoss(bossId);
  };

  const launchBossBattle = (bossId: BossId) => {
    const next = cloneState(stateRef.current);
    const res = challengeAreaBoss(next, bossId, Date.now());
    saveToLocalStorage(next);
    stateRef.current = next;
    setState(next);
    setActiveBattle({
      result: res,
      contextLabel: bossId === 'infinite_guardian' ? `無限ダンジョン B${next.infiniteFloor}F` : `エリアボス: ${BOSS_MAP[bossId].name}`,
    });
  };

  const handleChallengeBoss = (bossId: BossId) => {
    const preId = getPreBossStoryId(bossId);
    const shouldSkip =
      preId !== null &&
      stateRef.current.settings.autoSkipSeenStories &&
      stateRef.current.seenStories.includes(preId);
    if (preId && !shouldSkip) {
      openStoryQueue([preId], () => launchBossBattle(bossId));
      return;
    }
    launchBossBattle(bossId);
  };

  const handleCloseBattle = () => {
    const finished = activeBattle;
    setActiveBattle(null);
    if (!finished || !finished.result.won) return;

    const queue: StoryId[] = [];
    const postId = finished.result.bossId ? getPostBossStoryId(finished.result.bossId) : null;
    if (postId) {
      const skipPost =
        stateRef.current.settings.autoSkipSeenStories &&
        stateRef.current.seenStories.includes(postId);
      if (!skipPost) queue.push(postId);
    }
    if (
      finished.result.bossId === 'magolor' &&
      !stateRef.current.seenStories.includes('arena_unlock')
    ) {
      queue.push('arena_unlock');
    }
    if (
      finished.arenaStep &&
      stateRef.current.arenaClearCount >= 1 &&
      !stateRef.current.seenStories.includes('true_arena_unlock')
    ) {
      queue.push('true_arena_unlock');
    }
    if (queue.length > 0) {
      openStoryQueue(queue);
    }
  };

  const handleStartArena = (mode: ArenaMode) => {
    const next = cloneState(stateRef.current);
    const start = startArena(next, mode, Date.now());
    if (!start.ok) {
      showToast(start.message);
      return;
    }
    const step = fightCurrentArenaBoss(next, Date.now());
    saveToLocalStorage(next);
    stateRef.current = next;
    setState(next);
    if (step) {
      setActiveBattle({
        result: step.result,
        contextLabel: mode === 'true_arena' ? `真・格闘王への道 第1戦` : `格闘王への道 第1戦`,
        arenaStep: true,
      });
    }
  };

  const handleArenaNextBoss = () => {
    const next = cloneState(stateRef.current);
    const round = (next.arena?.currentIndex ?? 0) + 1;
    const mode = next.arena?.mode ?? 'arena';
    proceedArenaNextBoss(next);
    const step = fightCurrentArenaBoss(next, Date.now());
    saveToLocalStorage(next);
    stateRef.current = next;
    setState(next);
    if (step) {
      setActiveBattle({
        result: step.result,
        contextLabel: `${mode === 'true_arena' ? '真・格闘王への道' : '格闘王への道'} 第${round}戦`,
        arenaStep: true,
      });
    }
  };

  const handleQuickOfflineTest = () => {
    const next = cloneState(stateRef.current);
    const report = resolveOfflineProgress(next, Date.now(), { forcedElapsedMs: HOUR_MS });
    saveToLocalStorage(next);
    setState(next);
    setOfflineReport(report);
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    commitState((draft) => {
      draft.settings = { ...draft.settings, ...patch };
    });
  };

  const handleImportSave = (text: string): { ok: boolean; message: string } => {
    const res = importSaveString(text);
    if (!res.ok || !res.state) {
      return { ok: false, message: res.error ?? '復元に失敗しました。' };
    }
    saveToLocalStorage(res.state);
    stateRef.current = res.state;
    setState(res.state);
    showToast('セーブデータを復元しました！');
    return { ok: true, message: `復元完了！（Lv.${res.state.level} / 転生${res.state.prestigeCount}回）` };
  };

  const handleResetGame = () => {
    const fresh = createInitialState(Date.now() >>> 0, Date.now());
    saveToLocalStorage(fresh);
    stateRef.current = fresh;
    setState(fresh);
    setLastEncounter(null);
    setActiveBattle(null);
    storyQueueRef.current = [];
    storyAfterRef.current = null;
    setActiveStory(null);
    showToast('データを初期化しました。');
  };

  const badges: Partial<Record<TabId, boolean>> = {
    companions: canCraftRelic(state, 'dragoon') || canCraftRelic(state, 'hydra'),
    boss: canPrestige(state) && state.prestigeCount === 0,
    gear: state.inventory.some((i) => {
      const curr = state.equipped[i.slot];
      return !curr || i.score > curr.score;
    }),
  };

  return (
    <div className="app-shell">
      <TopBar
        state={state}
        stats={stats}
        offlineReady={offlineReady}
        onToggleSound={() => {
          soundEngine.unlock();
          handleUpdateSettings({ soundEnabled: !state.settings.soundEnabled });
        }}
      />

      <main className="flex-1 safe-scroll">
        {activeTab === 'explore' ? (
          <ExploreTab
            state={state}
            stats={stats}
            lastEncounter={lastEncounter}
            onSelectArea={handleSelectArea}
            onGoBoss={handleGoCurrentBoss}
            onSimulateQuickOffline={handleQuickOfflineTest}
          />
        ) : null}

        {activeTab === 'gear' ? (
          <GearTab
            state={state}
            stats={stats}
            onEquipItem={(itemId) =>
              commitState((d) => {
                const r = equipItem(d, itemId);
                showToast(r.message);
              })
            }
            onEnhanceItem={(itemId, steps) =>
              commitState((d) => {
                const r = enhanceItem(d, itemId, steps);
                if (r.ok) soundEngine.playSe('enhance');
                showToast(r.message);
              })
            }
            onRerollItem={(itemId, lockedId) =>
              commitState((d) => {
                const r = rerollItem(d, itemId, lockedId);
                if (r.ok) soundEngine.playSe('enhance');
                showToast(r.message);
              })
            }
            onToggleLock={(itemId) =>
              commitState((d) => {
                const locked = toggleItemLock(d, itemId);
                showToast(locked ? '装備をロック保護しました。' : 'ロックを解除しました。');
              })
            }
            onSellItem={(itemId) =>
              commitState((d) => {
                const r = sellItem(d, itemId);
                showToast(r.message);
              })
            }
            onSmartDismantle={(filter: SmartDismantleFilter) =>
              commitState((d) => {
                const r = executeSmartDismantle(d, filter);
                if (r.count > 0) soundEngine.playSe('enhance');
                showToast(
                  r.count > 0
                    ? `鍋で${r.count}件煮込み！★+${r.stars} / かけら+${r.shards}`
                    : '対象装備がありません。',
                );
              })
            }
            onChangeAutoSell={(v: Rarity | 'none') => handleUpdateSettings({ autoSellBelow: v })}
            onEquipRelic={(slotIndex, relicId) =>
              commitState((d) => {
                const r = equipRelicSlot(d, slotIndex, relicId);
                showToast(r.message);
              })
            }
          />
        ) : null}

        {activeTab === 'companions' ? (
          <CompanionsTab
            state={state}
            onEquipAbility={(id: CopyAbilityId) =>
              commitState((d) => {
                const r = equipCopyAbility(d, id);
                showToast(r.message);
              })
            }
            onUpgradeAbility={(id: CopyAbilityId) =>
              commitState((d) => {
                const r = upgradeCopyAbility(d, id);
                if (r.ok) soundEngine.playSe('enhance');
                showToast(r.message);
              })
            }
            onToggleCompanion={(id: CompanionId) =>
              commitState((d) => {
                const r = toggleCompanion(d, id);
                showToast(r.message);
              })
            }
            onCraftRelic={(target) =>
              commitState((d) => {
                const r = craftLegendRelic(d, target);
                if (r.ok) soundEngine.playSe('drop_legendary');
                showToast(r.message);
              })
            }
          />
        ) : null}

        {activeTab === 'boss' ? (
          <BossTab
            state={state}
            stats={stats}
            onChallengeBoss={handleChallengeBoss}
            onStartArena={handleStartArena}
            onPrestige={() =>
              commitState((d) => {
                const r = performPrestige(d, Date.now());
                if (r.ok) soundEngine.playSe('prestige');
                showToast(r.message);
              })
            }
            onBuyPrestigeUpgrade={(id: PrestigeUpgradeId) =>
              commitState((d) => {
                const r = buyPrestigeUpgrade(d, id);
                if (r.ok) soundEngine.playSe('enhance');
                showToast(r.message);
              })
            }
          />
        ) : null}

        {activeTab === 'compendium' ? (
          <CompendiumTab
            state={state}
            offlineReady={offlineReady}
            onUpdateSettings={handleUpdateSettings}
            onImportSave={handleImportSave}
            onResetGame={handleResetGame}
            onReplayStory={(sid) => openStoryQueue([sid])}
          />
        ) : null}
      </main>

      <BottomNav active={activeTab} onChange={setActiveTab} badges={badges} />

      {/* Toast Notification */}
      {toast ? (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900/90 text-white text-xs font-black shadow-lg pointer-events-none max-w-[90vw] truncate">
          {toast}
        </div>
      ) : null}

      {/* Offline Result Modal */}
      {offlineReport ? (
        <OfflineResultModal
          report={offlineReport}
          autoSellBelow={state.settings.autoSellBelow}
          onChangeAutoSell={(v) => handleUpdateSettings({ autoSellBelow: v })}
          onBulkSellNow={() =>
            commitState((d) => {
              const r = bulkSellInventory(d);
              showToast(`${r.count}件を売却しました（★+${r.stars}）`);
            })
          }
          onClose={() => setOfflineReport(null)}
        />
      ) : null}

      {/* Battle Replay Modal */}
      {activeBattle ? (
        <BattleModal
          result={activeBattle.result}
          state={state}
          speed={state.settings.battleSpeed}
          contextLabel={activeBattle.contextLabel}
          onChangeSpeed={(s) => handleUpdateSettings({ battleSpeed: s })}
          onClose={handleCloseBattle}
        />
      ) : null}

      {/* Story Event Modal */}
      {activeStory ? (
        <StoryModal
          key={activeStory}
          episode={STORY_MAP[activeStory]}
          onFinish={handleFinishStory}
        />
      ) : null}

      {/* Arena Rest Room Modal */}
      {!activeBattle && state.arena?.inRest ? (
        <ArenaRestModal
          arena={state.arena}
          onEatTomato={(idx) =>
            commitState((d) => {
              const r = restEatTomato(d, idx);
              if (r.ok) soundEngine.playSe('heal');
              showToast(r.message);
            })
          }
          onNextBoss={handleArenaNextBoss}
          onAbandon={() =>
            commitState((d) => {
              abandonArena(d);
              showToast('連戦から撤退しました。');
            })
          }
        />
      ) : null}
    </div>
  );
}
export default App;
