'use client';

import React, { useState } from 'react';
import {
  X,
  Palette,
  Shield,
  MapPin,
  Check,
  Sparkles,
  ChevronRight,
  Info,
} from 'lucide-react';
import {
  KIT_PRESETS,
  LOGO_PRESETS,
  HOME_GROUNDS,
  KitPreset,
  LogoPreset,
  HomeGround,
} from './CricketKitConfig';
import { getSocket } from '@/lib/socket';

interface TeamSettingsModalProps {
  tournamentId: number;
  roomCode: string;
  participantId?: number;
  teamName: string;
  currentKitId?: string;
  currentLogo?: string;
  currentGroundId?: string;
  isOpen: boolean;
  onClose: () => void;
  onSave?: (customization: { kitId: string; logo: string; ground: string }) => void;
}

export function TeamSettingsModal({
  tournamentId,
  roomCode,
  participantId,
  teamName,
  currentKitId = 'mumbai_blue',
  currentLogo = '🦁',
  currentGroundId = 'wankhede',
  isOpen,
  onClose,
  onSave,
}: TeamSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'kit' | 'logo' | 'ground'>('kit');
  const [selectedKitId, setSelectedKitId] = useState(currentKitId);
  const [selectedLogo, setSelectedLogo] = useState(currentLogo);
  const [selectedGroundId, setSelectedGroundId] = useState(currentGroundId);
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const activeKit = KIT_PRESETS.find((k) => k.id === selectedKitId) || KIT_PRESETS[0];
  const activeLogo = LOGO_PRESETS.find((l) => l.emoji === selectedLogo) || LOGO_PRESETS[0];
  const activeGround = HOME_GROUNDS.find((g) => g.id === selectedGroundId) || HOME_GROUNDS[0];

  function handleSave() {
    const data = {
      kitId: selectedKitId,
      logo: selectedLogo,
      ground: selectedGroundId,
    };

    if (tournamentId && participantId) {
      const storageKey = `cricket_team_${tournamentId}_${participantId}`;
      try {
        localStorage.setItem(storageKey, JSON.stringify(data));
      } catch {}
    }

    // Broadcast live over socket
    try {
      const socket = getSocket();
      socket.emit('cricket:customize_team', {
        roomCode,
        participantId,
        ...data,
      });
    } catch {}

    if (onSave) onSave(data);

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 600);
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* ── HEADER & LIVE PREVIEW ── */}
        <div
          className={`p-5 sm:p-6 bg-gradient-to-r ${activeKit.bg} border-b border-slate-800 relative transition-all duration-300`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-slate-900/60 text-amber-400">
                <Palette className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-lg font-black text-white tracking-tight leading-none">
                  Team Identity & Stadium
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Customize your official franchise kit, crest & home fortress
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-950/40 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* LIVE JERSEY & BANNER PREVIEW CARD */}
          <div className="bg-slate-950/80 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
            {/* Crest + Name */}
            <div className="flex items-center gap-3">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-lg border-2 border-white/20 transition-all duration-300"
                style={{ background: activeKit.jerseyCss }}
              >
                <span>{selectedLogo}</span>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                  {activeKit.name}
                </span>
                <h4 className="text-xl font-black text-white leading-tight">{teamName}</h4>
                <div className="flex items-center gap-2 text-xs text-slate-300 mt-0.5">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-rose-400" />
                    {activeGround.name}
                  </span>
                  <span>•</span>
                  <span className="text-amber-400 font-semibold">{activeGround.pitchType}</span>
                </div>
              </div>
            </div>

            {/* Jersey Badge Preview */}
            <div className="flex items-center gap-2 sm:self-center">
              <div
                className="px-3.5 py-1.5 rounded-full border border-white/20 text-xs font-bold text-white shadow-sm flex items-center gap-1.5"
                style={{ background: activeKit.jerseyCss }}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Kit Selected</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── TABS NAVIGATION ── */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 px-4 pt-2 gap-2 text-xs font-bold">
          <button
            onClick={() => setActiveTab('kit')}
            className={`pb-3 px-3 border-b-2 flex items-center gap-1.5 transition-all ${
              activeTab === 'kit'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Palette className="w-4 h-4" />
            1. Team Kit ({KIT_PRESETS.length})
          </button>
          <button
            onClick={() => setActiveTab('logo')}
            className={`pb-3 px-3 border-b-2 flex items-center gap-1.5 transition-all ${
              activeTab === 'logo'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            2. Team Logo ({LOGO_PRESETS.length})
          </button>
          <button
            onClick={() => setActiveTab('ground')}
            className={`pb-3 px-3 border-b-2 flex items-center gap-1.5 transition-all ${
              activeTab === 'ground'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <MapPin className="w-4 h-4" />
            3. Home Ground ({HOME_GROUNDS.length})
          </button>
        </div>

        {/* ── CONTENT AREA (SCROLLABLE) ── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* TAB 1: KITS */}
          {activeTab === 'kit' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Choose your franchise uniform colors. These colors will brand your player badges, auction HUD, and match screen.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {KIT_PRESETS.map((kit) => {
                  const isSelected = selectedKitId === kit.id;
                  return (
                    <button
                      key={kit.id}
                      onClick={() => setSelectedKitId(kit.id)}
                      className={`relative p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3.5 group ${
                        isSelected
                          ? `${kit.border} bg-slate-800/90 shadow-lg shadow-black/40 ring-2 ring-amber-400/40`
                          : 'border-slate-800 bg-slate-900/60 hover:bg-slate-800/50 hover:border-slate-700'
                      }`}
                    >
                      {/* Jersey swatch preview */}
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md flex-shrink-0 border border-white/20 transition-transform group-hover:scale-105"
                        style={{ background: kit.jerseyCss }}
                      >
                        <span className="text-xl">{selectedLogo}</span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h5 className="font-bold text-white text-sm truncate">{kit.name}</h5>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center flex-shrink-0">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span
                            className="w-3 h-3 rounded-full border border-white/30"
                            style={{ backgroundColor: kit.color }}
                          />
                          <span
                            className="w-3 h-3 rounded-full border border-white/30"
                            style={{ backgroundColor: kit.accent }}
                          />
                          <span className="text-[10px] text-slate-400 font-mono ml-1 uppercase">
                            Primary & Accent
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: LOGOS */}
          {activeTab === 'logo' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Select your official franchise mascot and crest icon.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {LOGO_PRESETS.map((logo) => {
                  const isSelected = selectedLogo === logo.emoji;
                  return (
                    <button
                      key={logo.id}
                      onClick={() => setSelectedLogo(logo.emoji)}
                      className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-2 group ${
                        isSelected
                          ? 'border-amber-500/80 bg-amber-500/10 shadow-lg shadow-amber-500/10 ring-2 ring-amber-400/40'
                          : 'border-slate-800 bg-slate-900/60 hover:bg-slate-800/50 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
                        {logo.emoji}
                      </div>
                      <div className="min-w-0 w-full">
                        <p className="font-bold text-white text-xs truncate">{logo.name}</p>
                        <p className="text-[9px] text-slate-400 truncate mt-0.5">{logo.theme}</p>
                      </div>
                      {isSelected && (
                        <span className="text-[10px] font-black text-amber-400 flex items-center gap-0.5 mt-0.5">
                          <Check className="w-3 h-3" /> Selected
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: HOME GROUND */}
          {activeTab === 'ground' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Designate your official home fortress. Each stadium offers authentic pitch conditions affecting matches!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {HOME_GROUNDS.map((ground) => {
                  const isSelected = selectedGroundId === ground.id;
                  return (
                    <button
                      key={ground.id}
                      onClick={() => setSelectedGroundId(ground.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2.5 group ${
                        isSelected
                          ? 'border-amber-500/80 bg-slate-800/90 shadow-lg ring-2 ring-amber-400/40'
                          : 'border-slate-800 bg-slate-900/60 hover:bg-slate-800/50 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{ground.icon}</span>
                          <div>
                            <h5 className="font-bold text-white text-sm leading-tight">
                              {ground.name}
                            </h5>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {ground.city} • Cap: {ground.capacity}
                            </span>
                          </div>
                        </div>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center flex-shrink-0">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                      </div>

                      <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 text-[11px] space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium">Surface:</span>
                          <span className="font-bold text-amber-400">{ground.pitchType}</span>
                        </div>
                        <p className="text-slate-400 text-[10px] leading-relaxed line-clamp-2">
                          {ground.pitchDescription}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── FOOTER ACTIONS ── */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-400 hidden sm:block">
            Changes auto-sync to all live participants
          </div>
          <div className="flex items-center gap-2 ml-auto w-full sm:w-auto">
            <button
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:brightness-110 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/25 active:scale-95 transition-all flex items-center justify-center gap-1.5"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  Saved!
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Save & Apply Identity
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
