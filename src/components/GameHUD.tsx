/**
 * World-Matched, Low-Occlusion HUD (<15% viewport occlusion)
 * Perimeter status clusters, collapsible bottom dock, virtual mobile controls,
 * and combo multiplier readouts with zero backdrop-filter.
 */

import React, { useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CalendarHeart,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudSnow,
  Compass,
  Gift,
  Heart,
  Landmark,
  Mail,
  Map as MapIcon,
  Moon,
  Music,
  Pause,
  Radio,
  Settings,
  Snowflake,
  Sun,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { COMBO_LEVELS, WEATHER_CONDITIONS } from '../game/constants';
import type { GameHUDStats } from '../game/engine';
import { VillageRadar } from './VillageRadar';

interface GameHUDProps {
  stats: GameHUDStats;
  onOpenWorkshop: () => void;
  onOpenScrapbook: () => void;
  onOpenPhotoMode: () => void;
  onOpenDispatchRadio: () => void;
  onOpenObservatory: () => void;
  onOpenWinterPass: () => void;
  onOpenDailyChallenge: () => void;
  onOpenLevelSelect: () => void;
  onOpenSettings: () => void;
  onPause: () => void;
  onCycleRadio: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  showRadar: boolean;
  onVirtualInput: (throttle: number, steer: number, boost: boolean) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  stats,
  onOpenWorkshop,
  onOpenScrapbook,
  onOpenPhotoMode,
  onOpenDispatchRadio,
  onOpenObservatory,
  onOpenWinterPass,
  onOpenDailyChallenge,
  onOpenLevelSelect,
  onOpenSettings,
  onPause,
  onCycleRadio,
  isMuted,
  onToggleMute,
  showRadar,
  onVirtualInput,
}) => {
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);

  // Active combo styling
  const comboInfo = COMBO_LEVELS[stats.comboLevel - 1] || COMBO_LEVELS[0];
  const weatherCond = WEATHER_CONDITIONS[stats.currentWeather] || WEATHER_CONDITIONS.calm_snow;

  const renderWeatherIcon = () => {
    switch (stats.currentWeather) {
      case 'golden_dawn':
        return <Sun className="w-3.5 h-3.5 text-amber-400" />;
      case 'blizzard':
        return <Wind className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />;
      case 'aurora_solstice':
        return <Compass className="w-3.5 h-3.5 text-emerald-400 animate-spin" />;
      case 'calm_snow':
      default:
        return <CloudSnow className="w-3.5 h-3.5 text-sky-400" />;
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none select-none flex flex-col justify-between p-4 overflow-hidden">
      {/* 1. TOP PERIMETER STATUS CLUSTER */}
      <div className="w-full flex items-start justify-between gap-4 pointer-events-auto">
        {/* Top-Left: Level Badge, Snow Clearance & Village Milestones */}
        <div className="flex flex-col gap-2">
          {/* Active Level & Map Selector Badge */}
          <button
            type="button"
            onClick={onOpenLevelSelect}
            className="flex items-center justify-between gap-3 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/40 text-xs font-semibold text-cyan-200 shadow-md transition-colors cursor-pointer"
            title="Switch Level & Topographic Map (M)"
          >
            <span className="flex items-center gap-1.5 truncate">
              <MapIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="font-mono text-cyan-300">L{stats.currentLevel.number}</span>
              <span className="text-white truncate max-w-[140px]">{stats.currentLevel.name}</span>
            </span>
            <span className="font-mono text-[10px] text-slate-400 shrink-0">[M]</span>
          </button>

          {/* Snow Cleared Progress Card */}
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-100 shadow-md">
            <div className="flex items-center justify-between gap-4 text-xs font-semibold mb-1.5">
              <span className="flex items-center gap-1.5 text-cyan-300">
                <Snowflake className="w-4 h-4 text-cyan-400" />
                <span>Snow Cleared</span>
              </span>
              <span className="tabular-nums font-mono text-cyan-200">{stats.snowClearedPercent}%</span>
            </div>
            {/* Clean Progress Bar (no backdrop filter) */}
            <div className="w-44 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-400 transition-all duration-300 rounded-full"
                style={{ width: `${Math.min(100, stats.snowClearedPercent)}%` }}
              />
            </div>
          </div>

          {/* Landmarks, Gifts & Live Weather Forecast Mini Status */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-rose-300 font-medium">
              <Landmark className="w-3.5 h-3.5 text-rose-400" />
              <span>Couples:</span>
              <span className="tabular-nums font-bold text-white">
                {stats.landmarksCleared}/{stats.totalLandmarks}
              </span>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-amber-300 font-medium">
              <Gift className="w-3.5 h-3.5 text-amber-400" />
              <span>Gifts:</span>
              <span className="tabular-nums font-bold text-white">
                {stats.giftsFound}/{stats.totalGifts}
              </span>
            </div>

            {/* Weather Forecast Badge */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold shadow-sm ${
                stats.weather.id === 'heavy_blizzard'
                  ? 'bg-rose-950/90 border-rose-600 text-rose-200 animate-pulse'
                  : 'bg-slate-900/90 border-slate-800 text-sky-200'
              }`}
              title={`${stats.weather.name}: ${stats.weather.tagline}`}
            >
              {stats.weather.id === 'heavy_blizzard' ? (
                <Wind className="w-3.5 h-3.5 text-rose-400" />
              ) : stats.weather.id === 'clear_aurora' ? (
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              ) : stats.weather.id === 'starlight_freeze' ? (
                <Moon className="w-3.5 h-3.5 text-purple-400" />
              ) : (
                <CloudSnow className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span>{stats.weather.name}</span>
              <span className="font-mono text-[10px] text-slate-400">
                ({stats.weatherCycleTimeLeft}s)
              </span>
            </div>
          </div>

          {/* Weather Status Pill & Observatory Shortcut */}
          <button
            onClick={onOpenObservatory}
            className="flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-slate-700 text-xs shadow-md transition-colors cursor-pointer"
            title={`Current Weather: ${weatherCond.name} (${weatherCond.temperatureC}°C). Click to open Observatory (O)`}
          >
            <div className="flex items-center gap-1.5 font-medium text-slate-200">
              {renderWeatherIcon()}
              <span className="truncate max-w-[130px] font-semibold" style={{ color: weatherCond.themeColor }}>
                {weatherCond.name}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
              <span>{weatherCond.temperatureC}°C</span>
              <span className="px-1.5 py-0.2 rounded bg-slate-800 text-indigo-300 font-bold">[O]</span>
            </div>
          </button>

          {/* Active Dispatch Card (if any) */}
          {stats.activeQuest && (
            <div
              onClick={onOpenDispatchRadio}
              className="px-3 py-2 rounded-xl bg-sky-950/90 border border-sky-500/70 text-sky-200 text-xs flex items-center justify-between gap-3 shadow-lg cursor-pointer hover:border-sky-400 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-sky-400 animate-spin" />
                <div>
                  <div className="font-bold text-white truncate max-w-[140px] sm:max-w-xs">
                    {stats.activeQuest.quest.title}
                  </div>
                  <div className="text-[10px] text-sky-300 font-mono">
                    Target: {stats.activeQuest.distanceToTarget}m
                  </div>
                </div>
              </div>
              <div className="px-2 py-0.5 rounded bg-sky-900/80 font-mono font-bold text-amber-300 text-xs">
                {Math.ceil(stats.activeQuest.remainingSec)}s
              </div>
            </div>
          )}

          {/* Daily Romantic Challenge Tracker Card */}
          <button
            type="button"
            onClick={onOpenDailyChallenge}
            className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-md cursor-pointer transition-colors text-left ${
              stats.dailyChallenge.completed
                ? 'bg-emerald-950/90 border-emerald-700/60 text-emerald-200 hover:border-emerald-500'
                : 'bg-slate-900/90 border-rose-500/40 text-rose-200 hover:border-rose-400'
            }`}
            title="Open Daily Romantic Challenge (C)"
          >
            <div className="flex items-center gap-2 min-w-0">
              {stats.dailyChallenge.completed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <CalendarHeart className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="font-bold text-white truncate max-w-[165px]">
                  {stats.dailyChallenge.challenge.title}
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                  <span>Daily 24h</span>
                  <span>·</span>
                  <span className="text-amber-300 font-mono">+{stats.dailyChallenge.challenge.rewardLetters}</span>
                  <span className="text-slate-500 font-mono">[C]</span>
                </div>
              </div>
            </div>
            <div className="px-2 py-0.5 rounded bg-slate-950/80 font-mono tabular-nums font-bold text-[11px] text-rose-300 shrink-0">
              {stats.dailyChallenge.completedCount}/{stats.dailyChallenge.totalCount}
            </div>
          </button>
        </div>

        {/* Top-Center: Romantic Combo Multiplier Badge */}
        <div className="flex flex-col items-center">
          <div
            className={`px-4 py-2 rounded-2xl bg-slate-900/95 border transition-all duration-200 shadow-lg ${
              stats.comboLevel > 1 ? 'border-rose-500/70 scale-105' : 'border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <Heart
                className={`w-4 h-4 ${
                  stats.comboLevel > 1 ? 'text-rose-500 fill-rose-500' : 'text-slate-500'
                }`}
              />
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: comboInfo.color }}
              >
                {comboInfo.title}
              </span>
              <span className="text-base font-black font-mono tabular-nums text-white">
                x{stats.comboMultiplier.toFixed(1)}
              </span>
            </div>

            {/* Combo grace timer bar */}
            {stats.comboLevel > 1 && (
              <div className="w-full h-1 mt-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-100"
                  style={{
                    width: `${stats.comboTimerProgress * 100}%`,
                    backgroundColor: comboInfo.color,
                  }}
                />
              </div>
            )}

            {/* High-combo audio clip whisper */}
            {stats.comboClipTitle && (
              <div
                className="flex items-center justify-center gap-1 mt-1 text-[10px] font-semibold tracking-wide"
                style={{ color: comboInfo.color }}
              >
                <Music className="w-3 h-3 shrink-0" />
                <span>♪ {stats.comboClipTitle}</span>
              </div>
            )}
          </div>
        </div>

        {/* Top-Right: Currency & Quick Actions */}
        <div className="flex items-center gap-2">
          {/* Love Letters */}
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-amber-300 font-semibold text-xs shadow-md">
            <Mail className="w-4 h-4 text-rose-400" />
            <span className="tabular-nums font-mono text-sm">{stats.loveLetters}</span>
            <span className="text-slate-400 font-normal">Letters</span>
          </div>

          {/* Workshop Shortcut */}
          <button
            onClick={onOpenWorkshop}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-950/80 hover:bg-rose-900/80 border border-rose-700/60 text-xs font-semibold text-rose-200 shadow-md transition-colors cursor-pointer"
            title="Open Workshop (G)"
          >
            <Wrench className="w-4 h-4 text-amber-300" />
            <span className="hidden sm:inline">Workshop</span>
            <span className="font-mono text-[10px] text-rose-400">[G]</span>
          </button>

          {/* Observatory Shortcut */}
          <button
            onClick={onOpenObservatory}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-950/80 hover:bg-indigo-900/80 border border-indigo-700/60 text-xs font-semibold text-indigo-200 shadow-md transition-colors cursor-pointer"
            title="Open Solstice Weather Observatory (O)"
          >
            <Compass className="w-4 h-4 text-indigo-400" />
            <span className="hidden sm:inline">Weather</span>
            <span className="font-mono text-[10px] text-indigo-400">[O]</span>
          {/* Winter Pass Shortcut */}
          <button
            onClick={onOpenWinterPass}
            className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-950/80 to-yellow-950/80 hover:from-amber-900/80 hover:to-yellow-900/80 border border-amber-600/60 text-xs font-semibold text-amber-200 shadow-md transition-colors cursor-pointer"
            title="Open Solstice Winter Pass (B)"
          >
            <Award className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Pass</span>
            <span className="font-mono text-[10px] text-amber-300">T{stats.winterPassLevel}</span>
            {stats.unclaimedPassRewardsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white font-mono text-[10px] font-bold flex items-center justify-center animate-bounce">
                {stats.unclaimedPassRewardsCount}
              </span>
            )}
          </button>

          {/* Dispatch & Radio Shortcut */}
          <button
            onClick={onOpenDispatchRadio}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-950/80 hover:bg-sky-900/80 border border-sky-700/60 text-xs font-semibold text-sky-200 shadow-md transition-colors cursor-pointer"
            title="Open Village Dispatch & Solstice Radio (Q)"
          >
            <Radio className="w-4 h-4 text-sky-400" />
            <span className="hidden sm:inline">Radio</span>
            <span className="font-mono text-[10px] text-sky-400">[Q]</span>
          </button>

          {/* Quick Radio Cycle Button */}
          <button
            onClick={onCycleRadio}
            className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 shadow-md transition-colors cursor-pointer"
            title={`Tuned to: ${stats.radioStationName}. Click to cycle station (R)`}
          >
            <Music className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden xl:inline text-[11px] truncate max-w-[100px]">{stats.radioStationName.split(' ')[0]}</span>
            <span className="font-mono text-[10px] text-slate-400">[R]</span>
          </button>

          {/* Postcard Photo Mode */}
          <button
            onClick={onOpenPhotoMode}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-pink-300 shadow-md transition-colors cursor-pointer"
            title="Postcard Camera Photo Mode (P)"
          >
            <Camera className="w-4 h-4 text-pink-400" />
            <span className="hidden sm:inline">Photo</span>
            <span className="font-mono text-[10px] text-pink-400">[P]</span>
          </button>

          {/* Solstice Scrapbook / Heart Log */}
          <button
            onClick={onOpenScrapbook}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-rose-300 shadow-md transition-colors cursor-pointer"
            title="Open Solstice Scrapbook & Heart Log (L)"
          >
            <BookOpen className="w-4 h-4 text-rose-400" />
            <span className="hidden md:inline">Log</span>
          </button>

          {/* Audio Preferences */}
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-300 shadow-md transition-colors cursor-pointer"
            title="Settings & Audio Preferences"
          >
            <Settings className="w-4 h-4 text-slate-300" />
          </button>

          {/* Mute Toggle */}
          <button
            onClick={onToggleMute}
            className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-300 shadow-md transition-colors cursor-pointer"
            title="Toggle Audio"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {/* Pause Button */}
          <button
            onClick={onPause}
            className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-slate-300 shadow-md transition-colors cursor-pointer"
            title="Pause (Esc)"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. DYNAMIC EVENT MESSAGE TOAST (Centered, transient) */}
      {stats.lastEventMessage && (
        <div className="self-center my-auto px-5 py-2.5 rounded-xl bg-slate-900/95 border border-rose-500/50 shadow-xl text-center text-xs md:text-sm text-slate-100 max-w-md animate-fade-in pointer-events-none">
          <p className="font-medium text-rose-200 leading-snug">{stats.lastEventMessage}</p>
        </div>
      )}

      {/* 3. MINIMAP / VILLAGE RADAR (Floating Bottom-Right) */}
      {showRadar && (
        <div className="absolute bottom-24 right-4 pointer-events-auto">
          <VillageRadar
            playerX={stats.playerX}
            playerZ={stats.playerZ}
            heading={stats.heading}
            landmarks={stats.landmarks.map((l) => ({
              id: l.id,
              name: l.name,
              x: l.x,
              z: l.z,
              cleared: l.cleared,
            }))}
            gifts={stats.gifts.map((g) => ({
              id: g.id,
              name: g.name,
              x: g.x,
              z: g.z,
              collected: g.collected,
              revealed: !!g.revealed,
            }))}
            snowClearedPercent={stats.snowClearedPercent}
            activeQuestTarget={
              stats.activeQuest
                ? {
                    x: stats.activeQuest.quest.targetX,
                    z: stats.activeQuest.quest.targetZ,
                    title: stats.activeQuest.quest.title,
                  }
                : null
            }
            dailyTargets={
              stats.dailyChallenge.completed
                ? []
                : stats.dailyChallenge.steps.map((s) => ({
                    id: s.id,
                    x: s.x,
                    z: s.z,
                    completed: s.completed,
                  }))
            }
            mapFeatures={stats.currentLevel.mapFeatures}
            levelName={stats.currentLevel.name}
          />
        </div>
      )}

      {/* 3. COLLAPSIBLE BOTTOM CONTROL DOCK (Unified, Zero Left/Right Occlusion) */}
      <div className="w-full flex flex-col items-center pointer-events-auto mt-auto">
        {/* Collapse / Expand Toggle Button */}
        <button
          onClick={() => setIsDockCollapsed(!isDockCollapsed)}
          className="mb-1.5 px-3 py-1 rounded-t-lg bg-slate-900/90 border-t border-x border-slate-800 text-[11px] font-medium text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
        >
          {isDockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show HUD</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide HUD</span>
            </>
          )}
        </button>

        {/* The Dock Container */}
        {!isDockCollapsed && (
          <div className="w-full max-w-3xl px-5 py-3 rounded-2xl bg-slate-900/95 border border-slate-800 text-slate-200 shadow-2xl flex flex-wrap items-center justify-between gap-4">
            {/* Speed & Boost gauges */}
            <div className="flex items-center gap-6">
              {/* Speedometer */}
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                  Plow Speed
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black font-mono tabular-nums text-white">
                    {stats.speedKmh}
                  </span>
                  <span className="text-[11px] text-slate-400">km/h</span>
                </div>
              </div>

              {/* Steam Boost Gauge */}
              <div className="flex flex-col min-w-32">
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-1">
                  <span className="flex items-center gap-1 text-rose-300">
                    <Zap className="w-3 h-3 text-rose-400" />
                    Steam Turbo
                  </span>
                  <span className="tabular-nums font-mono text-white">{stats.boostPercent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-rose-600 to-amber-500 rounded-full transition-all duration-150"
                    style={{ width: `${stats.boostPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Virtual On-Screen Controls (for Touch and Mouse players) */}
            <div className="flex items-center gap-2">
              <div className="grid grid-cols-3 gap-1">
                <div />
                <button
                  onPointerDown={() => onVirtualInput(1, 0, false)}
                  onPointerUp={() => onVirtualInput(0, 0, false)}
                  onPointerLeave={() => onVirtualInput(0, 0, false)}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-rose-700 border border-slate-700 text-xs font-bold flex items-center justify-center cursor-pointer select-none"
                >
                  W
                </button>
                <div />
                <button
                  onPointerDown={() => onVirtualInput(0, 1, false)}
                  onPointerUp={() => onVirtualInput(0, 0, false)}
                  onPointerLeave={() => onVirtualInput(0, 0, false)}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-rose-700 border border-slate-700 text-xs font-bold flex items-center justify-center cursor-pointer select-none"
                >
                  A
                </button>
                <button
                  onPointerDown={() => onVirtualInput(-0.8, 0, false)}
                  onPointerUp={() => onVirtualInput(0, 0, false)}
                  onPointerLeave={() => onVirtualInput(0, 0, false)}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-rose-700 border border-slate-700 text-xs font-bold flex items-center justify-center cursor-pointer select-none"
                >
                  S
                </button>
                <button
                  onPointerDown={() => onVirtualInput(0, -1, false)}
                  onPointerUp={() => onVirtualInput(0, 0, false)}
                  onPointerLeave={() => onVirtualInput(0, 0, false)}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-rose-700 border border-slate-700 text-xs font-bold flex items-center justify-center cursor-pointer select-none"
                >
                  D
                </button>
              </div>

              {/* Virtual Boost Button */}
              <button
                onPointerDown={() => onVirtualInput(1, 0, true)}
                onPointerUp={() => onVirtualInput(0, 0, false)}
                onPointerLeave={() => onVirtualInput(0, 0, false)}
                className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 active:scale-95 text-white text-xs font-bold shadow-md cursor-pointer select-none flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>BOOST</span>
              </button>
            </div>

            {/* Flat Keyboard Hint */}
            <div className="hidden lg:flex items-center text-[11px] text-slate-400 gap-2 border-l border-slate-800 pl-4">
              <span>WASD steer</span>
              <span>·</span>
              <span>Space Boost</span>
              <span>·</span>
              <span>O Weather</span>
              <span>·</span>
              <span>Q Dispatch</span>
              <span>·</span>
              <span>R Radio</span>
              <span>·</span>
              <span>B Pass</span>
              <span>·</span>
              <span>P Photo</span>
              <span>·</span>
              <span>C Daily</span>
              <span>·</span>
              <span>M Maps</span>
              <span>·</span>
              <span>G Atelier</span>
              <span>·</span>
              <span>L Album</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
