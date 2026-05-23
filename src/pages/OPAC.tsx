import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, doc, updateDoc, where, getDocs, getDoc, query } from 'firebase/firestore';
import { signInWithPopup, GoogleAuthProvider, User as FirebaseUser } from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Book } from '../types';
import { BookCard } from '../components/books/BookCard';
import { Search, Loader2, Library, BookX, LogIn, Zap, Shield, Sparkles, RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Modal } from '../components/ui/Modal';
import { useBookSearch } from '../hooks/useBookSearch';
import toast from 'react-hot-toast';

const SAMPLE_BOOKS = [
  {
    isbn: '978-0141439518',
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    genre: 'Classic',
    totalCopies: 5,
    availableCopies: 3,
    description: 'A classic novel of manners.',
    coverUrl: 'https://picsum.photos/seed/pride/400/600'
  },
  {
    isbn: '978-0743273565',
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    genre: 'Fiction',
    totalCopies: 3,
    availableCopies: 0,
    description: 'A story of wealth and love in the 1920s.',
    coverUrl: 'https://picsum.photos/seed/gatsby/400/600'
  },
  {
    isbn: '978-0451524935',
    title: '1984',
    author: 'George Orwell',
    genre: 'Dystopian',
    totalCopies: 10,
    availableCopies: 7,
    description: 'A chilling prophecy about the future.',
    coverUrl: 'https://picsum.photos/seed/1984/400/600'
  },
  {
    isbn: '978-0316769174',
    title: 'The Catcher in the Rye',
    author: 'J.D. Salinger',
    genre: 'Fiction',
    totalCopies: 4,
    availableCopies: 4,
    description: 'A story of teenage rebellion.',
    coverUrl: 'https://picsum.photos/seed/catcher/400/600'
  }
];

export default function OPAC({ searchQuery: globalSearch, onSearchChange: setGlobalSearch, user }: { 
  searchQuery: string, 
  onSearchChange: (val: string) => void, 
  user: FirebaseUser | null 
}) {
  const navigate = useNavigate();
  
  const { 
    books, 
    isLoading, 
    hasMore, 
    totalCount,
    search, 
    loadMore,
    suggestions,
    clearSearch
  } = useBookSearch(12);
  
  const [isSeeding, setIsSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [localSearch, setLocalSearch] = useState(globalSearch);
  const [filters, setFilters] = useState<{ genre?: string; author?: string; availability?: 'available' | 'unavailable' | 'all' }>({});

  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: React.ReactNode;
    type: 'default' | 'danger' | 'warning' | 'success';
    onConfirm?: () => void;
    confirmLabel?: string;
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'default'
  });

  // Perform search when globalSearch or filters change
  useEffect(() => {
    if (globalSearch !== localSearch) {
      setLocalSearch(globalSearch);
    }
    // Catalog is only visible/searchable to authenticated users
    if (user) {
      search(globalSearch, filters);
    }
  }, [globalSearch, filters, user, search]);

  const handleSearchChange = (value: string) => {
    setLocalSearch(value);
    setShowSuggestions(true);
    
    // Update global search state
    if (setGlobalSearch) {
      setGlobalSearch(value);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    search(localSearch, filters);
  };

  const handleSuggestionClick = (suggestion: string) => {
    const cleanSuggestion = suggestion.replace(' (Author)', '');
    setLocalSearch(cleanSuggestion);
    setShowSuggestions(false);
    if (setGlobalSearch) {
      setGlobalSearch(cleanSuggestion);
    }
    search(cleanSuggestion, filters);
  };

  const handleFilterChange = (key: string, value: string) => {
    const newFilters = { ...filters, [key]: value === 'all' ? undefined : value };
    setFilters(newFilters);
  };

  const clearAllFilters = () => {
    setFilters({});
  };

  const handleClearSearch = () => {
    setLocalSearch('');
    if (setGlobalSearch) {
      setGlobalSearch('');
    }
    clearSearch();
  };

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      toast.success('Successfully logged in!');
    } catch (err: any) {
      console.error('Login failed:', err);
      const errorMessage = err?.message || JSON.stringify(err);
      setModalConfig({
        isOpen: true,
        title: 'Login Failed',
        message: (
          <div className="space-y-4">
            <p>{errorMessage}</p>
            <div className="bg-slate-50 p-4 rounded-xl text-xs font-mono border border-slate-200">
              Tip: Check if your domain is authorized in Firebase Console → Authentication → Settings.
            </div>
          </div>
        ),
        type: 'danger'
      });
    }
  };

  const seedData = async () => {
    if (!user) {
      toast.error('You must be logged in as an admin to seed data.');
      return;
    }
    setIsSeeding(true);
    try {
      const booksCol = collection(db, 'books');
      for (const book of SAMPLE_BOOKS) {
        await addDoc(booksCol, book);
      }
      toast.success('Sample books added to the catalog!');
      // Refresh search
      search(localSearch, filters);
    } catch (err) {
      console.error('Error seeding data:', err);
      try {
        handleFirestoreError(err, OperationType.WRITE, 'books');
      } catch (e: any) {
        toast.error(`Failed to seed data: ${e.message}`);
      }
    } finally {
      setIsSeeding(false);
    }
  };

  const handleBorrowOrReserve = async (bookId: string) => {
    if (!user) {
      toast.error('Please sign in to borrow or reserve books.');
      return;
    }

    // 1. Fetch User Profile and Current Loan Count
    let isPro = false;
    let loanCount = 0;
    try {
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      if (userSnap.exists()) {
        isPro = userSnap.data().isPro || false;
      }

      const q = query(
        collection(db, 'transactions'),
        where('userId', '==', user.uid),
        where('status', 'in', ['borrowed', 'overdue'])
      );
      const transSnap = await getDocs(q);
      loanCount = transSnap.size;
    } catch (err) {
      console.error('Initial checks failed:', err);
      toast.error('Failed to verify borrowing eligibility.');
      return;
    }

    // 2. Enforce Limit
    if (!isPro && loanCount >= 5) {
      setModalConfig({
        isOpen: true,
        title: 'Borrowing Limit Reached',
        message: (
          <div className="space-y-4">
            <p>You have reached your limit of <span className="font-bold text-slate-900">5 books</span>. Please return a book or upgrade to Lumina Pro for unlimited borrowing!</p>
            <div className="bg-indigo-600 p-4 rounded-xl text-white">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={20} className="text-amber-300" />
                <span className="font-bold">Lumina Pro Advantage</span>
              </div>
              <ul className="text-xs space-y-1 text-indigo-100">
                <li>• No borrowing limits</li>
                <li>• Extended 30-day due dates</li>
                <li>• Zero overdue fines</li>
              </ul>
            </div>
          </div>
        ),
        type: 'warning',
        confirmLabel: 'Upgrade Home',
        onConfirm: () => navigate('/pro') 
      });
      return;
    }

    const book = books.find(b => b.id === bookId);
    if (!book) {
      console.error('Book not found in state:', bookId);
      return;
    }

    try {
      if (book.availableCopies > 0) {
        // Borrow logic
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 14); // 2 weeks

        // Fetch actual member name before creating transaction
        const userSnap = await getDoc(doc(db, 'users', user.uid));
        const realName = userSnap.exists() ? (userSnap.data().name || userSnap.data().displayName || user.displayName) : user.displayName;

        const transactionData = {
          userId: user.uid,
          userName: realName || 'Member',
          userEmail: user.email || '',
          bookId: book.id,
          bookTitle: book.title,
          bookCover: book.coverUrl || '',
          borrowed_at: new Date().toISOString(), // Precision timestamp
          expected_return: dueDate.toISOString(), // Return date
          returned_at: null, // Scanned back later
          issueDate: new Date().toISOString(), // Fallback
          dueDate: dueDate.toISOString(), // Fallback
          fineAmount: 0,
          status: 'borrowed'
        };

        await addDoc(collection(db, 'transactions'), transactionData);

        await updateDoc(doc(db, 'books', book.id), {
          availableCopies: book.availableCopies - 1
        });
        
        toast.success(`Successfully borrowed "${book.title}"!`);
        // Refresh local book count
        search(localSearch, filters);
      } else {
        // Reserve logic
        const reservationData = {
          userId: user.uid,
          bookId: book.id,
          bookTitle: book.title,
          bookCover: book.coverUrl || '',
          reservationDate: new Date().toISOString(),
          status: 'pending',
          isPro: isPro
        };

        await addDoc(collection(db, 'reservations'), reservationData);
        
        toast('Book reserved. You will be notified when it is available.', {
          icon: 'ℹ️',
          className: 'text-indigo-600',
        });
      }
    } catch (err) {
      console.error('Action failed with error:', err);
      toast.error('Failed to process request.');
    }
  };

  return (
    <div className="min-h-screen bg-bg-dark selection:bg-primary-accent/30">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!user ? (
          <div className="py-20 space-y-32">
            {/* Hero Section */}
            <div className="flex flex-col items-center text-center px-4 relative overflow-hidden">
              {/* Decorative blobs */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary-accent/10 rounded-full blur-[120px] -z-10 animate-pulse"></div>
              <div className="absolute top-40 left-1/4 w-[300px] h-[300px] bg-secondary-accent/10 rounded-full blur-[80px] -z-10"></div>
              
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white/5 backdrop-blur-3xl p-5 rounded-[2rem] mb-10 border border-white/10 shadow-2xl"
              >
                <Library size={56} className="text-primary-accent" />
              </motion.div>
              
              <motion.h2 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tighter leading-tight uppercase"
              >
                EXPLORE YOUR <span className="text-primary-accent">KNOWLEDGE UNIVERSE</span>
              </motion.h2>
              
              <motion.p 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-xl text-slate-400 max-w-2xl mb-12 leading-relaxed font-medium"
              >
                The ultimate gateway to millions of titles, academic resources, and literary treasures. 
                Experience Luminia Library — where tradition meets high-performance management.
              </motion.p>
              
              <motion.button 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                whileHover={{ scale: 1.05, boxShadow: "0 0 30px rgba(79, 70, 229, 0.4)" }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate('/login')}
                className="inline-flex items-center px-10 py-5 rounded-2xl text-base font-black uppercase tracking-[0.2em] text-white bg-primary-accent shadow-xl shadow-primary-accent/20 transition-all group"
              >
                <LogIn className="mr-3 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                Access the Library
              </motion.button>
            </div>

            {/* Feature Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 px-4">
              {[
                {
                  icon: <Zap className="text-secondary-accent" />,
                  title: "Live Updates",
                  desc: "Real-time resource allocation. Reserve books and get notified the millisecond they are returned."
                },
                {
                  icon: <Shield size={24} className="text-primary-accent" />,
                  title: "Lumina Security",
                  desc: "Military-grade access controls. Your borrowing history and personal data are fully protected."
                },
                {
                  icon: <Sparkles className="text-amber-400" />,
                  title: "AI Catalog",
                  desc: "Search the catalog with lightening speed using our optimized indexing and AI-driven categories."
                }
              ].map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="glass-panel p-10 rounded-[2.5rem] hover:bg-white/10 transition-all cursor-default"
                >
                  <div className="bg-white/5 w-16 h-16 rounded-2xl flex items-center justify-center mb-8 border border-white/5 shadow-inner">
                    {feature.icon}
                  </div>
                  <h3 className="text-2xl font-black text-white mb-4 tracking-tight uppercase">{feature.title}</h3>
                  <p className="text-slate-400 leading-relaxed font-medium">{feature.desc}</p>
                </motion.div>
              ))}
            </div>

            {/* Stats Section */}
            <div className="bg-gradient-to-r from-primary-accent/10 via-secondary-accent/10 to-primary-accent/10 backdrop-blur-3xl rounded-[2rem] sm:rounded-[3.5rem] p-10 sm:p-16 border border-white/5 mx-4 flex flex-col md:flex-row items-center justify-around gap-12 shadow-2xl relative overflow-hidden">
              <div className="absolute inset-0 bg-primary-accent/5 animate-pulse"></div>
              <div className="text-center relative z-10">
                <p className="text-4xl sm:text-5xl font-black text-white mb-2 tracking-tighter">5,000+</p>
                <p className="text-primary-accent font-black uppercase tracking-[0.3em] text-[9px] sm:text-[10px]">TOTAL BOOKS</p>
              </div>
              <div className="text-center relative z-10">
                <p className="text-4xl sm:text-5xl font-black text-white mb-2 tracking-tighter">1,200+</p>
                <p className="text-secondary-accent font-black uppercase tracking-[0.3em] text-[9px] sm:text-[10px]">ACTIVE MEMBERS</p>
              </div>
              <div className="text-center relative z-10">
                <p className="text-4xl sm:text-5xl font-black text-white mb-2 tracking-tighter">99.9%</p>
                <p className="text-emerald-400 font-black uppercase tracking-[0.3em] text-[9px] sm:text-[10px]">SYSTEM UPTIME</p>
              </div>
            </div>
          </div>
        ) : isLoading && books.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-40">
            <div className="relative">
              <div className="absolute inset-0 bg-primary-accent/20 blur-2xl animate-pulse rounded-full"></div>
              <Loader2 className="h-12 w-12 text-primary-accent animate-spin relative z-10" />
            </div>
            <p className="text-slate-500 font-black uppercase tracking-[0.3em] text-[10px] mt-8 animate-pulse">
              Searching Library Catalog...
            </p>
          </div>
        ) : error ? (
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-[2rem] p-10 text-center backdrop-blur-xl">
            <p className="text-rose-400 font-black tracking-tight">{error}</p>
            <button 
              onClick={() => search(localSearch, filters)}
              className="mt-4 px-6 py-2 bg-primary-accent/20 rounded-xl text-[10px] font-black uppercase tracking-widest text-primary-accent"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="pt-8">
            {/* Search Bar with Suggestions */}
            <div className="mb-10 relative">
              <form onSubmit={handleSearchSubmit} className="relative">
                <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                  <Search size={18} className="text-slate-500" />
                </div>
                <input
                  type="text"
                  value={localSearch}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 250)}
                  placeholder="Search by title, author, genre, or ISBN..."
                  className="w-full pl-12 pr-32 py-5 bg-white/5 border border-white/10 rounded-2xl focus:bg-white/10 focus:border-primary-accent/40 outline-none transition-all text-white font-medium placeholder:text-slate-600"
                />
                <div className="absolute inset-y-0 right-0 flex items-center gap-2 pr-3">
                  {localSearch && (
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      className="p-2 text-slate-500 hover:text-white transition-colors"
                    >
                      <X size={16} />
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-5 py-2 bg-primary-accent rounded-xl text-[9px] font-black uppercase tracking-widest text-white hover:bg-primary-accent/90 transition-all"
                  >
                    Search
                  </button>
                </div>
              </form>

              {/* Search Suggestions Dropdown */}
              <AnimatePresence>
                {showSuggestions && suggestions.length > 0 && localSearch.length >= 2 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full left-0 right-0 mt-2 bg-[#12121a]/95 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden z-50 shadow-2xl"
                  >
                    {suggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSuggestionClick(suggestion)}
                        className="w-full px-5 py-3 text-left hover:bg-white/5 transition-colors flex items-center gap-3 border-b border-white/5 last:border-0"
                      >
                        <Search size={14} className="text-slate-500" />
                        <span className="text-white text-sm">{suggestion}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Search Stats & Filters */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col">
                <h2 className="text-3xl font-black text-white tracking-tight uppercase">Library Catalog</h2>
                <p className="text-slate-500 font-black uppercase tracking-[0.2em] text-[10px] mt-1">
                  Found <span className="text-primary-accent font-black tracking-widest">{totalCount}</span> Results
                  {localSearch && ` for "${localSearch}"`}
                </p>
              </div>
              
              <div className="flex flex-wrap gap-3">
                {/* Genre Filter */}
                <select
                  onChange={(e) => handleFilterChange('genre', e.target.value)}
                  value={filters.genre || 'all'}
                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest text-white outline-none focus:border-primary-accent"
                >
                  <option value="all">All Genres</option>
                  <option value="fiction">Fiction</option>
                  <option value="non-fiction">Non-Fiction</option>
                  <option value="classic">Classic</option>
                  <option value="dystopian">Dystopian</option>
                  <option value="fantasy">Fantasy</option>
                </select>

                {/* Availability Filter */}
                <select
                  onChange={(e) => handleFilterChange('availability', e.target.value)}
                  value={filters.availability || 'all'}
                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest text-white outline-none focus:border-primary-accent"
                >
                  <option value="all">All Copies</option>
                  <option value="available">Available Now</option>
                  <option value="unavailable">Currently Unavailable</option>
                </select>

                {(filters.genre || filters.availability) && (
                  <button
                    onClick={clearAllFilters}
                    className="px-4 py-2 bg-rose-500/20 border border-rose-500/30 rounded-xl text-[9px] font-black uppercase tracking-widest text-rose-400 hover:bg-rose-500/30 transition-all"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>

            {/* Book Grid */}
            <AnimatePresence mode="popLayout">
              {books.length > 0 ? (
                <div className="flex flex-col items-center gap-12 w-full">
                  <motion.div 
                    layout
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full"
                  >
                    {books.map((book) => (
                      <BookCard 
                        key={book.id} 
                        book={book} 
                        onReserve={handleBorrowOrReserve}
                      />
                    ))}
                  </motion.div>
                  
                  {hasMore && (
                    <button 
                      onClick={loadMore}
                      disabled={isLoading}
                      className="px-10 py-5 bg-white/5 text-white/85 hover:text-white rounded-3xl font-black uppercase tracking-[0.25em] text-[10px] hover:bg-white/10 transition-all border border-white/5 hover:scale-102 active:scale-98 shadow-xl shadow-black/10 flex items-center gap-3 disabled:opacity-50"
                    >
                      {isLoading ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                      Load More Titles ({books.length} / {totalCount})
                    </button>
                  )}
                </div>
              ) : !isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-20 text-center"
                >
                  <div className="bg-white/5 p-4 rounded-full mb-4">
                    <BookX size={48} className="text-slate-500" />
                  </div>
                  <h3 className="text-lg font-black text-white mb-2 uppercase tracking-tight">No books found</h3>
                  <p className="text-slate-500 max-w-xs">
                    We couldn't find any books matching "{localSearch}". Try different keywords or browse all books.
                  </p>
                  <button 
                    onClick={handleClearSearch}
                    className="mt-6 text-primary-accent font-black uppercase tracking-widest text-[10px] hover:text-white transition-colors border border-primary-accent/30 px-6 py-2 rounded-full"
                  >
                    Browse All Books
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </main>

      <Modal
        isOpen={modalConfig.isOpen}
        onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
        title={modalConfig.title}
        type={modalConfig.type}
        confirmLabel={modalConfig.confirmLabel}
        onConfirm={modalConfig.onConfirm}
      >
        {modalConfig.message}
      </Modal>
    </div>
  );
}
