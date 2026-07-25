import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { collection, query, where, onSnapshot, getDocs, limit, doc, updateDoc } from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { db, logActivity } from '../lib/firebase';
import { Book, Transaction, Reservation, UserProfile, ActivityLog } from '../types';
import { motion } from 'motion/react';
import { 
  Search, BookOpen, Clock, Sparkles, 
  ArrowRight, LayoutDashboard, Bell, Settings, History, CheckCircle2, Bookmark, Flame, RefreshCw, Loader2, Award, Percent
} from 'lucide-react';
import { BookCard } from '../components/books/BookCard';
import toast from 'react-hot-toast';

interface HomeProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  user: FirebaseUser | null;
  profile: UserProfile | null;
}

export default function Home({ searchQuery, onSearchChange, user, profile }: HomeProps) {
  const navigate = useNavigate();

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  const [activeLoans, setActiveLoans] = useState<(Transaction & { bookTitle?: string; bookCover?: string })[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [reservations, setReservations] = useState<(Reservation & { bookTitle?: string; bookCover?: string })[]>([]);
  const [recentBooks, setRecentBooks] = useState<Book[]>([]);
  const [myActivities, setMyActivities] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRenewing, setIsRenewing] = useState<string | null>(null);

  // 1. Real-time Active Loans for logged-in user
  useEffect(() => {
    if (!user) {
      setActiveLoans([]);
      setIsLoading(false);
      return;
    }

    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid),
      where('status', 'in', ['borrowed', 'pending_return', 'overdue'])
    );

    const unsubLoans = onSnapshot(q, (snapshot) => {
      const loans = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })) as any[];
      // Sort by nearest due date ascending
      loans.sort((a, b) => new Date(a.dueDate || a.expected_return).getTime() - new Date(b.dueDate || b.expected_return).getTime());
      setActiveLoans(loans);
      setIsLoading(false);
    }, (err) => {
      console.error('Active loans sync error:', err);
      setIsLoading(false);
    });

    return () => unsubLoans();
  }, [user]);

  // 2. Fetch All User Transactions for Borrowing Stats computation
  useEffect(() => {
    if (!user) {
      setAllTransactions([]);
      return;
    }

    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid)
    );

    const unsubTx = onSnapshot(q, (snapshot) => {
      const txs = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })) as Transaction[];
      setAllTransactions(txs);
    }, (err) => {
      console.error('All transactions sync error:', err);
    });

    return () => unsubTx();
  }, [user]);

  // 3. Real-time Reservations for logged-in user
  useEffect(() => {
    if (!user) {
      setReservations([]);
      return;
    }

    const q = query(
      collection(db, 'reservations'),
      where('userId', '==', user.uid),
      where('status', 'in', ['pending', 'ready'])
    );

    const unsubRes = onSnapshot(q, (snapshot) => {
      const resList = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })) as any[];
      setReservations(resList);
    }, (err) => {
      console.error('Reservations sync error:', err);
    });

    return () => unsubRes();
  }, [user]);

  // 4. Real-time Catalog Spotlight
  useEffect(() => {
    const q = query(collection(db, 'books'), limit(4));
    const unsubBooks = onSnapshot(q, (snapshot) => {
      const books = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })) as Book[];
      setRecentBooks(books);
    }, (err) => {
      console.error('Spotlight books sync error:', err);
    });

    return () => unsubBooks();
  }, []);

  // 5. User-Scoped Personal Activity Feed (MY LIBRARY ACTIVITY)
  useEffect(() => {
    if (!user) {
      setMyActivities([]);
      return;
    }

    const q = query(
      collection(db, 'activity_logs'),
      where('userId', '==', user.uid),
      limit(10)
    );

    const unsubLogs = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })) as ActivityLog[];
      // Filter out any admin override actions
      const personalLogs = logs.filter(log => {
        const actionLower = log.action.toLowerCase();
        return !actionLower.includes('modified deadline') && !actionLower.includes('admin override');
      });
      setMyActivities(personalLogs.slice(0, 5));
    }, (err) => {
      // Fallback: query user logs by type if userId index is pending
      const fallbackQ = query(
        collection(db, 'activity_logs'),
        where('type', '==', 'user'),
        limit(10)
      );
      getDocs(fallbackQ).then(snap => {
        const logs = snap.docs.map(d => ({ id: d.id, ...d.data() })) as ActivityLog[];
        const filtered = logs.filter(l => l.user?.name === (profile?.name || user.displayName));
        setMyActivities(filtered.slice(0, 5));
      }).catch(e => console.error('Activity fallback error:', e));
    });

    return () => unsubLogs();
  }, [user, profile]);

  // Compute Personal Borrowing Stats
  const stats = useMemo(() => {
    const totalBorrowed = allTransactions.length;
    const returnedTxs = allTransactions.filter(t => t.status === 'returned');
    
    // On-Time Return Rate calculation
    let onTimeCount = 0;
    returnedTxs.forEach(t => {
      if (t.returnDate && t.dueDate) {
        const ret = new Date(t.returnDate).getTime();
        const due = new Date(t.dueDate).getTime();
        if (ret <= due + 24 * 60 * 60 * 1000) {
          onTimeCount++;
        }
      }
    });

    const onTimeRate = returnedTxs.length > 0 ? Math.round((onTimeCount / returnedTxs.length) * 100) : 100;

    return {
      totalBorrowed,
      activeCount: activeLoans.length,
      holdsCount: reservations.length,
      onTimeRate
    };
  }, [allTransactions, activeLoans, reservations]);

  // Quick Loan Renewal Handler
  const handleQuickRenew = async (transactionId: string, currentDueDate?: string) => {
    setIsRenewing(transactionId);
    try {
      const baseDate = currentDueDate ? new Date(currentDueDate) : new Date();
      const validBase = isNaN(baseDate.getTime()) ? new Date() : baseDate;
      const newDueDate = new Date(validBase);
      newDueDate.setDate(newDueDate.getDate() + 14);

      await updateDoc(doc(db, 'transactions', transactionId), {
        dueDate: newDueDate.toISOString()
      });

      await logActivity({
        type: 'user',
        user: { name: profile?.name || user?.displayName || 'Member' },
        action: `Renewed book loan (+14 days)`,
        details: `Transaction ID: ${transactionId}`,
        status: 'SUCCESS'
      });

      toast.success('Loan extended by 14 days!');
    } catch (err) {
      console.error('Renew error:', err);
      toast.error('Failed to extend book loan.');
    } finally {
      setIsRenewing(null);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/catalog');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* ─── 1. Welcome & Search Header ─── */}
      <section className="relative overflow-hidden glass-panel border-white/10 rounded-3xl p-8 sm:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-accent/15 blur-[120px] rounded-full -mr-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-secondary-accent/15 blur-[100px] rounded-full -ml-20 -mb-20 pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center gap-3">
              <span className="px-3.5 py-1.5 rounded-xl bg-primary-accent/20 border border-primary-accent/30 text-[10px] font-black text-primary-accent uppercase tracking-widest flex items-center gap-1.5">
                <Sparkles size={12} className="text-amber-400 fill-amber-400" />
                Library Command Center
              </span>
              {profile?.isPro && (
                <span className="px-3.5 py-1.5 rounded-xl bg-amber-400/20 border border-amber-400/30 text-[10px] font-black text-amber-400 uppercase tracking-widest">
                  Lumina Pro Active
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight font-display">
              Welcome Back, {user ? (profile?.name || user.displayName || 'Member') : 'Reader'}!
            </h1>
            <p className="text-slate-400 text-sm sm:text-base font-medium max-w-2xl leading-relaxed">
              Track your borrowed books, manage return deadlines, renew loans, and explore new physical titles in the archive.
            </p>

            {/* Quick Catalog Search Bar */}
            <form onSubmit={handleSearchSubmit} className="pt-4 max-w-xl flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="text"
                  placeholder="Search books by title, author, ISBN or genre..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl text-xs font-black uppercase tracking-widest text-white placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-primary-accent/20 focus:border-primary-accent/50 transition-all shadow-inner"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3.5 bg-primary-accent text-white font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-primary-accent/90 transition-all shadow-lg shadow-primary-accent/20 flex items-center gap-2 shrink-0"
              >
                Search
                <ArrowRight size={14} />
              </button>
            </form>
          </div>

          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div className="glass-panel border-white/10 rounded-3xl p-6 w-full max-w-xs space-y-4 shadow-xl">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl overflow-hidden border border-white/10 shadow-inner shrink-0">
                  <img
                    src={profile?.photoURL || user?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.name || 'Member')}&background=4F46E5&color=fff`}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black text-primary-accent uppercase tracking-widest truncate">
                    {profile?.role === 'admin' ? 'System Administrator' : 'Archive Member'}
                  </p>
                  <p className="text-sm font-black text-white tracking-tight truncate">{profile?.name || 'Guest User'}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/5 grid grid-cols-2 gap-3 text-center">
                <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                  <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Active Loans</p>
                  <p className="text-xl font-black text-white mt-1">{stats.activeCount}</p>
                </div>
                <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                  <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Total Borrowed</p>
                  <p className="text-xl font-black text-primary-accent mt-1">{stats.totalBorrowed}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 2. My Borrowing Stats Strip ─── */}
      {/* COMPUTED STATS: Small snapshot calculated from user's borrow records */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel border-white/5 rounded-2xl p-5 flex items-center gap-4 shadow-lg">
          <div className="p-3 bg-primary-accent/10 border border-primary-accent/20 rounded-xl text-primary-accent shrink-0">
            <BookOpen size={20} />
          </div>
          <div>
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Books Borrowed</p>
            <p className="text-xl font-black text-white mt-0.5">{stats.totalBorrowed}</p>
          </div>
        </div>

        <div className="glass-panel border-white/5 rounded-2xl p-5 flex items-center gap-4 shadow-lg">
          <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400 shrink-0">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Active Loans</p>
            <p className="text-xl font-black text-white mt-0.5">{stats.activeCount}</p>
          </div>
        </div>

        <div className="glass-panel border-white/5 rounded-2xl p-5 flex items-center gap-4 shadow-lg">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 shrink-0">
            <Bookmark size={20} />
          </div>
          <div>
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Pending Holds</p>
            <p className="text-xl font-black text-white mt-0.5">{stats.holdsCount}</p>
          </div>
        </div>

        <div className="glass-panel border-white/5 rounded-2xl p-5 flex items-center gap-4 shadow-lg">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 shrink-0">
            <Percent size={20} />
          </div>
          <div>
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">On-Time Return</p>
            <p className="text-xl font-black text-emerald-400 mt-0.5">{stats.onTimeRate}%</p>
          </div>
        </div>
      </section>

      {/* ─── 3. Quick Actions Bar ─── */}
      <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
        <Link
          to="/catalog"
          className="glass-panel border-white/5 rounded-2xl p-5 hover:border-primary-accent/40 transition-all group flex flex-col items-center text-center gap-3 shadow-lg"
        >
          <div className="p-3 bg-primary-accent/10 border border-primary-accent/20 rounded-xl text-primary-accent group-hover:scale-110 transition-transform">
            <Search size={20} />
          </div>
          <div>
            <p className="text-xs font-black text-white uppercase tracking-tight">Browse Catalog</p>
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Explore Books</p>
          </div>
        </Link>

        <Link
          to="/dashboard"
          className="glass-panel border-white/5 rounded-2xl p-5 hover:border-cyan-500/40 transition-all group flex flex-col items-center text-center gap-3 shadow-lg"
        >
          <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400 group-hover:scale-110 transition-transform">
            <LayoutDashboard size={20} />
          </div>
          <div>
            <p className="text-xs font-black text-white uppercase tracking-tight">My Loans & Fines</p>
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Dashboard</p>
          </div>
        </Link>

        <Link
          to="/notifications"
          className="glass-panel border-white/5 rounded-2xl p-5 hover:border-amber-500/40 transition-all group flex flex-col items-center text-center gap-3 shadow-lg"
        >
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 group-hover:scale-110 transition-transform">
            <Bell size={20} />
          </div>
          <div>
            <p className="text-xs font-black text-white uppercase tracking-tight">Hold Alerts</p>
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Notifications</p>
          </div>
        </Link>

        <Link
          to="/pro"
          className="glass-panel border-white/5 rounded-2xl p-5 hover:border-purple-500/40 transition-all group flex flex-col items-center text-center gap-3 shadow-lg"
        >
          <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400 group-hover:scale-110 transition-transform">
            <Sparkles size={20} />
          </div>
          <div>
            <p className="text-xs font-black text-white uppercase tracking-tight">Lumina Pro</p>
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Zero Fines</p>
          </div>
        </Link>

        <Link
          to="/settings"
          className="glass-panel border-white/5 rounded-2xl p-5 hover:border-slate-400/40 transition-all group flex flex-col items-center text-center gap-3 shadow-lg col-span-2 sm:col-span-4 lg:col-span-1"
        >
          <div className="p-3 bg-slate-500/10 border border-slate-500/20 rounded-xl text-slate-400 group-hover:scale-110 transition-transform">
            <Settings size={20} />
          </div>
          <div>
            <p className="text-xs font-black text-white uppercase tracking-tight">Settings</p>
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Preferences</p>
          </div>
        </Link>
      </section>

      {/* ─── 4. Due Soon & Quick Renew Card ─── */}
      {/* PHYSICAL LOANS WIDGET: Sorted by nearest due date with Quick Renew action */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary-accent/10 p-2.5 rounded-xl text-primary-accent border border-primary-accent/20">
              <Clock size={20} />
            </div>
            <div>
              <h2 className="text-xl font-black text-white uppercase tracking-tight font-display">
                Due Soon & Quick Renew
              </h2>
              <p className="text-xs text-slate-400 font-medium">Loans sorted by nearest return deadline</p>
            </div>
          </div>
          <Link
            to="/dashboard"
            className="text-xs font-black text-primary-accent hover:text-white uppercase tracking-widest transition-colors flex items-center gap-2"
          >
            Manage in Dashboard →
          </Link>
        </div>

        {activeLoans.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeLoans.map((item) => {
              const rawDueDate = item.dueDate || item.expected_return || '';
              const parsedDate = rawDueDate ? new Date(rawDueDate) : new Date();
              const dueDate = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
              const today = new Date();
              const diffTime = dueDate.getTime() - today.getTime();
              const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              const isOverdue = daysLeft < 0;

              return (
                <div key={item.id} className="glass-panel border-white/5 rounded-3xl p-6 space-y-4 hover:border-white/10 transition-all flex flex-col justify-between">
                  <div className="flex gap-4 min-w-0">
                    <div className="w-16 h-24 rounded-xl overflow-hidden bg-white/5 border border-white/10 shrink-0 shadow-lg">
                      {item.bookCover ? (
                        <img src={item.bookCover} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/20">
                          <BookOpen size={24} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-black text-white uppercase tracking-tight truncate">{item.bookTitle || 'Borrowed Book'}</p>
                      <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-1">Transaction ID: {item.id.slice(0, 8)}</p>

                      <div className="mt-3 flex items-center gap-2">
                        {item.status === 'pending_return' ? (
                          <span className="px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            ⏳ Waiting for Admin Approval
                          </span>
                        ) : (
                          <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${
                            isOverdue 
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                              : daysLeft <= 3 
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          }`}>
                            {isOverdue ? `Overdue by ${Math.abs(daysLeft)}d` : `${daysLeft} days remaining`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-3">
                    <div className="text-[10px] min-w-0">
                      <p className="text-slate-500 font-bold uppercase tracking-widest">Return Due Date</p>
                      <p className="text-white font-black">{dueDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                    </div>

                    {item.status === 'pending_return' ? (
                      <button
                        disabled
                        className="px-4 py-2 bg-amber-500/10 text-amber-400 border border-amber-500/20 font-black uppercase tracking-widest text-[9px] rounded-xl cursor-not-allowed shrink-0"
                      >
                        Return Requested
                      </button>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleQuickRenew(item.id, rawDueDate)}
                          disabled={isRenewing === item.id}
                          className="px-3 py-2 bg-primary-accent/20 hover:bg-primary-accent text-primary-accent hover:text-white border border-primary-accent/30 font-black uppercase tracking-widest text-[9px] rounded-xl transition-all flex items-center gap-1.5 shrink-0"
                        >
                          {isRenewing === item.id ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <RefreshCw size={12} />
                          )}
                          Renew
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="glass-panel border-dashed border-white/10 rounded-3xl p-10 text-center flex flex-col items-center justify-center opacity-60">
            <BookOpen size={40} className="text-slate-500 mb-3" />
            <p className="text-sm font-black text-white uppercase tracking-tight">No Active Loans</p>
            <p className="text-xs text-slate-400 font-medium max-w-sm mt-1 mb-4">You have no physical books currently checked out. Search the catalog to borrow titles.</p>
            <Link
              to="/catalog"
              className="px-6 py-2.5 bg-primary-accent text-white font-black uppercase tracking-widest text-[10px] rounded-xl hover:bg-primary-accent/90 transition-all shadow-lg shadow-primary-accent/20"
            >
              Browse Catalog
            </Link>
          </div>
        )}
      </section>

      {/* ─── 5. Reservation Queue Status ─── */}
      {/* RESERVATIONS WIDGET: Pending hold queue status for physical book reservations */}
      {reservations.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-amber-500/10 p-2.5 rounded-xl text-amber-400 border border-amber-500/20">
                <Bookmark size={20} />
              </div>
              <div>
                <h2 className="text-xl font-black text-white uppercase tracking-tight font-display">
                  Reservation Queue
                </h2>
                <p className="text-xs text-slate-400 font-medium">Pending book holds waiting for copy return</p>
              </div>
            </div>
            <Link
              to="/dashboard"
              className="text-xs font-black text-amber-400 hover:text-white uppercase tracking-widest transition-colors flex items-center gap-2"
            >
              Manage Holds →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reservations.map((res) => (
              <div key={res.id} className="glass-panel border-white/5 rounded-2xl p-5 flex items-center justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-16 rounded-lg overflow-hidden bg-white/5 border border-white/10 shrink-0">
                    {res.bookCover ? (
                      <img src={res.bookCover} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/20">
                        <BookOpen size={18} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-white uppercase tracking-tight truncate">{res.bookTitle || 'Reserved Title'}</p>
                    <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                      Reserved on: {new Date(res.reservationDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  {res.status === 'ready' ? (
                    <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-black uppercase tracking-widest rounded-lg">
                      📦 Ready for Pickup
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-black uppercase tracking-widest rounded-lg">
                      {res.isPro ? 'Pro Priority Hold' : 'Standard Hold'}
                    </span>
                  )}
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                    {res.status === 'ready' ? 'Claim at Library Desk' : 'In Queue'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ─── 6. MY LIBRARY ACTIVITY (User-Scoped Only) ─── */}
      {/* REPLACED SECTION: Strictly filtered by logged in user_id. No admin overrides or other users' data */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-purple-500/10 p-2.5 rounded-xl text-purple-400 border border-purple-500/20">
              <History size={20} />
            </div>
            <div>
              <h2 className="text-xl font-black text-white uppercase tracking-tight font-display">
                MY LIBRARY ACTIVITY
              </h2>
              <p className="text-xs text-slate-400 font-medium">Your personal loan events and reservation history</p>
            </div>
          </div>
        </div>

        {myActivities.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myActivities.map((log) => (
              <div key={log.id} className="glass-panel border-white/5 rounded-2xl p-5 flex items-center justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-primary-accent shrink-0">
                    <CheckCircle2 size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-white uppercase tracking-tight truncate">{log.action}</p>
                    <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5 truncate">{log.details}</p>
                  </div>
                </div>
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest shrink-0">
                  {new Date(log.timestamp).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center glass-panel border-white/5 rounded-2xl">
            <p className="text-slate-500 font-bold text-xs uppercase tracking-widest">No personal library activity recorded yet.</p>
          </div>
        )}
      </section>

      {/* ─── 7. Catalog Spotlight ─── */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-secondary-accent/10 p-2.5 rounded-xl text-secondary-accent border border-secondary-accent/20">
              <BookOpen size={20} />
            </div>
            <div>
              <h2 className="text-xl font-black text-white uppercase tracking-tight font-display">
                Catalog Spotlight
              </h2>
              <p className="text-xs text-slate-400 font-medium">Explore available books in the Luminia repository</p>
            </div>
          </div>
          <Link
            to="/catalog"
            className="text-xs font-black text-secondary-accent hover:text-white uppercase tracking-widest transition-colors flex items-center gap-2"
          >
            Explore Full Catalog →
          </Link>
        </div>

        {recentBooks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <div className="p-8 text-center glass-panel border-white/5 rounded-2xl">
            <p className="text-slate-500 font-bold text-xs uppercase tracking-widest">No books found in catalog spotlight.</p>
          </div>
        )}
      </section>
    </div>
  );
}
