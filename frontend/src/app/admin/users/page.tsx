'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  Filter,
  Shield,
  Eye,
  Ban,
  CheckCircle,
  ExternalLink,
} from 'lucide-react';
import { formatINR, formatDate, maskMobile, DEFAULT_AVATAR } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';

export default function AdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [accountStatus, setAccountStatus] = useState('');

  useEffect(() => {
    loadUsers();
  }, [page, accountStatus]);

  async function loadUsers() {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      q.set('page', String(page));
      q.set('limit', '15');
      if (search) q.set('search', search);
      if (accountStatus) q.set('accountStatus', accountStatus);

      const res = await fetch(`/api/admin/users?${q.toString()}`);
      const json = await res.json();
      if (json.success) {
        setUsers(json.data);
        setTotal(json.meta?.total || json.data.length);
      }
    } catch (err) {
      console.error('Failed to load users', err);
    } finally {
      setLoading(false);
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadUsers();
  };

  const handleToggleStatus = async (user: any) => {
    const nextStatus = user.account_status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const reason = prompt(`Enter internal note/reason to mark user ${user.name} as ${nextStatus}:`);
    if (reason === null) return;

    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountStatus: nextStatus, note: reason }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast(`User ${user.name} status updated to ${nextStatus}`, 'success');
      loadUsers();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Registered Users Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Full user directory with balances, KYC verification states, and administrative account controls
          </p>
        </div>

        <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 self-start sm:self-auto">
          {total} Total Users Listed
        </span>
      </div>

      {/* Filter and Search Toolbar */}
      <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by name, mobile, email, or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>


        <select
          value={accountStatus}
          onChange={(e) => {
            setAccountStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
        >
          <option value="">All Account Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>

        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold"
        >
          Filter Users
        </button>
      </form>

      {/* Users Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading user accounts...</div>
        ) : users.length > 0 ? (
          <>
            {/* Mobile View: High-Density User Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <div key={u.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={u.avatar_url || DEFAULT_AVATAR}
                        alt={u.name}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_AVATAR;
                        }}
                        className="w-9 h-9 rounded-xl aspect-square object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0 bg-blue-600"
                      />
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{u.name}</h3>
                        <p className="text-[11px] font-mono text-slate-400">{maskMobile(u.mobile)}</p>
                        {u.email && <p className="text-[10px] text-slate-400">{u.email}</p>}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge status={u.account_status} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Available Bal</span>
                      <span className="font-black text-slate-900 dark:text-white text-sm">
                        {formatINR(u.available_balance)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Total Deposited</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                        {formatINR(u.total_deposited)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-mono text-blue-600 font-semibold text-[11px]">
                      Ref: {u.referral_code} ({u.order_count || 0} orders)
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 font-semibold text-xs hover:bg-blue-100"
                      >
                        Dossier
                      </Link>
                      <button
                        onClick={() => handleToggleStatus(u)}
                        className={`p-1.5 rounded-lg ${
                          u.account_status === 'ACTIVE'
                            ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50'
                            : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50'
                        }`}
                        title={u.account_status === 'ACTIVE' ? 'Suspend Account' : 'Reactivate Account'}
                      >
                        <Ban className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop View: Full Responsive Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Mobile</th>
                    <th className="py-3 px-4">Referral Code</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Available Bal</th>
                    <th className="py-3 px-4 text-right">Total Deposited</th>
                    <th className="py-3 px-4 text-center">Orders</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={u.avatar_url || DEFAULT_AVATAR}
                            alt={u.name}
                            onError={(e) => {
                              e.currentTarget.src = DEFAULT_AVATAR;
                            }}
                            className="w-8 h-8 rounded-xl aspect-square object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0 bg-blue-600"
                          />
                          <div>
                            {u.name}
                            {u.email && <p className="text-[10px] text-slate-400 font-normal">{u.email}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500">
                        {maskMobile(u.mobile)}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-blue-600">
                        {u.referral_code}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={u.account_status} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-slate-900 dark:text-white">
                        {formatINR(u.available_balance)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-600">
                        {formatINR(u.total_deposited)}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-700 dark:text-slate-300">
                        {u.order_count}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/users/${u.id}`}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 font-semibold text-[11px] hover:bg-blue-100"
                          >
                            Dossier
                          </Link>
                          <button
                            onClick={() => handleToggleStatus(u)}
                            className={`p-1 rounded-lg ${
                              u.account_status === 'ACTIVE'
                                ? 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950'
                                : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950'
                            }`}
                            title={u.account_status === 'ACTIVE' ? 'Suspend Account' : 'Reactivate Account'}
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="py-12 text-center text-xs text-slate-400">
            No users found matching current filters.
          </div>
        )}
      </div>
    </div>
  );
}
