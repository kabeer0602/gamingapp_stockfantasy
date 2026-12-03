'use client';

import React from 'react';
import { X, Download } from 'lucide-react';

interface ImageLightboxModalProps {
  src: string | null;
  onClose: () => void;
  alt?: string;
}

export function ImageLightboxModal({ src, onClose, alt }: ImageLightboxModalProps) {
  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] bg-white rounded-2xl sm:rounded-3xl p-2 sm:p-3 shadow-2xl overflow-hidden flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="w-full flex items-center justify-between px-2 sm:px-3 py-2 border-b border-slate-100">
          <span className="text-xs font-semibold text-slate-700 truncate max-w-[200px] sm:max-w-xs">
            {alt || 'Attached Image Preview'}
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <a
              href={src}
              download="trade-snapshot.jpg"
              target="_blank"
              rel="noreferrer"
              className="p-2 sm:p-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors touch-manipulation"
              title="Download image"
            >
              <Download className="w-4 h-4" />
            </a>
            <button
              onClick={onClose}
              className="p-2 sm:p-1.5 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors touch-manipulation"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Image Content */}
        <div className="p-1 sm:p-2 flex items-center justify-center max-h-[78vh] overflow-auto w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt || 'Full size chat attachment'}
            className="max-h-[72vh] w-auto max-w-full object-contain rounded-xl sm:rounded-2xl shadow-sm"
          />
        </div>
      </div>
    </div>
  );
}
