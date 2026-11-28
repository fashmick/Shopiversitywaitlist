import React, { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  LogOut,
  MessageSquareText,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { auth, googleProvider, PRIMARY_ADMIN_EMAIL } from '../lib/firebase';
import {
  deleteWaitlistRegistration,
  exportWaitlistCsv,
  exportWaitlistExcel,
  formatDateTime,
  subscribeWaitlistRegistrations,
  WAITLIST_USER_TYPES,
  type WaitlistEntry,
  type WaitlistUserType,
} from '../lib/waitlist';
import { ShopiversityLogo } from './ShopiversityLogo';

interface AdminDashboardProps {
  onBackToWaitlist: () => void;
}

type FilterOption = 'All' | WaitlistUserType;

export function AdminDashboard({ onBackToWaitlist }: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [entries, setEntries] = useState<WaitlistEntry[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<FilterOption>('All');
  const [selectedFeatureEntry, setSelectedFeatureEntry] = useState<WaitlistEntry | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setUser(null);
        setAuthReady(true);
        setIsAuthorizedAdmin(false);
        setAuthChecking(false);
        return;
      }

      const isAllowedAdmin =
        nextUser.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() &&
        nextUser.emailVerified;

      if (!isAllowedAdmin) {
        setIsAuthorizedAdmin(false);
        setUser(null);
        setAuthReady(true);
        setAuthChecking(false);
        setAuthError(
          'Access denied. Only admin directives can sign in to the Admin Dashboard.'
        );
        await signOut(auth).catch(() => undefined);
        return;
      }

      setAuthError(null);
      setUser(nextUser);
      setAuthReady(true);
      setIsAuthorizedAdmin(true);
      setAuthChecking(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) {
      setEntries([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    setDataError(null);

    const unsubscribe = subscribeWaitlistRegistrations(
      (list) => {
        setEntries(list);
        setDataLoading(false);
      },
      (error) => {
        setDataError(error.message || 'Unable to load waitlist registrations.');
        setDataLoading(false);
      }
    );

    return () => unsubscribe();
  }, [authReady, isAuthorizedAdmin]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const signedInUser = result.user;
      const isAllowed =
        signedInUser.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() &&
        signedInUser.emailVerified;

      if (!isAllowed) {
        setAuthError(
          'Access denied. Only admin directives can sign in to the Admin Dashboard.'
        );
        await signOut(auth).catch(() => undefined);
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        const currentHost =
          typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `This domain (${currentHost}) is not yet in your Firebase Authorized Domains list. Add "${currentHost}" under Firebase Console → Authentication → Settings → Authorized domains, then try signing in again.`
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Google sign-in popup was closed before completing sign-in.');
      } else {
        const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
        setAuthError(msg);
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteWaitlistRegistration(id);
      setConfirmDeleteId(null);
    } catch {
      setDataError('Failed to remove registration. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const counts = useMemo(() => {
    let buyers = 0;
    let sellers = 0;
    let both = 0;
    let logistics = 0;
    for (const item of entries) {
      if (item.userType === 'Buyer') buyers += 1;
      else if (item.userType === 'Seller/Vendor') sellers += 1;
      else if (item.userType === 'Both Buyer and Seller') both += 1;
      else if (item.userType === 'Logistics') logistics += 1;
    }
    return {
      total: entries.length,
      buyers,
      sellers,
      both,
      logistics,
    };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (roleFilter !== 'All' && item.userType !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.schoolName.toLowerCase().includes(q) ||
        item.whatsappNumber.toLowerCase().includes(q)
      );
    });
  }, [entries, roleFilter, searchQuery]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract for Admin Dashboard */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBackToWaitlist}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] rounded-lg cursor-pointer"
              aria-label="Back to Shopiversity Waitlist"
            >
              <ShopiversityLogo />
            </button>
            <span className="hidden sm:inline text-slate-300" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline text-sm font-medium text-slate-600 truncate">
              Admin Dashboard · Waitlist Management
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBackToWaitlist}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Waitlist Page</span>
            </button>
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {authChecking ? (
          <div className="max-w-md mx-auto mt-16 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#FF6B00] mx-auto" />
            <p className="mt-3 text-sm font-medium text-slate-700">Verifying admin session...</p>
          </div>
        ) : !user ? (
          <div className="max-w-md mx-auto mt-12 rounded-2xl border border-slate-200 bg-white p-8">
            <div className="w-11 h-11 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-[#FF6B00] mb-5">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              Shopiversity Admin Sign-In
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Sign in with your authorized Shopiversity Google account to view waitlist
              registrations, filter campus demand, and export records.
            </p>
            {authError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                {authError}
              </div>
            )}
            <button
              type="button"
              onClick={handleSignIn}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white hover:bg-[#E55A00] transition-colors cursor-pointer"
            >
              <span>Sign in with Google</span>
            </button>
          </div>
        ) : !isAuthorizedAdmin ? (
          <div className="max-w-md mx-auto mt-12 rounded-2xl border border-slate-200 bg-white p-8">
            <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600 mb-5">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900">Admin Access Required</h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Access denied. Only admin directives can sign in to the Shopiversity Admin Dashboard.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Switch Account
              </button>
              <button
                type="button"
                onClick={onBackToWaitlist}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Return to Waitlist
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Section Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#FF6B00]">Waitlist Management</p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
                  Early Access Registrations
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Signed in as <span className="font-medium text-slate-800">{user.email}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={filteredEntries.length === 0}
                  onClick={() => exportWaitlistCsv(filteredEntries)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-slate-500" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  disabled={filteredEntries.length === 0}
                  onClick={() => exportWaitlistExcel(filteredEntries)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#E55A00] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Export Excel</span>
                </button>
              </div>
            </div>

            {/* 5-column KPI strip (flat hairline borders, tabular numerals) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">Total Waitlist</p>
                <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {counts.total}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">Buyers</p>
                <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {counts.buyers}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">Sellers / Vendors</p>
                <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#FF6B00] tabular-nums">
                  {counts.sellers}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">Both Buyer &amp; Seller</p>
                <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {counts.both}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 col-span-2 sm:col-span-1">
                <p className="text-xs font-medium text-slate-500">Logistics</p>
                <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {counts.logistics}
                </p>
              </div>
            </div>

            {/* Search & Segmented Filter Bar */}
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, school, or WhatsApp..."
                    aria-label="Search waitlist by name or school"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/20"
                  />
                </div>

                <div
                  role="group"
                  aria-label="Filter registrations by user type"
                  className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
                >
                  {(['All', ...WAITLIST_USER_TYPES] as FilterOption[]).map((opt) => {
                    const active = roleFilter === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setRoleFilter(opt)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {dataError && (
                <div className="p-4 bg-red-50 border-b border-red-200 text-sm text-red-800">
                  {dataError}
                </div>
              )}

              {dataLoading ? (
                <div className="p-6 space-y-3">
                  {[1, 2, 3, 4].map((row) => (
                    <div
                      key={row}
                      className="h-11 rounded-lg bg-slate-100 animate-pulse"
                    />
                  ))}
                </div>
              ) : filteredEntries.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="font-display text-base font-semibold text-slate-900">
                    {entries.length === 0
                      ? 'No waitlist registrations yet'
                      : 'No registrations match your current filter'}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {entries.length === 0
                      ? 'Submitted student and vendor registrations will appear here in real time.'
                      : 'Try clearing your search term or switching the user type filter.'}
                  </p>
                  {entries.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setRoleFilter('All');
                      }}
                      className="mt-4 inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Desktop High-Density Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                          <th className="py-3 px-4">Full Name</th>
                          <th className="py-3 px-4">School / Institution</th>
                          <th className="py-3 px-4">WhatsApp Number</th>
                          <th className="py-3 px-4">User Type</th>
                          <th className="py-3 px-4">Suggested Features</th>
                          <th className="py-3 px-4">Registered</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredEntries.map((entry) => (
                          <tr
                            key={entry.id}
                            className="hover:bg-slate-50/80 transition-colors align-top"
                          >
                            <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                              {entry.fullName}
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 max-w-[220px]">
                              {entry.schoolName}
                            </td>
                            <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                              <a
                                href={`https://wa.me/${entry.whatsappNumber.replace(/\D/g, '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 hover:text-[#FF6B00] transition-colors"
                              >
                                <span>{entry.whatsappNumber}</span>
                                <ExternalLink className="w-3 h-3 text-slate-400" />
                              </a>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`text-xs font-medium ${
                                  entry.userType === 'Seller/Vendor'
                                    ? 'text-[#FF6B00]'
                                    : entry.userType === 'Both Buyer and Seller'
                                      ? 'text-slate-900'
                                      : 'text-slate-600'
                                }`}
                              >
                                {entry.userType}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 max-w-[280px]">
                              {entry.suggestedFeatures ? (
                                <div className="space-y-1">
                                  <p className="line-clamp-2 text-xs leading-relaxed">
                                    {entry.suggestedFeatures}
                                  </p>
                                  {entry.suggestedFeatures.length > 75 && (
                                    <button
                                      type="button"
                                      onClick={() => setSelectedFeatureEntry(entry)}
                                      className="text-xs font-medium text-[#FF6B00] hover:underline cursor-pointer"
                                    >
                                      Read full note
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                              {formatDateTime(entry.createdAt)}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              {confirmDeleteId === entry.id ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={deletingId === entry.id}
                                    onClick={() => handleDelete(entry.id)}
                                    className="px-2.5 py-1 rounded-lg bg-red-600 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                                  >
                                    {deletingId === entry.id ? 'Removing...' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(entry.id)}
                                  aria-label={`Remove ${entry.fullName}`}
                                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Stacked Cards */}
                  <div className="md:hidden divide-y divide-slate-200">
                    {filteredEntries.map((entry) => (
                      <div key={entry.id} className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-slate-900">{entry.fullName}</h3>
                            <p className="text-xs text-slate-600 mt-0.5">{entry.schoolName}</p>
                          </div>
                          <span className="text-xs font-medium text-[#FF6B00] shrink-0">
                            {entry.userType}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                          <a
                            href={`https://wa.me/${entry.whatsappNumber.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono tabular-nums text-slate-800 underline underline-offset-2"
                          >
                            {entry.whatsappNumber}
                          </a>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-slate-500">
                            {formatDateTime(entry.createdAt)}
                          </span>
                        </div>

                        {entry.suggestedFeatures && (
                          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-700 leading-relaxed">
                            {entry.suggestedFeatures}
                          </div>
                        )}

                        <div className="pt-1 flex justify-end">
                          {confirmDeleteId === entry.id ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={deletingId === entry.id}
                                onClick={() => handleDelete(entry.id)}
                                className="px-3 py-1.5 rounded-lg bg-red-600 text-xs font-medium text-white"
                              >
                                {deletingId === entry.id ? 'Removing...' : 'Confirm Remove'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(entry.id)}
                              className="text-xs text-slate-500 hover:text-red-600"
                            >
                              Remove entry
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-500 flex items-center justify-between">
                <span className="tabular-nums">
                  Showing {filteredEntries.length} of {entries.length} registrations
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Feature Note Detail Modal */}
      {selectedFeatureEntry && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="feature-modal-title"
        >
          <div className="max-w-lg w-full rounded-2xl bg-white border border-slate-200 p-6 shadow-lg space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <MessageSquareText className="w-5 h-5 text-[#FF6B00]" />
                <div>
                  <h2 id="feature-modal-title" className="font-display text-base font-bold text-slate-900">
                    {selectedFeatureEntry.fullName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {selectedFeatureEntry.schoolName} · {selectedFeatureEntry.userType}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFeatureEntry(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {selectedFeatureEntry.suggestedFeatures}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedFeatureEntry(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
