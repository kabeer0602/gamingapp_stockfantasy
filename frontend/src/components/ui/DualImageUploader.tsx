'use client';

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  Link as LinkIcon,
  X,
  CheckCircle2,
  Image as ImageIcon,
  ExternalLink,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface DualImageUploaderProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  helperText?: string;
  placeholder?: string;
  previewAspect?: 'square' | 'video' | 'auto';
  className?: string;
}

export default function DualImageUploader({
  label,
  value,
  onChange,
  helperText,
  placeholder = 'https://... or /uploads/image.png',
  previewAspect = 'square',
  className = '',
}: DualImageUploaderProps) {
  const { toast } = useToast();
  const [mode, setMode] = useState<'upload' | 'url'>('upload');
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // File Upload from Computer / Device
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: 10MB
    if (file.size > 10 * 1024 * 1024) {
      toast('File size must be under 10MB', 'error');
      return;
    }

    setUploading(true);
    setImageError(false);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to upload image');
      }

      const uploadedUrl = json.data?.url || '';
      onChange(uploadedUrl);
      toast('Image uploaded successfully from system!', 'success');
    } catch (err: any) {
      toast(err.message || 'Upload error', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleClear = () => {
    onChange('');
    setImageError(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Label & Mode Toggle */}
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </label>

        {/* Toggle Pill: Upload vs URL */}
        <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all ${
              mode === 'upload'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload from System</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('url')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all ${
              mode === 'url'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <LinkIcon className="w-3.5 h-3.5" />
            <span>Enter URL</span>
          </button>
        </div>
      </div>

      {/* Input Options */}
      {mode === 'upload' ? (
        <div className="relative">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
            onChange={handleFileChange}
            className="hidden"
            id={`file-upload-${label.replace(/\s+/g, '-').toLowerCase()}`}
          />

          <label
            htmlFor={`file-upload-${label.replace(/\s+/g, '-').toLowerCase()}`}
            className={`w-full border-2 border-dashed rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-center gap-3 cursor-pointer transition-all ${
              uploading
                ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-400 pointer-events-none'
                : 'bg-slate-50 hover:bg-slate-100/80 dark:bg-slate-900/50 dark:hover:bg-slate-900 border-slate-300 dark:border-slate-700 hover:border-blue-500'
            }`}
          >
            {uploading ? (
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-xs">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Uploading file from your system...</span>
              </div>
            ) : (
              <>
                <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div className="text-center sm:text-left min-w-0">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Choose image file from your computer / system
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Supports PNG, JPG, JPEG, WEBP or SVG (Max 10MB)
                  </span>
                </div>
              </>
            )}
          </label>
        </div>
      ) : (
        <div>
          <div className="relative">
            <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={value || ''}
              onChange={(e) => {
                setImageError(false);
                onChange(e.target.value);
              }}
              placeholder={placeholder}
              className="w-full pl-9 pr-8 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {value && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Helper text */}
      {helperText && <p className="text-[11px] text-slate-400">{helperText}</p>}

      {/* Live Image Preview Card */}
      {value && (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            {/* Thumbnail */}
            <div
              className={`relative bg-white dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 shrink-0 overflow-hidden flex items-center justify-center ${
                previewAspect === 'square'
                  ? 'w-14 h-14 min-w-[56px] max-w-[56px] min-h-[56px] max-h-[56px]'
                  : previewAspect === 'video'
                  ? 'w-20 h-12 min-w-[80px] max-w-[80px] min-h-[48px] max-h-[48px]'
                  : 'w-16 h-14 min-w-[64px] max-w-[64px] min-h-[56px] max-h-[56px]'
              }`}
            >
              {!imageError ? (
                <img
                  src={value}
                  alt="Preview"
                  onError={() => setImageError(true)}
                  className={`w-full h-full rounded-md ${previewAspect === 'square' ? 'object-cover' : 'object-contain'}`}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-[9px] text-center p-0.5">
                  <ImageIcon className="w-4 h-4 text-slate-400 mb-0.5" />
                  <span>Preview Error</span>
                </div>
              )}
            </div>

            {/* URL / Path Display */}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="truncate">Active Asset Selected</span>
              </div>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[220px] sm:max-w-xs mt-0.5">
                {value}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
              title="Open full image in new tab"
            >
              <ExternalLink className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              title="Remove image"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
