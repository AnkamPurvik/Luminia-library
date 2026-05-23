import { collection, query, where, getDocs, orderBy, limit, QueryConstraint } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Book } from '../types';

export interface SearchOptions {
  searchTerm: string;
  limit?: number;
  filters?: {
    genre?: string;
    author?: string;
    availability?: 'available' | 'unavailable' | 'all';
  };
}

class SearchService {
  private searchCache: Map<string, { results: Book[]; timestamp: number }> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  async searchBooks(options: SearchOptions): Promise<{ books: Book[]; hasMore: boolean; totalCount: number }> {
    const { searchTerm, limit: resultLimit = 20, filters } = options;
    
    // Check cache first
    const cacheKey = JSON.stringify({ searchTerm, limit: resultLimit, filters });
    const cached = this.searchCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return { books: cached.results, hasMore: cached.results.length === resultLimit, totalCount: cached.results.length };
    }

    if (!searchTerm || searchTerm.trim().length < 2) {
      // Return recent/popular books if no search term
      return this.getDefaultBooks(resultLimit);
    }

    const searchLower = searchTerm.toLowerCase().trim();

    // Create searchable fields using Firestore's array-contains for partial matching
    const booksRef = collection(db, 'books');
    
    // Strategy 1: Search by title using keywords
    const keywords = searchLower.split(/\s+/).filter(k => k.length > 0);
    
    // Strategy 2: Search by author prefix match
    const authorQuery = query(
      booksRef,
      where('authorLower', '>=', searchLower),
      where('authorLower', '<=', searchLower + '\uf8ff'),
      limit(resultLimit)
    );
    
    // Strategy 3: Search by genre prefix match
    const genreQuery = query(
      booksRef,
      where('genreLower', '>=', searchLower),
      where('genreLower', '<=', searchLower + '\uf8ff'),
      limit(resultLimit)
    );
    
    // Strategy 4: Search by ISBN (exact match)
    const isbnQuery = query(
      booksRef,
      where('isbn', '==', searchLower),
      limit(1)
    );

    // Execute all search strategies in parallel
    const [authorResults, genreResults, isbnResults, titleResults] = await Promise.all([
      getDocs(authorQuery),
      getDocs(genreQuery),
      getDocs(isbnQuery),
      this.searchByTitleKeywords(keywords, resultLimit)
    ]);

    // Combine and deduplicate results
    const resultsMap = new Map<string, Book>();
    
    const addToResults = (docs: any[]) => {
      docs.forEach(doc => {
        if (!resultsMap.has(doc.id)) {
          resultsMap.set(doc.id, { id: doc.id, ...doc.data() } as Book);
        }
      });
    };

    addToResults(authorResults.docs);
    addToResults(genreResults.docs);
    addToResults(isbnResults.docs);
    addToResults(titleResults);

    // Apply availability filter if specified
    let results = Array.from(resultsMap.values());
    if (filters?.availability === 'available') {
      results = results.filter(book => book.availableCopies > 0);
    } else if (filters?.availability === 'unavailable') {
      results = results.filter(book => book.availableCopies === 0);
    }

    // Apply genre filter
    if (filters?.genre && filters.genre !== 'all') {
      results = results.filter(book => book.genre?.toLowerCase() === filters.genre?.toLowerCase());
    }

    // Apply author filter
    if (filters?.author && filters.author !== 'all') {
      results = results.filter(book => book.author?.toLowerCase().includes(filters.author?.toLowerCase()));
    }

    // Sort by relevance (title match priority)
    results.sort((a, b) => {
      const aTitleMatch = a.title?.toLowerCase().includes(searchLower) ? 1 : 0;
      const bTitleMatch = b.title?.toLowerCase().includes(searchLower) ? 1 : 0;
      if (aTitleMatch !== bTitleMatch) return bTitleMatch - aTitleMatch;
      
      // Then by available copies (prefer available books)
      return (b.availableCopies || 0) - (a.availableCopies || 0);
    });

    const paginatedResults = results.slice(0, resultLimit);
    const hasMore = results.length > resultLimit;

    // Cache results
    this.searchCache.set(cacheKey, {
      results: paginatedResults,
      timestamp: Date.now()
    });

    return {
      books: paginatedResults,
      hasMore,
      totalCount: results.length
    };
  }

  private async searchByTitleKeywords(keywords: string[], resultLimit: number): Promise<any[]> {
    if (keywords.length === 0) return [];
    
    // Use Firestore's array-contains-any for multiple keywords
    const booksRef = collection(db, 'books');
    const titleQuery = query(
      booksRef,
      where('searchKeywords', 'array-contains-any', keywords.slice(0, 10)),
      limit(resultLimit)
    );
    
    const snapshot = await getDocs(titleQuery);
    return snapshot.docs;
  }

  private async getDefaultBooks(limitVal: number): Promise<{ books: Book[]; hasMore: boolean; totalCount: number }> {
    const booksRef = collection(db, 'books');
    const q = query(booksRef, orderBy('title'), limit(limitVal));
    const snapshot = await getDocs(q);
    
    const books = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Book));
    
    return {
      books,
      hasMore: books.length === limitVal,
      totalCount: books.length
    };
  }

  async getSuggestions(searchTerm: string): Promise<string[]> {
    if (!searchTerm || searchTerm.length < 2) return [];
    
    const searchLower = searchTerm.toLowerCase();
    const booksRef = collection(db, 'books');
    
    // Get title suggestions
    const titleQuery = query(
      booksRef,
      where('titleLower', '>=', searchLower),
      where('titleLower', '<=', searchLower + '\uf8ff'),
      limit(5)
    );
    
    const authorQuery = query(
      booksRef,
      where('authorLower', '>=', searchLower),
      where('authorLower', '<=', searchLower + '\uf8ff'),
      limit(3)
    );
    
    const [titleResults, authorResults] = await Promise.all([
      getDocs(titleQuery),
      getDocs(authorQuery)
    ]);
    
    const suggestions = new Set<string>();
    titleResults.docs.forEach(doc => {
      const data = doc.data();
      if (data.title) suggestions.add(data.title);
    });
    authorResults.docs.forEach(doc => {
      const data = doc.data();
      if (data.author) suggestions.add(`${data.author} (Author)`);
    });
    
    return Array.from(suggestions).slice(0, 8);
  }

  clearCache(): void {
    this.searchCache.clear();
  }
}

export const searchService = new SearchService();
