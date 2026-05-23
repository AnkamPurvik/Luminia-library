import { useState, useEffect, useCallback, useRef } from 'react';
import { searchService, SearchOptions } from '../services/searchService';
import { Book } from '../types';

interface UseBookSearchReturn {
  books: Book[];
  isLoading: boolean;
  hasMore: boolean;
  totalCount: number;
  search: (term: string, filters?: SearchOptions['filters']) => Promise<void>;
  loadMore: () => Promise<void>;
  suggestions: string[];
  clearSearch: () => void;
}

export function useBookSearch(initialLimit: number = 12): UseBookSearchReturn {
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [currentSearchTerm, setCurrentSearchTerm] = useState('');
  const [currentFilters, setCurrentFilters] = useState<SearchOptions['filters']>();
  const [currentLimit, setCurrentLimit] = useState(initialLimit);
  
  const debounceTimer = useRef<any>(null);
  const abortController = useRef<AbortController | null>(null);

  const performSearch = useCallback(async (term: string, filters?: SearchOptions['filters'], resetLimit: boolean = true) => {
    // Cancel previous request
    if (abortController.current) {
      abortController.current.abort();
    }
    abortController.current = new AbortController();
    const signal = abortController.current.signal;

    setIsLoading(true);
    
    try {
      const limitValue = resetLimit ? initialLimit : currentLimit;
      const results = await searchService.searchBooks({
        searchTerm: term,
        limit: limitValue,
        filters
      });
      
      if (signal.aborted) return;
      
      if (resetLimit) {
        setBooks(results.books);
      } else {
        setBooks(prev => {
          // Deduplicate
          const combined = [...prev, ...results.books];
          const seen = new Set<string>();
          return combined.filter(b => {
            if (seen.has(b.id)) return false;
            seen.add(b.id);
            return true;
          });
        });
      }
      
      setHasMore(results.hasMore);
      setTotalCount(results.totalCount);
      setCurrentLimit(limitValue);
      
      // Get suggestions
      if (term.length >= 2) {
        const suggestionResults = await searchService.getSuggestions(term);
        if (!signal.aborted) {
          setSuggestions(suggestionResults);
        }
      } else {
        setSuggestions([]);
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Search failed:', error);
      }
    } finally {
      if (!signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [initialLimit, currentLimit]);

  const search = useCallback(async (term: string, filters?: SearchOptions['filters']) => {
    setCurrentSearchTerm(term);
    setCurrentFilters(filters);
    
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    
    debounceTimer.current = setTimeout(() => {
      performSearch(term, filters, true);
    }, 300);
  }, [performSearch]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading) return;
    
    const newLimit = currentLimit + initialLimit;
    setCurrentLimit(newLimit);
    
    await performSearch(currentSearchTerm, currentFilters, false);
  }, [hasMore, isLoading, currentLimit, initialLimit, currentSearchTerm, currentFilters, performSearch]);

  const clearSearch = useCallback(() => {
    setCurrentSearchTerm('');
    setCurrentFilters(undefined);
    performSearch('', undefined, true);
  }, [performSearch]);

  // Initial load
  useEffect(() => {
    performSearch('', undefined, true);
    
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
      if (abortController.current) {
        abortController.current.abort();
      }
    };
  }, []);

  return {
    books,
    isLoading,
    hasMore,
    totalCount,
    search,
    loadMore,
    suggestions,
    clearSearch
  };
}
