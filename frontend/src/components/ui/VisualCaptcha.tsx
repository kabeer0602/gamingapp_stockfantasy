'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { RotateCcw, Volume2, ShieldCheck } from 'lucide-react';

interface VisualCaptchaProps {
  value: string;
  onChange: (val: string) => void;
  onCodeGenerated?: (code: string) => void;
  hasError?: boolean;
  refreshTrigger?: number;
}

const CHAR_SET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function generateRandomCode(length = 5): string {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += CHAR_SET.charAt(Math.floor(Math.random() * CHAR_SET.length));
  }
  return result;
}

export default function VisualCaptcha({
  value,
  onChange,
  onCodeGenerated,
  hasError = false,
  refreshTrigger = 0,
}: VisualCaptchaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [captchaCode, setCaptchaCode] = useState<string>('');
  const [isRotating, setIsRotating] = useState(false);
  const onCodeGeneratedRef = useRef(onCodeGenerated);

  // Keep ref updated without triggering any re-renders
  useEffect(() => {
    onCodeGeneratedRef.current = onCodeGenerated;
  }, [onCodeGenerated]);

  const drawCaptcha = useCallback((code: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear
    ctx.clearRect(0, 0, width, height);

    // Background Gradient (FinTech Security Texture)
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#f1f5f9');
    gradient.addColorStop(0.5, '#e2e8f0');
    gradient.addColorStop(1, '#f8fafc');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Random Background Wave/Security Lines
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.bezierCurveTo(
        Math.random() * width,
        Math.random() * height,
        Math.random() * width,
        Math.random() * height,
        Math.random() * width,
        Math.random() * height
      );
      ctx.strokeStyle = `hsla(${Math.floor(Math.random() * 360)}, 65%, 55%, 0.35)`;
      ctx.lineWidth = 1 + Math.random();
      ctx.stroke();
    }

    // Noise Dots
    for (let i = 0; i < 35; i++) {
      ctx.beginPath();
      ctx.arc(
        Math.random() * width,
        Math.random() * height,
        Math.random() * 1.5,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = `rgba(${Math.floor(Math.random() * 180)}, ${Math.floor(
        Math.random() * 180
      )}, ${Math.floor(Math.random() * 180)}, 0.4)`;
      ctx.fill();
    }

    // Colors & Fonts for characters
    const colors = ['#1d4ed8', '#047857', '#b45309', '#b91c1c', '#6d28d9', '#0f766e', '#0369a1'];
    const fontFamilies = ["'Courier New', Courier, monospace", "'Arial', sans-serif", "'Trebuchet MS', sans-serif"];

    const charSpacing = width / (code.length + 1);

    for (let i = 0; i < code.length; i++) {
      const char = code[i];
      ctx.save();

      const x = (i + 1) * charSpacing - 8 + (Math.random() * 4 - 2);
      const y = height / 2 + (Math.random() * 4 - 2);

      const angle = (Math.random() * 0.35 - 0.175); // slight tilt
      ctx.translate(x, y);
      ctx.rotate(angle);

      const font = fontFamilies[Math.floor(Math.random() * fontFamilies.length)];
      const size = Math.floor(22 + Math.random() * 3);
      ctx.font = `bold ${size}px ${font}`;
      ctx.fillStyle = colors[i % colors.length];
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';

      // Subtle shadow
      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;
      ctx.shadowBlur = 1;

      ctx.fillText(char, 0, 0);
      ctx.restore();
    }

    // Front Wave
    ctx.beginPath();
    ctx.moveTo(4, height / 2 + (Math.random() * 8 - 4));
    ctx.quadraticCurveTo(
      width / 2,
      height / 2 + (Math.random() * 16 - 8),
      width - 4,
      height / 2 + (Math.random() * 8 - 4)
    );
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.4)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Security Border
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, width, height);
  }, []);

  const refreshCaptcha = useCallback(() => {
    setIsRotating(true);
    const newCode = generateRandomCode(5);
    setCaptchaCode(newCode);
    drawCaptcha(newCode);
    if (onCodeGeneratedRef.current) {
      onCodeGeneratedRef.current(newCode);
    }
    setTimeout(() => setIsRotating(false), 400);
  }, [drawCaptcha]);

  // Initial code generation - RUNS ONCE ON MOUNT ONLY
  useEffect(() => {
    const initialCode = generateRandomCode(5);
    setCaptchaCode(initialCode);
    drawCaptcha(initialCode);
    if (onCodeGeneratedRef.current) {
      onCodeGeneratedRef.current(initialCode);
    }
  }, [drawCaptcha]);

  // External refresh trigger (e.g. when form submission fails)
  const prevTriggerRef = useRef(refreshTrigger);
  useEffect(() => {
    if (refreshTrigger > 0 && refreshTrigger !== prevTriggerRef.current) {
      prevTriggerRef.current = refreshTrigger;
      refreshCaptcha();
    }
  }, [refreshTrigger, refreshCaptcha]);

  const speakCaptcha = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && captchaCode) {
      window.speechSynthesis.cancel();
      const textToSpeak = captchaCode.split('').join(', ');
      const utterance = new SpeechSynthesisUtterance(`Security code is: ${textToSpeak}`);
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
          Security Verification (Anti-Bot CAPTCHA) *
        </span>
        <span className="text-[10px] text-slate-400">Case-insensitive</span>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        {/* The Graphic Canvas CAPTCHA */}
        <div className="relative rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shadow-inner flex items-center justify-center select-none shrink-0">
          <canvas
            ref={canvasRef}
            width={180}
            height={44}
            className="block cursor-pointer"
            onClick={refreshCaptcha}
            title="Click to generate new CAPTCHA"
          />
        </div>

        {/* Action Buttons: Refresh & Audio */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={refreshCaptcha}
            title="Get new CAPTCHA image"
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-800 transition-all shadow-sm"
          >
            <RotateCcw
              className={`w-4 h-4 transition-transform duration-500 ${
                isRotating ? 'rotate-180 text-blue-600' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={speakCaptcha}
            title="Read CAPTCHA code aloud"
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-800 transition-all shadow-sm"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>

        {/* Input Field */}
        <div className="flex-1 min-w-[120px]">
          <input
            type="text"
            required
            maxLength={6}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Type code above"
            autoComplete="off"
            spellCheck="false"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono tracking-widest uppercase transition-all bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              hasError
                ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500'
                : 'border-slate-200 dark:border-slate-800 focus:ring-blue-500'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
