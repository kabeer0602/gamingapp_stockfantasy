'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users2,
  UserPlus,
  MessageSquare,
  Swords,
  Check,
  X,
  Phone,
  Hash,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { getSocket } from '@/lib/socket';
import { ProChatPanel, ChatMessage } from '@/components/chat/ProChatPanel';

export default function FriendsAndChatPage() {
  const [friends, setFriends] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Search & Add friend
  const [searchTarget, setSearchTarget] = useState('');
  const [addingFriend, setAddingFriend] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ text: string; error?: boolean } | null>(null);

  // Selected friend for Direct Chat
  const [selectedFriend, setSelectedFriend] = useState<any | null>(null);
  const [directMessages, setDirectMessages] = useState<ChatMessage[]>([]);

  async function loadData() {
    try {
      const [resFriends, resProfile] = await Promise.all([
        fetch('/api/friends'),
        fetch('/api/user/profile'),
      ]);
      const fJson = await resFriends.json();
      const pJson = await resProfile.json();

      if (fJson.success) {
        setFriends(fJson.data?.friends || []);
        setPendingRequests(fJson.data?.pendingRequests || []);
        if (fJson.data?.friends?.length > 0 && !selectedFriend) {
          if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
            setSelectedFriend(fJson.data.friends[0]);
          }
        }
      }
      if (pJson.success) setCurrentUser(pJson.data?.user);
    } catch (err) {
      console.error('Failed to load friends', err);
    } finally {
      setLoading(false);
    }
  }

  // Load chat messages when selectedFriend changes
  async function loadDirectChat(friendId: number) {
    try {
      const res = await fetch(`/api/chat/direct/${friendId}`);
      const json = await res.json();
      if (json.success) {
        setDirectMessages(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load direct messages', err);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedFriend && currentUser) {
      loadDirectChat(selectedFriend.friend_id);

      const roomId = [currentUser.id, selectedFriend.friend_id].sort((a, b) => a - b).join('_');
      const socket = getSocket();
      socket.emit('chat:join_direct', roomId);

      const handleNewDirect = (msg: any) => {
        setDirectMessages((prev) => [...prev, msg]);
      };

      socket.on('chat:new_direct', handleNewDirect);

      return () => {
        socket.off('chat:new_direct', handleNewDirect);
      };
    }
  }, [selectedFriend, currentUser]);

  // Send Direct Message (supports text, voice notes, and images)
  async function handleSendDirectMessage(payload: {
    message: string;
    messageType: 'text' | 'image' | 'audio';
    mediaUrl?: string | null;
  }) {
    if (!selectedFriend || !currentUser) return;

    const socket = getSocket();
    socket.emit('chat:send_direct', {
      senderId: currentUser.id,
      recipientId: selectedFriend.friend_id,
      message: payload.message,
      message_type: payload.messageType,
      media_url: payload.mediaUrl,
      senderName: currentUser.name,
    });
  }

  // Send friend request
  async function handleAddFriend(e: React.FormEvent) {
    e.preventDefault();
    if (!searchTarget.trim()) return;
    setAddingFriend(true);
    setActionMsg(null);
    try {
      const res = await fetch('/api/friends/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetIdentifier: searchTarget.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      setActionMsg({ text: `Friend request sent to ${json.data?.targetUser?.name || searchTarget}!` });
      setSearchTarget('');
      loadData();
    } catch (err: any) {
      setActionMsg({ text: err.message || 'Failed to send request', error: true });
    } finally {
      setAddingFriend(false);
    }
  }

  // Respond to incoming request
  async function handleRespond(friendshipId: number, status: 'ACCEPTED' | 'REJECTED') {
    try {
      const res = await fetch('/api/friends/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendshipId, status }),
      });
      const json = await res.json();
      if (json.success) {
        loadData();
      }
    } catch (err) {
      console.error('Failed to respond to request', err);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6 pb-28 sm:pb-24">
      {/* 1. Header Banner - Crisp Light Fintech Gradient (hidden on mobile when chat is open) */}
      <div className={`${selectedFriend ? 'hidden lg:flex' : 'flex'} rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 p-5 sm:p-8 text-white shadow-xl shadow-blue-500/10 relative overflow-hidden flex-col md:flex-row md:items-center justify-between gap-6`}>
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-bold">
            <Users2 className="w-3.5 h-3.5" />
            Social Arena & Direct Real-Time Chat
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Friends & Live Trade Chat
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 max-w-xl leading-relaxed">
            Connect with trader friends, send high-fidelity voice notes, share chart snapshots, and challenge friends to 1v1 duels, 2v2 squads, or 4v4 war rooms!
          </p>
        </div>

        <Link
          href="/battles"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-white hover:bg-blue-50 text-blue-600 font-extrabold text-xs shadow-lg transition-transform active:scale-95 shrink-0"
        >
          <Swords className="w-4 h-4" />
          <span>Go to Battles Arena</span>
        </Link>
      </div>

      {/* 2. Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Friends List & Add Friend Box */}
        <div className={`${selectedFriend ? 'hidden lg:block' : 'block'} space-y-5`}>
          {/* Add Friend Card */}
          <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                Add Friend
              </h3>
            </div>
            <p className="text-[11px] text-slate-500">
              Enter username, mobile number, or FIN-CODE to send a request:
            </p>

            <form onSubmit={handleAddFriend} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Username, phone, or code"
                  value={searchTarget}
                  onChange={(e) => setSearchTarget(e.target.value)}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 outline-none focus:border-blue-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={addingFriend || !searchTarget.trim()}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50 transition-colors shadow-xs"
                >
                  {addingFriend ? '...' : 'Add'}
                </button>
              </div>

              {actionMsg && (
                <p
                  className={`text-[11px] font-semibold ${
                    actionMsg.error ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {actionMsg.text}
                </p>
              )}
            </form>
          </div>

          {/* Pending Friend Requests */}
          {pendingRequests.length > 0 && (
            <div className="rounded-3xl bg-amber-50 border border-amber-200 p-5 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-800 flex items-center gap-2">
                <span>Incoming Requests</span>
                <span className="w-5 h-5 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-[10px]">
                  {pendingRequests.length}
                </span>
              </h3>

              <div className="space-y-2">
                {pendingRequests.map((req) => (
                  <div
                    key={req.friendship_id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-white border border-amber-200 text-xs shadow-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900 block">
                        {req.user_name}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {req.referral_code}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleRespond(req.friendship_id, 'ACCEPTED')}
                        className="p-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                        title="Accept"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleRespond(req.friendship_id, 'REJECTED')}
                        className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-colors"
                        title="Decline"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Friends List Card */}
          <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <span>My Friends</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                  {friends.length}
                </span>
              </h3>
            </div>

            {loading ? (
              <p className="text-xs text-slate-400 py-6 text-center">Loading network...</p>
            ) : friends.length === 0 ? (
              <div className="text-center py-8 space-y-2 text-slate-400">
                <Users2 className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs text-slate-500">No friends added yet.</p>
                <p className="text-[10px] text-slate-400">
                  Search by username or share your code to start chatting!
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
                {friends.map((f) => {
                  const isSelected = selectedFriend?.friend_id === f.friend_id;
                  return (
                    <div
                      key={f.friend_id}
                      onClick={() => setSelectedFriend(f)}
                      className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-blue-50 border border-blue-200 shadow-xs'
                          : 'hover:bg-slate-50 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs uppercase shadow-xs ${
                            isSelected
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {f.friend_name?.slice(0, 2)}
                        </div>
                        <div>
                          <h4
                            className={`text-xs font-bold ${
                              isSelected ? 'text-blue-900' : 'text-slate-800'
                            }`}
                          >
                            {f.friend_name}
                          </h4>
                          <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Online
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <Link
                          href="/battles"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-white transition-colors"
                          title="Invite to Battle"
                        >
                          <Swords className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right 2 Cols: Direct Real-Time Chat Window */}
        <div className={`${!selectedFriend ? 'hidden lg:block' : 'block'} lg:col-span-2 space-y-4`}>
          {selectedFriend ? (
            <ProChatPanel
              title={selectedFriend.friend_name}
              subtitle="Realtime Socket Active"
              badge="Direct Encrypted"
              messages={directMessages}
              currentUserId={currentUser?.id}
              placeholder={`Message ${selectedFriend.friend_name}...`}
              onSendMessage={handleSendDirectMessage}
              onBack={() => setSelectedFriend(null)}
              emptyMessage={`Start a conversation with ${selectedFriend.friend_name}!`}
              headerAction={
                <Link
                  href="/battles"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors shrink-0"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline">Challenge</span>
                </Link>
              }
            />
          ) : (
            <div className="rounded-3xl bg-white border border-slate-200 p-8 shadow-xs flex flex-col items-center justify-center h-[580px] sm:h-[640px] text-center text-slate-400 space-y-3">
              <div className="w-14 h-14 rounded-3xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shadow-xs">
                <Users2 className="w-7 h-7" />
              </div>
              <h4 className="font-bold text-slate-800 text-base">Select a Trader to Chat</h4>
              <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                Choose a friend from the left list or send a friend request to chat, share voice tactics, send chart images, and challenge to duels.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
