'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  LifeBuoy,
  Send,
  User,
  Shield,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';

export default function TicketConversationPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const [ticket, setTicket] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyMessage, setReplyMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadTicket();
  }, [params.id]);

  async function loadTicket() {
    try {
      const res = await fetch(`/api/support/tickets/${params.id}`);
      const json = await res.json();
      if (json.success) {
        setTicket(json.data);
      } else {
        toast('Ticket not found', 'error');
        router.push('/support');
      }
    } catch (err) {
      toast('Failed to load ticket', 'error');
    } finally {
      setLoading(false);
    }
  }

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/support/tickets/${params.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: replyMessage.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast('Reply sent', 'success');
      setReplyMessage('');
      loadTicket();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-pulse">
        <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded-md" />
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div className="h-5 w-40 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            <div className="h-5 w-20 bg-slate-200 dark:bg-slate-800 rounded-full" />
          </div>
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="h-16 w-3/4 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
            <div className="h-16 w-3/4 ml-auto bg-blue-100 dark:bg-blue-950/40 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!ticket) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href="/support"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Support Desk
      </Link>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
        {/* Ticket Header */}
        <div className="pb-4 border-b border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold text-blue-600">
              {ticket.ticket_number}
            </span>
            <StatusBadge status={ticket.status} />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {ticket.subject}
          </h1>
          <p className="text-xs text-slate-400">
            Category: {ticket.category} • Created on {formatDate(ticket.created_at)}
          </p>
        </div>

        {/* Conversation Thread */}
        <div className="space-y-4">
          {/* Original Message */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" />
                {ticket.user_name || 'You'} (Original Inquiry)
              </span>
              <span>{formatDate(ticket.created_at)}</span>
            </div>
            <p className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
              {ticket.description}
            </p>
          </div>

          {/* Replies */}
          {ticket.replies?.map((r: any) => {
            const isAdmin = r.sender_type === 'ADMIN';
            return (
              <div
                key={r.id}
                className={`p-4 rounded-2xl text-xs space-y-1 border ${
                  isAdmin
                    ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900 ml-4'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 mr-4'
                }`}
              >
                <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
                  <span
                    className={`font-bold flex items-center gap-1.5 ${
                      isAdmin ? 'text-blue-700 dark:text-blue-300' : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {isAdmin ? <Shield className="w-3.5 h-3.5 text-blue-600" /> : <User className="w-3.5 h-3.5" />}
                    {r.sender_name} {isAdmin ? '(Support Specialist)' : '(You)'}
                  </span>
                  <span>{formatDate(r.created_at)}</span>
                </div>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {r.message}
                </p>
              </div>
            );
          })}
        </div>

        {/* Reply Box */}
        {ticket.status !== 'CLOSED' ? (
          <form onSubmit={handleReply} className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <textarea
              required
              rows={3}
              placeholder="Type your response to support..."
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm disabled:opacity-50 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-3 text-center text-xs text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-xl">
            This support ticket has been resolved and closed.
          </div>
        )}
      </div>
    </div>
  );
}
