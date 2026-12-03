'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Mic,
  Image as ImageIcon,
  X,
  CheckCheck,
  Smile,
  Trash2,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { getUserColor } from '@/lib/userColors';
import { VoiceNotePlayer } from './VoiceNotePlayer';
import { ImageLightboxModal } from './ImageLightboxModal';

export interface ChatMessage {
  id?: number | string;
  uuid?: string;
  sender_id?: number;
  senderId?: number;
  recipient_id?: number;
  message?: string;
  message_type?: 'text' | 'image' | 'audio' | string;
  media_url?: string | null;
  sender_name?: string;
  sender_avatar?: string | null;
  created_at?: string | Date;
  createdAt?: string | Date;
}

interface ProChatPanelProps {
  title: string;
  subtitle?: string;
  badge?: string;
  messages: ChatMessage[];
  currentUserId?: number;
  onSendMessage: (payload: {
    message: string;
    messageType: 'text' | 'image' | 'audio';
    mediaUrl?: string | null;
  }) => Promise<void> | void;
  onBack?: () => void;
  headerAction?: React.ReactNode;
  placeholder?: string;
  heightClass?: string;
  emptyMessage?: string;
}

export function ProChatPanel({
  title,
  subtitle,
  badge,
  messages,
  currentUserId,
  onSendMessage,
  onBack,
  headerAction,
  placeholder = 'Type a message...',
  heightClass = 'h-[calc(100dvh-200px)] min-h-[460px] max-h-[640px] sm:h-[600px] lg:h-[640px]',
  emptyMessage = 'No messages yet. Send a message, voice note, or chart image to get started!',
}: ProChatPanelProps) {
  const [textInput, setTextInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Image Upload State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll to bottom when messages update
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight + 1000, behavior: 'smooth' });
    }
  }, [messages, imagePreviewUrl, isRecording]);

  // Handle Image Selection
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, WEBP, GIF).');
      return;
    }

    setSelectedImageFile(file);
    const preview = URL.createObjectURL(file);
    setImagePreviewUrl(preview);
  };

  const handleClearImage = () => {
    setSelectedImageFile(null);
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Upload helper with base64 fallback
  async function uploadMediaFile(file: File | Blob, defaultName = 'audio-note.webm'): Promise<string> {
    const formData = new FormData();
    if (file instanceof File) {
      formData.append('file', file);
    } else {
      formData.append('file', file, defaultName);
    }

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.success && data.data?.url) {
        return data.data.url;
      }
    } catch (err) {
      console.warn('Upload API failed, falling back to base64 Data URL', err);
    }

    // Fallback: convert Blob to base64 Data URL
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Handle Audio Recording
  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Voice recording is not supported in this browser environment.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported('audio/webm')) {
        if (MediaRecorder.isTypeSupported('audio/mp4')) mimeType = 'audio/mp4';
        else if (MediaRecorder.isTypeSupported('audio/ogg')) mimeType = 'audio/ogg';
        else mimeType = '';
      }

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start(100);
      setIsRecording(true);
      setRecordingSeconds(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Microphone access denied or error:', err);
      alert('Could not access microphone. Please grant microphone permissions.');
    }
  };

  const cancelRecording = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordingSeconds(0);
    audioChunksRef.current = [];
  };

  const stopAndSendRecording = async () => {
    if (!mediaRecorderRef.current) return;
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

    setIsSending(true);

    const recorder = mediaRecorderRef.current;
    recorder.onstop = async () => {
      try {
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const mediaUrl = await uploadMediaFile(audioBlob, `voice-note-${Date.now()}.webm`);

        await onSendMessage({
          message: '🎤 Voice message',
          messageType: 'audio',
          mediaUrl,
        });
      } catch (err) {
        console.error('Failed to send voice note', err);
      } finally {
        setIsSending(false);
        setIsRecording(false);
        setRecordingSeconds(0);
        audioChunksRef.current = [];
      }
    };

    recorder.stop();
  };

  // Submit Text / Image message
  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSending) return;

    const trimmedText = textInput.trim();
    if (!trimmedText && !selectedImageFile) return;

    setIsSending(true);
    try {
      if (selectedImageFile) {
        const mediaUrl = await uploadMediaFile(selectedImageFile);
        await onSendMessage({
          message: trimmedText || '📷 Photo',
          messageType: 'image',
          mediaUrl,
        });
        handleClearImage();
      } else {
        await onSendMessage({
          message: trimmedText,
          messageType: 'text',
        });
      }
      setTextInput('');
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setIsSending(false);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const formatMessageTime = (dateVal?: string | Date) => {
    if (!dateVal) return '';
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Quick reaction emojis
  const quickReactions = ['🚀', '📈', '📉', '💰', '🔥', '💎', '👏'];

  return (
    <>
      <div className={`w-full rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col ${heightClass} overflow-hidden`}>
        {/* Chat Header - Fully Responsive with Mobile Back button */}
        <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 sm:py-3.5 border-b border-slate-100 bg-white shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="lg:hidden p-1.5 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:scale-95 transition-all touch-manipulation"
                title="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight truncate max-w-[150px] xs:max-w-[190px] sm:max-w-xs">
                  {title}
                </h3>
                {badge && (
                  <span className="hidden xs:inline-flex text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                    {badge}
                  </span>
                )}
              </div>
              {subtitle && (
                <span className="text-[10px] sm:text-[11px] text-emerald-600 font-semibold flex items-center gap-1 sm:gap-1.5 mt-0.5 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <span className="truncate">{subtitle}</span>
                </span>
              )}
            </div>
          </div>

          {headerAction && <div className="shrink-0 ml-2">{headerAction}</div>}
        </div>

        {/* Messages Stream - Scrollable with Mobile-Safe Spacing */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3 sm:space-y-3.5 bg-slate-50/60"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 px-3 text-slate-400 space-y-2">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-center text-slate-400">
                <Smile className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500" />
              </div>
              <p className="text-xs font-semibold text-slate-600 px-2">{emptyMessage}</p>
              <p className="text-[10px] text-slate-400 max-w-xs">
                Use the mic to send a voice note or camera icon to attach chart images!
              </p>
            </div>
          ) : (
            messages.map((m, idx) => {
              const senderId = m.sender_id || m.senderId;
              const isMe = currentUserId !== undefined && senderId === currentUserId;
              const senderName = isMe ? 'You' : m.sender_name || 'Trader';
              const userPalette = getUserColor(senderId || senderName);
              const messageTime = formatMessageTime(m.created_at || m.createdAt);
              const isImage = m.message_type === 'image' || Boolean(m.media_url && !m.message_type?.includes('audio') && (m.media_url.startsWith('data:image') || m.media_url.includes('.jpg') || m.media_url.includes('.png') || m.media_url.includes('.webp') || m.media_url.includes('.gif')));
              const isAudio = m.message_type === 'audio' || Boolean(m.media_url && (m.message_type?.includes('audio') || m.media_url.includes('.webm') || m.media_url.includes('.mp3') || m.media_url.includes('.ogg') || m.media_url.startsWith('data:audio')));

              return (
                <div
                  key={m.id || m.uuid || idx}
                  className={`flex items-end gap-1.5 sm:gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  {/* Sender Avatar (Only for incoming messages) */}
                  {!isMe && (
                    <div
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl flex items-center justify-center text-[9px] sm:text-[10px] font-extrabold uppercase shrink-0 shadow-xs ${userPalette.avatarBg} ${userPalette.avatarText}`}
                      title={senderName}
                    >
                      {senderName.slice(0, 2)}
                    </div>
                  )}

                  {/* Message Bubble Container */}
                  <div className={`flex flex-col max-w-[86%] sm:max-w-[78%] lg:max-w-[72%] ${isMe ? 'items-end' : 'items-start'}`}>
                    {/* Sender Name with Distinct User Color Tag */}
                    {!isMe && (
                      <span className={`text-[10px] font-bold mb-0.5 px-1 flex items-center gap-1 ${userPalette.senderText}`}>
                        <span className="truncate max-w-[150px]">{senderName}</span>
                      </span>
                    )}

                    {/* The Bubble */}
                    <div
                      className={`relative px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-2xl shadow-xs transition-all ${
                        isMe
                          ? 'bg-blue-600 text-white rounded-br-xs'
                          : `bg-white border ${userPalette.bubbleBorder} text-slate-800 rounded-bl-xs`
                      }`}
                    >
                      {/* 1. Image Attachment Rendering */}
                      {isImage && m.media_url && (
                        <div className="mb-1.5 overflow-hidden rounded-xl bg-slate-100 max-w-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={m.media_url}
                            alt="Chat attachment"
                            onClick={() => setLightboxImage(m.media_url!)}
                            className="w-full max-h-48 sm:max-h-60 object-cover cursor-pointer hover:scale-[1.02] transition-transform rounded-xl"
                          />
                        </div>
                      )}

                      {/* 2. Audio Voice Note Rendering */}
                      {isAudio && m.media_url && (
                        <VoiceNotePlayer src={m.media_url} isMe={isMe} />
                      )}

                      {/* 3. Text Message Rendering */}
                      {m.message && (!isAudio || m.message !== '🎤 Voice message') && (
                        <p className={`text-xs leading-relaxed whitespace-pre-wrap break-words ${isMe ? 'text-white' : 'text-slate-800'}`}>
                          {m.message}
                        </p>
                      )}

                      {/* Timestamp & Status Icon */}
                      <div className={`flex items-center justify-end gap-1 mt-1 text-[9px] font-mono select-none ${isMe ? 'text-white/80' : 'text-slate-400'}`}>
                        <span>{messageTime}</span>
                        {isMe && <CheckCheck className="w-3.5 h-3.5 text-blue-200" />}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Image Attachment Preview Bar */}
        {imagePreviewUrl && (
          <div className="px-3 sm:px-4 py-2 bg-blue-50/70 border-t border-blue-100 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreviewUrl}
                alt="Upload preview"
                className="w-8 h-8 sm:w-10 sm:h-10 object-cover rounded-xl border border-blue-200 shadow-xs shrink-0"
              />
              <div className="text-xs min-w-0">
                <p className="font-semibold text-slate-800 truncate max-w-[180px] sm:max-w-xs">
                  {selectedImageFile?.name || 'Image attached'}
                </p>
                <p className="text-[10px] text-slate-500">
                  {selectedImageFile ? `${(selectedImageFile.size / 1024).toFixed(1)} KB` : ''}
                </p>
              </div>
            </div>
            <button
              onClick={handleClearImage}
              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white transition-colors touch-manipulation"
              title="Remove image"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Quick Reactions Bar - Touch pan scrollable */}
        <div className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 bg-white border-t border-slate-100 flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar touch-pan-x flex-nowrap shrink-0">
          <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-1 pr-0.5 shrink-0">
            Quick:
          </span>
          {quickReactions.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => setTextInput((prev) => `${prev} ${emoji}`.trim())}
              className="px-2 py-0.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/60 text-xs shrink-0 transition-transform active:scale-95 touch-manipulation"
            >
              {emoji}
            </button>
          ))}
        </div>

        {/* Chat Input Bar - Adaptive for Mobile Keyboard & Small Widths */}
        <div className="p-2 sm:p-3 bg-white border-t border-slate-100 relative shrink-0">
          {isRecording ? (
            /* Live Audio Recording Interface - Compact on Mobile */
            <div className="flex items-center justify-between gap-1.5 bg-rose-50 border border-rose-200 rounded-2xl px-2.5 sm:px-4 py-2 sm:py-2.5 animate-in fade-in">
              <div className="flex items-center gap-2 min-w-0">
                <span className="relative flex h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-full w-full bg-rose-500" />
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-rose-700">REC</span>
                <span className="text-xs font-mono font-bold text-rose-600">
                  {formatTimer(recordingSeconds)}
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={cancelRecording}
                  className="p-1.5 sm:p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-100/50 transition-colors touch-manipulation"
                  title="Discard recording"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={stopAndSendRecording}
                  disabled={isSending}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-xs transition-all active:scale-95 touch-manipulation"
                >
                  {isSending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span className="hidden xs:inline">Send Voice</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Regular Text / Image Form */
            <form onSubmit={handleSend} className="flex items-center gap-1.5 sm:gap-2">
              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageSelect}
              />

              {/* Attach Image Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 sm:p-2.5 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 active:scale-95 transition-all shrink-0 touch-manipulation"
                title="Attach photo/chart"
              >
                <ImageIcon className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </button>

              {/* Record Audio Button */}
              <button
                type="button"
                onClick={startRecording}
                className="p-2 sm:p-2.5 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 active:scale-95 transition-all shrink-0 touch-manipulation"
                title="Record voice note"
              >
                <Mic className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </button>

              {/* Text Input */}
              <input
                type="text"
                placeholder={placeholder}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 outline-none focus:border-blue-500 transition-colors placeholder:text-slate-400"
              />

              {/* Send Button */}
              <button
                type="submit"
                disabled={(!textInput.trim() && !selectedImageFile) || isSending}
                className="p-2 sm:p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 transition-all shadow-xs shrink-0 active:scale-95 touch-manipulation"
                title="Send"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Lightbox for clicked image */}
      <ImageLightboxModal
        src={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />
    </>
  );
}
