import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { collection, onSnapshot, addDoc, doc, updateDoc, where, getDocs, getDoc, query } from 'firebase/firestore';
import { signInWithPopup, GoogleAuthProvider, User as FirebaseUser } from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType, logActivity } from '../lib/firebase';
import { Book } from '../types';
import { BookCard } from '../components/books/BookCard';
import { Search, Loader2, Library, BookX, LogIn, Zap, Shield, Sparkles, RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Modal } from '../components/ui/Modal';
import { CustomDropdown } from '../components/ui/CustomDropdown';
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

export default function OPAC({ 
  searchQuery: globalSearch, 
  onSearchChange: setGlobalSearch, 
  user 
}: { 
  searchQuery: string; 
  onSearchChange: (val: string) => void; 
  user: FirebaseUser | null 
}) {
  const navigate = useNavigate();

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [localSearch, setLocalSearch] = useState(globalSearch);
  const [filters, setFilters] = useState<{ genre?: string; author?: string; availability?: 'available' | 'unavailable' | 'all' }>({});
  const [limitVal, setLimitVal] = useState(12);

  const [processingBookId, setProcessingBookId] = useState<string | null>(null);
  const processingRef = useRef<Set<string>>(new Set());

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

  // Fetch all books via real-time onSnapshot listener
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const booksRef = collection(db, 'books');
    const unsubscribe = onSnapshot(booksRef, 
      (snapshot) => {
        const booksData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Book[];
        setAllBooks(booksData);
        setIsLoading(false);
        setError(null);
      },
      (err) => {
        console.error('Error fetching books:', err);
        setError('Failed to load library catalog. Please check your connection.');
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Synchronize local search with global search term changes
  useEffect(() => {
    if (globalSearch !== localSearch) {
      setLocalSearch(globalSearch);
    }
  }, [globalSearch]);

  // Dynamically filter books on the client
  const filteredBooks = useMemo(() => {
    let result = allBooks;
    
    // Apply search query
    if (localSearch && localSearch.trim()) {
      const searchLower = localSearch.toLowerCase().trim();
      result = result.filter(book => 
        book.title?.toLowerCase().includes(searchLower) ||
        book.author?.toLowerCase().includes(searchLower) ||
        book.genre?.toLowerCase().includes(searchLower) ||
        book.isbn?.toLowerCase().includes(searchLower)
      );
    }
    
    // Apply availability filter
    if (filters.availability === 'available') {
      result = result.filter(book => book.availableCopies > 0);
    } else if (filters.availability === 'unavailable') {
      result = result.filter(book => book.availableCopies === 0);
    }

    // Apply genre filter
    if (filters.genre && filters.genre !== 'all') {
      result = result.filter(book => book.genre?.toLowerCase() === filters.genre?.toLowerCase());
    }

    // Apply author filter
    if (filters.author && filters.author !== 'all') {
      result = result.filter(book => book.author?.toLowerCase().includes(filters.author?.toLowerCase()));
    }

    return result;
  }, [allBooks, localSearch, filters]);

  // Dynamically compute suggestions
  const suggestions = useMemo(() => {
    if (!localSearch || localSearch.trim().length < 2) return [];
    
    const searchLower = localSearch.toLowerCase().trim();
    const suggestionsSet = new Set<string>();
    
    allBooks.forEach(book => {
      if (book.title?.toLowerCase().includes(searchLower)) {
        suggestionsSet.add(book.title);
      }
      if (book.author?.toLowerCase().includes(searchLower)) {
        suggestionsSet.add(`${book.author} (Author)`);
      }
    });
    
    return Array.from(suggestionsSet).slice(0, 8);
  }, [allBooks, localSearch]);

  const paginatedBooks = useMemo(() => {
    return filteredBooks.slice(0, limitVal);
  }, [filteredBooks, limitVal]);

  // Dynamically compute genre options from database books
  const genreOptions = useMemo(() => {
    const genreMap = new Map<string, number>();
    allBooks.forEach(book => {
      const genre = book.genre;
      if (genre) {
        genreMap.set(genre, (genreMap.get(genre) || 0) + 1);
      }
    });
    
    const optionsList = Array.from(genreMap.entries())
      .map(([genre, count]) => ({ 
        value: genre.toLowerCase(), 
        label: genre, 
        count 
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
      
    return [
      { value: 'all', label: 'All Genres', count: allBooks.length },
      ...optionsList
    ];
  }, [allBooks]);

  // Dynamically compute availability options from database books
  const availabilityOptions = useMemo(() => {
    const availableCount = allBooks.filter(book => book.availableCopies > 0).length;
    const unavailableCount = allBooks.filter(book => book.availableCopies === 0).length;
    return [
      { value: 'all', label: 'All Copies', count: allBooks.length },
      { value: 'available', label: 'Available Now', count: availableCount },
      { value: 'unavailable', label: 'Currently Unavailable', count: unavailableCount }
    ];
  }, [allBooks]);

  const hasMore = filteredBooks.length > limitVal;
  const totalCount = filteredBooks.length;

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
  };

  const handleSuggestionClick = (suggestion: string) => {
    const cleanSuggestion = suggestion.replace(' (Author)', '');
    setLocalSearch(cleanSuggestion);
    setShowSuggestions(false);
    if (setGlobalSearch) {
      setGlobalSearch(cleanSuggestion);
    }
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

    // Synchronous Lock Check to prevent rapid multi-clicks
    if (processingRef.current.has(bookId)) {
      return;
    }
    processingRef.current.add(bookId);
    setProcessingBookId(bookId);

    try {
      // 0. Check if user ALREADY has an active loan for this book
      const activeLoanQuery = query(
        collection(db, 'transactions'),
        where('userId', '==', user.uid),
        where('bookId', '==', bookId),
        where('status', 'in', ['borrowed', 'pending_return', 'overdue'])
      );
      const activeLoanSnap = await getDocs(activeLoanQuery);
      if (!activeLoanSnap.empty) {
        toast.error('You already have an active loan or pending return for this book!');
        return;
      }

      // 1. Fetch User Profile and Current Loan Count
      let isPro = false;
      let loanCount = 0;
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      if (userSnap.exists()) {
        isPro = userSnap.data().isPro || false;
      }

      const q = query(
        collection(db, 'transactions'),
        where('userId', '==', user.uid),
        where('status', 'in', ['borrowed', 'pending_return', 'overdue'])
      );
      const transSnap = await getDocs(q);
      loanCount = transSnap.size;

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

      // 3. Fetch fresh book document from Firestore to guarantee inventory state
      const bookDocRef = doc(db, 'books', bookId);
      const freshBookSnap = await getDoc(bookDocRef);
      if (!freshBookSnap.exists()) {
        toast.error('Book record not found.');
        return;
      }
      const freshBookData = freshBookSnap.data();
      const currentAvailable = freshBookData.availableCopies ?? 0;
      const bookTitle = freshBookData.title || 'Book';
      const bookCover = freshBookData.coverUrl || '';

      if (currentAvailable > 0) {
        // Borrow logic
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 14);

        const realName = userSnap.exists() ? (userSnap.data().name || userSnap.data().displayName || user.displayName) : user.displayName;

        const transactionData = {
          userId: user.uid,
          userName: realName || 'Member',
          userEmail: user.email || '',
          bookId: bookId,
          bookTitle: bookTitle,
          bookCover: bookCover,
          borrowed_at: new Date().toISOString(),
          expected_return: dueDate.toISOString(),
          returned_at: null,
          issueDate: new Date().toISOString(),
          dueDate: dueDate.toISOString(),
          fineAmount: 0,
          status: 'borrowed'
        };

        await addDoc(collection(db, 'transactions'), transactionData);
        await updateDoc(bookDocRef, {
          availableCopies: Math.max(0, currentAvailable - 1)
        });
        await logActivity({
          type: 'user',
          user: { name: realName || 'Member' },
          action: `Borrowed book: ${bookTitle}`,
          details: `Book ID: ${bookId}`,
          status: 'SUCCESS'
        });
        toast.success(`Successfully borrowed "${bookTitle}"!`);
      } else {
        // Check if user already has pending reservation for this book
        const existingResQuery = query(
          collection(db, 'reservations'),
          where('userId', '==', user.uid),
          where('bookId', '==', bookId),
          where('status', '==', 'pending')
        );
        const existingResSnap = await getDocs(existingResQuery);
        if (!existingResSnap.empty) {
          toast.error('You have already reserved this book!');
          return;
        }

        const reservationData = {
          userId: user.uid,
          bookId: bookId,
          bookTitle: bookTitle,
          bookCover: bookCover,
          reservationDate: new Date().toISOString(),
          status: 'pending',
          isPro: isPro
        };

        await addDoc(collection(db, 'reservations'), reservationData);
        await logActivity({
          type: 'user',
          user: { name: user.displayName || 'Member' },
          action: `Reserved book: ${bookTitle}`,
          details: `Book ID: ${bookId}`,
          status: 'INFO'
        });
        toast('Book reserved. You will be notified when it is available.', {
          icon: 'ℹ️',
          className: 'text-indigo-600',
        });
      }
    } catch (err: any) {
      console.error('Borrow/Reserve Error:', err);
      toast.error(`Operation failed: ${err.message || 'Please try again.'}`);
    } finally {
      processingRef.current.delete(bookId);
      setProcessingBookId(null);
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
        ) : isLoading && allBooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-40">
            <div className="relative">
              <div className="absolute inset-0 bg-primary-accent/20 blur-2xl animate-pulse rounded-full"></div>
              <Loader2 className="h-12 w-12 text-primary-accent animate-spin relative z-10" />
            </div>
            <p className="text-slate-500 font-black uppercase tracking-[0.3em] text-[10px] mt-8 animate-pulse">
              Loading Library Catalog...
            </p>
          </div>
        ) : error ? (
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-[2rem] p-10 text-center backdrop-blur-xl">
            <p className="text-rose-400 font-black tracking-tight">{error}</p>
            <button 
              onClick={() => {
                setIsLoading(true);
                setError(null);
              }}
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
              
              <div className="flex flex-wrap items-center gap-3">
                {/* Genre Filter */}
                <div className="w-56">
                  <CustomDropdown
                    options={genreOptions}
                    value={filters.genre || 'all'}
                    onChange={(val) => handleFilterChange('genre', val)}
                    placeholder="All Genres"
                    showCounts={true}
                    searchPlaceholder="Search genres..."
                  />
                </div>

                {/* Availability Filter */}
                <div className="w-56">
                  <CustomDropdown
                    options={availabilityOptions}
                    value={filters.availability || 'all'}
                    onChange={(val) => handleFilterChange('availability', val)}
                    placeholder="All Copies"
                    showCounts={true}
                    searchPlaceholder="Search status..."
                  />
                </div>

                {(filters.genre || filters.availability) && (
                  <button
                    onClick={clearAllFilters}
                    className="px-5 py-3 bg-rose-500/20 border border-rose-500/30 rounded-xl text-[9px] font-black uppercase tracking-widest text-rose-400 hover:bg-rose-500/30 transition-all self-end"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>

            {/* Book Grid */}
            <AnimatePresence mode="popLayout">
              {paginatedBooks.length > 0 ? (
                <div className="flex flex-col items-center gap-12 w-full">
                  <motion.div 
                    layout
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full"
                  >
                    {paginatedBooks.map((book) => (
                      <BookCard 
                        key={book.id} 
                        book={book} 
                        onReserve={handleBorrowOrReserve}
                        isProcessing={processingBookId === book.id}
                      />
                    ))}
                  </motion.div>
                  
                  {hasMore && (
                    <button 
                      onClick={() => setLimitVal(prev => prev + 12)}
                      disabled={isLoading}
                      className="px-10 py-5 bg-white/5 text-white/85 hover:text-white rounded-3xl font-black uppercase tracking-[0.25em] text-[10px] hover:bg-white/10 transition-all border border-white/5 hover:scale-102 active:scale-98 shadow-xl shadow-black/10 flex items-center gap-3 disabled:opacity-50"
                    >
                      {isLoading ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                      Load More Titles ({paginatedBooks.length} / {totalCount})
                    </button>
                  )}
                </div>
              ) : (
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
