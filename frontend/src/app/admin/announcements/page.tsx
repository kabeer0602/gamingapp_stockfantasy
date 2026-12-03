'use client';

import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Gift,
  Rocket,
  Info,
  Clock,
  ExternalLink,
  Trash2,
  Power,
  Eye,
  X,
  Bell,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';
import DualImageUploader from '@/components/ui/DualImageUploader';

interface Announcement {
  id: number;
  uuid: string;
  title: string;
  message: string;
  type: 'OFFER' | 'UPDATE' | 'ALERT' | 'INFO';
  image_url: string | null;
  action_label: string | null;
  action_url: string | null;
  show_popup: boolean | number;
  is_active: boolean | number;
  target_audience: string;
  created_at: string;
}

export default function AdminAnnouncementsPage() {
  const { toast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modal Create state
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'OFFER' | 'UPDATE' | 'ALERT' | 'INFO'>('OFFER');
  const [imageUrl, setImageUrl] = useState('');
  const [actionLabel, setActionLabel] = useState('');
  const [actionUrl, setActionUrl] = useState('');
  const [showPopup, setShowPopup] = useState(true);
  const [broadcastToNotifications, setBroadcastToNotifications] = useState(true);

  useEffect(() => {
    loadAnnouncements();
  }, [typeFilter, statusFilter]);

  async function loadAnnouncements() {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (search) q.set('search', search);
      if (typeFilter) q.set('type', typeFilter);
      if (statusFilter !== '') q.set('isActive', statusFilter);

      const res = await fetch(`/api/admin/announcements?${q.toString()}`);
      const json = await res.json();
      if (json.success) {
        setAnnouncements(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load announcements', err);
      toast('Failed to load announcements', 'error');
    } finally {
      setLoading(false);
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadAnnouncements();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      toast('Title and message are required', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          message,
          type,
          imageUrl: imageUrl || null,
          actionLabel: actionLabel || null,
          actionUrl: actionUrl || null,
          showPopup,
          isActive: true,
          broadcastToNotifications,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to create announcement');
      }

      toast('Announcement created & broadcast to users!', 'success');
      setModalOpen(false);
      resetForm();
      loadAnnouncements();
    } catch (err: any) {
      toast(err.message || 'Error creating announcement', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: Announcement) => {
    const nextStatus = !item.is_active;
    try {
      const res = await fetch(`/api/admin/announcements/${item.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast(`Announcement ${nextStatus ? 'Activated' : 'Deactivated'}`, 'info');
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, is_active: nextStatus } : a))
      );
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to permanently delete this announcement?')) return;

    try {
      const res = await fetch(`/api/admin/announcements/${id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast('Announcement deleted', 'info');
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const resetForm = () => {
    setTitle('');
    setMessage('');
    setType('OFFER');
    setImageUrl('');
    setActionLabel('');
    setActionUrl('');
    setShowPopup(true);
    setBroadcastToNotifications(true);
  };

  // Stats calculation
  const totalCount = announcements.length;
  const activePopups = announcements.filter((a) => a.is_active && a.show_popup).length;
  const activeOffers = announcements.filter((a) => a.is_active && a.type === 'OFFER').length;
  const activeUpdates = announcements.filter(
    (a) => a.is_active && (a.type === 'UPDATE' || a.type === 'ALERT')
  ).length;

  const getTypeBadge = (itemType: string) => {
    switch (itemType) {
      case 'OFFER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <Gift className="w-3 h-3" /> Special Offer
          </span>
        );
      case 'UPDATE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            <Rocket className="w-3 h-3" /> System Update
          </span>
        );
      case 'ALERT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            <AlertCircle className="w-3 h-3" /> Important Alert
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
            <Info className="w-3 h-3" /> General Notice
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Megaphone className="w-5 h-5" />
            </div>
            Announcements & Broadcasts
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Publish special bonus offers, feature updates, and pop-up alerts to all active user dashboards
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition-all hover:scale-[1.02] active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Create Announcement
        </button>
      </div>

      {/* 2. Top Stats Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 shadow-xs">
          <span className="text-slate-400 text-[11px]">Total Published</span>
          <p className="text-xl font-black text-slate-900 dark:text-white mt-1">{totalCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 shadow-xs">
          <span className="text-slate-400 text-[11px]">Active Screen Popups</span>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1.5">
            {activePopups}
            {activePopups > 0 && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 shadow-xs">
          <span className="text-slate-400 text-[11px]">Active Offers</span>
          <p className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1">{activeOffers}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 shadow-xs">
          <span className="text-slate-400 text-[11px]">Active Updates & Alerts</span>
          <p className="text-xl font-black text-blue-600 dark:text-blue-400 mt-1">{activeUpdates}</p>
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/90 dark:border-slate-800/90 p-4 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3 text-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by title or announcement content..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="">All Categories</option>
            <option value="OFFER">🎁 Special Offers</option>
            <option value="UPDATE">🚀 System Updates</option>
            <option value="ALERT">⚠️ Important Alerts</option>
            <option value="INFO">📢 General Notices</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="1">Active Only</option>
            <option value="0">Inactive</option>
          </select>

          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white font-bold transition-colors"
          >
            Filter
          </button>
        </form>
      </div>

      {/* 4. Announcements List */}
      <div className="bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/90 dark:border-slate-800/90 shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading broadcasts...</div>
        ) : announcements.length > 0 ? (
          announcements.map((item) => (
            <div
              key={item.id}
              className={`p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-colors ${
                !item.is_active ? 'opacity-60 bg-slate-50/50 dark:bg-slate-900/30' : ''
              }`}
            >
              {/* Left Item Details */}
              <div className="flex items-start gap-4 min-w-0">
                {/* Banner Thumbnail if present */}
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0 bg-slate-100 dark:bg-slate-800"
                  />
                ) : (
                  <div
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm ${
                      item.type === 'OFFER'
                        ? 'bg-gradient-to-tr from-amber-500 to-orange-500'
                        : item.type === 'UPDATE'
                        ? 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                        : item.type === 'ALERT'
                        ? 'bg-gradient-to-tr from-rose-600 to-red-600'
                        : 'bg-gradient-to-tr from-purple-600 to-pink-600'
                    }`}
                  >
                    {item.type === 'OFFER' ? (
                      <Gift className="w-6 h-6" />
                    ) : item.type === 'UPDATE' ? (
                      <Rocket className="w-6 h-6" />
                    ) : item.type === 'ALERT' ? (
                      <AlertCircle className="w-6 h-6" />
                    ) : (
                      <Megaphone className="w-6 h-6" />
                    )}
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getTypeBadge(item.type)}
                    {Boolean(item.show_popup) && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        ⚡ Screen Pop-up Active
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        item.is_active
                          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {item.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 max-w-2xl leading-relaxed">
                    {item.message}
                  </p>

                  <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-400 flex-wrap">
                    <span>Published {formatDate(item.created_at)}</span>
                    {item.action_url && (
                      <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold">
                        Action: {item.action_label || 'Learn More'} ({item.action_url})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Action Buttons */}
              <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                <button
                  type="button"
                  onClick={() => handleToggleStatus(item)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    item.is_active
                      ? 'border-amber-200 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
                      : 'border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                  }`}
                  title={item.is_active ? 'Disable this announcement' : 'Activate this announcement'}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{item.is_active ? 'Deactivate' : 'Activate'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 transition-colors"
                  title="Delete announcement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="py-16 text-center text-xs text-slate-400 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
              <Megaphone className="w-6 h-6" />
            </div>
            <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">
              No Announcements Published
            </p>
            <p className="text-slate-400 max-w-sm mx-auto text-xs">
              Click &quot;Create Announcement&quot; above to broadcast special offers, platform updates, or
              notices with pop-ups.
            </p>
          </div>
        )}
      </div>

      {/* 5. Create Announcement Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="relative w-full max-w-2xl bg-white dark:bg-[#111827] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-7 space-y-5 my-8 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    Publish Announcement & Broadcast
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Shows in user bell notifications and displays as an instant pop-up
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              {/* Category / Type Selector */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Announcement Category / Type *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('OFFER')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 font-bold transition-all ${
                      type === 'OFFER'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-2 ring-amber-500/30'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Gift className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Special Offer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setType('UPDATE')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 font-bold transition-all ${
                      type === 'UPDATE'
                        ? 'border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/30'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Rocket className="w-4 h-4 text-blue-500 shrink-0" />
                    <span>System Update</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setType('ALERT')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 font-bold transition-all ${
                      type === 'ALERT'
                        ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/30'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>Important Alert</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setType('INFO')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 font-bold transition-all ${
                      type === 'INFO'
                        ? 'border-purple-500 bg-purple-500/10 text-purple-700 dark:text-purple-300 ring-2 ring-purple-500/30'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Info className="w-4 h-4 text-purple-500 shrink-0" />
                    <span>General Notice</span>
                  </button>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Announcement Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    type === 'OFFER'
                      ? 'e.g. 50% Weekend Deposit Bonus is Active! 🎁'
                      : type === 'UPDATE'
                      ? 'e.g. CreativeAi 2.0 Update: Live Trading Battles Active! 🚀'
                      : 'e.g. Important Scheduled Maintenance Advisory'
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Message Body */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Detailed Message / Offer Description *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Describe the promotion, offer terms, or system update instructions for your users..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none leading-relaxed"
                />
              </div>

              {/* Dual Image Uploader for Banner */}
              <DualImageUploader
                label="Promotional Banner / Image (Upload from Computer or Paste Link)"
                value={imageUrl}
                onChange={(url) => setImageUrl(url)}
                helperText="Upload any promotional banner (PNG, JPG, WEBP) from your system or enter image URL"
                previewAspect="video"
              />

              {/* Action Button Label & URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Action Button Label (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Claim Bonus Now / Deposit / Play Game"
                    value={actionLabel}
                    onChange={(e) => setActionLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Action Target Link (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. /deposit or /rewards or /battles"
                    value={actionUrl}
                    onChange={(e) => setActionUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="flex items-center gap-3 cursor-pointer p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800">
                  <input
                    type="checkbox"
                    checked={showPopup}
                    onChange={(e) => setShowPopup(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      Show as Pop-up on User Screen (Once per user)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      When users open CreativeAi, an animated modal pops up with this offer or update.
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800">
                  <input
                    type="checkbox"
                    checked={broadcastToNotifications}
                    onChange={(e) => setBroadcastToNotifications(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      Send to User Bell Notifications
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Lights up the unread notification badge on the user navbar bell and adds it to their Notifications Center.
                    </span>
                  </div>
                </label>
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-500/25 disabled:opacity-50 transition-all flex items-center gap-2"
                >
                  {submitting ? 'Publishing...' : 'Publish & Broadcast'}
                  <Sparkles className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
