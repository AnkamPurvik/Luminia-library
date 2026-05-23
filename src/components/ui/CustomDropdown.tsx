import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Check } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
  count?: number;
}

interface CustomDropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  showCounts?: boolean;
  searchPlaceholder?: string;
}

export function CustomDropdown({ 
  options, 
  value, 
  onChange, 
  placeholder = 'Select option',
  label,
  showCounts = false,
  searchPlaceholder = 'Search...'
}: CustomDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value);
  
  const filteredOptions = options.filter(opt => 
    opt.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="relative" ref={dropdownRef}>
      {label && (
        <label className="block text-[9px] font-black uppercase tracking-widest text-slate-500 mb-2">
          {label}
        </label>
      )}
      
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-5 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-white font-medium text-sm hover:border-[var(--primary-accent)] transition-all group"
      >
        <span className={selectedOption ? 'text-white' : 'text-slate-500'}>
          {selectedOption?.label || placeholder}
        </span>
        <ChevronDown 
          size={16} 
          className={`text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 right-0 mt-2 bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl shadow-2xl z-[100] overflow-hidden"
          >
            {/* Search input inside dropdown */}
            <div className="p-3 border-b border-[var(--border-color)]">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full px-4 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-color)] rounded-lg text-white text-sm placeholder:text-slate-500 outline-none focus:border-[var(--primary-accent)]"
                autoFocus
              />
            </div>

            {/* Options list */}
            <div className="max-h-64 overflow-y-auto custom-scrollbar">
              {filteredOptions.length === 0 ? (
                <div className="px-5 py-4 text-center text-slate-500 text-sm">
                  No options found
                </div>
              ) : (
                filteredOptions.map((option) => (
                  <button
                    type="button"
                    key={option.value}
                    onClick={() => {
                      onChange(option.value);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`w-full flex items-center justify-between px-5 py-3 text-left hover:bg-[var(--bg-tertiary)] transition-colors ${
                      value === option.value ? 'bg-[var(--primary-accent)]/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {value === option.value && (
                        <Check size={14} className="text-[var(--primary-accent)]" />
                      )}
                      <span className={`text-sm ${value === option.value ? 'text-white font-medium' : 'text-slate-400'}`}>
                        {option.label}
                      </span>
                    </div>
                    {showCounts && option.count !== undefined && (
                      <span className="text-[10px] text-slate-500 bg-[var(--bg-tertiary)] px-2 py-0.5 rounded-full">
                        {option.count}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
