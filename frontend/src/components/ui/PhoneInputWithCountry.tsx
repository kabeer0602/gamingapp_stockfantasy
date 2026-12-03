'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Search, Check, Smartphone, Eye, EyeOff } from 'lucide-react';

export interface Country {
  name: string;
  dialCode: string;
  code: string;
  flag: string;
  maxDigits: number;
  placeholder?: string;
}

export const COUNTRIES: Country[] = [
  { name: 'India', dialCode: '+91', code: 'IN', flag: '🇮🇳', maxDigits: 10, placeholder: '98765 43210' },
  { name: 'United States', dialCode: '+1', code: 'US', flag: '🇺🇸', maxDigits: 10, placeholder: '202 555 0123' },
  { name: 'United Kingdom', dialCode: '+44', code: 'GB', flag: '🇬🇧', maxDigits: 10, placeholder: '7911 123456' },
  { name: 'United Arab Emirates', dialCode: '+971', code: 'AE', flag: '🇦🇪', maxDigits: 9, placeholder: '50 123 4567' },
  { name: 'Saudi Arabia', dialCode: '+966', code: 'SA', flag: '🇸🇦', maxDigits: 9, placeholder: '50 123 4567' },
  { name: 'Canada', dialCode: '+1', code: 'CA', flag: '🇨🇦', maxDigits: 10, placeholder: '416 555 0123' },
  { name: 'Australia', dialCode: '+61', code: 'AU', flag: '🇦🇺', maxDigits: 9, placeholder: '412 345 678' },
  { name: 'Singapore', dialCode: '+65', code: 'SG', flag: '🇸🇬', maxDigits: 8, placeholder: '8123 4567' },
  { name: 'Kuwait', dialCode: '+965', code: 'KW', flag: '🇰🇼', maxDigits: 8, placeholder: '5123 4567' },
  { name: 'Qatar', dialCode: '+974', code: 'QA', flag: '🇶🇦', maxDigits: 8, placeholder: '3312 3456' },
  { name: 'Oman', dialCode: '+968', code: 'OM', flag: '🇴🇲', maxDigits: 8, placeholder: '9123 4567' },
  { name: 'Bahrain', dialCode: '+973', code: 'BH', flag: '🇧🇭', maxDigits: 8, placeholder: '3612 3456' },
  { name: 'Germany', dialCode: '+49', code: 'DE', flag: '🇩🇪', maxDigits: 10, placeholder: '151 23456789' },
  { name: 'France', dialCode: '+33', code: 'FR', flag: '🇫🇷', maxDigits: 9, placeholder: '6 12 34 56 78' },
  { name: 'Italy', dialCode: '+39', code: 'IT', flag: '🇮🇹', maxDigits: 10, placeholder: '320 123 4567' },
  { name: 'Spain', dialCode: '+34', code: 'ES', flag: '🇪🇸', maxDigits: 9, placeholder: '612 345 678' },
  { name: 'Japan', dialCode: '+81', code: 'JP', flag: '🇯🇵', maxDigits: 10, placeholder: '90 1234 5678' },
  { name: 'China', dialCode: '+86', code: 'CN', flag: '🇨🇳', maxDigits: 11, placeholder: '138 0013 8000' },
  { name: 'Russia', dialCode: '+7', code: 'RU', flag: '🇷🇺', maxDigits: 10, placeholder: '912 345 6789' },
  { name: 'South Africa', dialCode: '+27', code: 'ZA', flag: '🇿🇦', maxDigits: 9, placeholder: '71 234 5678' },
  { name: 'Malaysia', dialCode: '+60', code: 'MY', flag: '🇲🇾', maxDigits: 10, placeholder: '12 345 6789' },
  { name: 'Indonesia', dialCode: '+62', code: 'ID', flag: '🇮🇩', maxDigits: 10, placeholder: '812 3456 7890' },
  { name: 'Bangladesh', dialCode: '+880', code: 'BD', flag: '🇧🇩', maxDigits: 10, placeholder: '1712 345678' },
  { name: 'Pakistan', dialCode: '+92', code: 'PK', flag: '🇵🇰', maxDigits: 10, placeholder: '301 2345678' },
  { name: 'Nepal', dialCode: '+977', code: 'NP', flag: '🇳🇵', maxDigits: 10, placeholder: '984 1234567' },
  { name: 'Sri Lanka', dialCode: '+94', code: 'LK', flag: '🇱🇰', maxDigits: 9, placeholder: '71 234 5678' },
  { name: 'Turkey', dialCode: '+90', code: 'TR', flag: '🇹🇷', maxDigits: 10, placeholder: '532 123 4567' },
  { name: 'Philippines', dialCode: '+63', code: 'PH', flag: '🇵🇭', maxDigits: 10, placeholder: '917 123 4567' },
  { name: 'Thailand', dialCode: '+66', code: 'TH', flag: '🇹🇭', maxDigits: 9, placeholder: '81 234 5678' },
  { name: 'Vietnam', dialCode: '+84', code: 'VN', flag: '🇻🇳', maxDigits: 9, placeholder: '91 234 5678' },
  { name: 'New Zealand', dialCode: '+64', code: 'NZ', flag: '🇳🇿', maxDigits: 9, placeholder: '21 123 4567' },
  { name: 'Ireland', dialCode: '+353', code: 'IE', flag: '🇮🇪', maxDigits: 9, placeholder: '85 123 4567' },
  { name: 'Switzerland', dialCode: '+41', code: 'CH', flag: '🇨🇭', maxDigits: 9, placeholder: '78 123 4567' },
  { name: 'Netherlands', dialCode: '+31', code: 'NL', flag: '🇳🇱', maxDigits: 9, placeholder: '6 12345678' },
  { name: 'Sweden', dialCode: '+46', code: 'SE', flag: '🇸🇪', maxDigits: 9, placeholder: '70 123 4567' },
  { name: 'Norway', dialCode: '+47', code: 'NO', flag: '🇳🇴', maxDigits: 8, placeholder: '412 34 567' },
  { name: 'Denmark', dialCode: '+45', code: 'DK', flag: '🇩🇰', maxDigits: 8, placeholder: '20 12 34 56' },
  { name: 'Poland', dialCode: '+48', code: 'PL', flag: '🇵🇱', maxDigits: 9, placeholder: '512 345 678' },
  { name: 'Portugal', dialCode: '+351', code: 'PT', flag: '🇵🇹', maxDigits: 9, placeholder: '912 345 678' },
  { name: 'Nigeria', dialCode: '+234', code: 'NG', flag: '🇳🇬', maxDigits: 10, placeholder: '802 123 4567' },
  { name: 'Kenya', dialCode: '+254', code: 'KE', flag: '🇰🇪', maxDigits: 9, placeholder: '712 345 678' },
  { name: 'Egypt', dialCode: '+20', code: 'EG', flag: '🇪🇬', maxDigits: 10, placeholder: '100 123 4567' },
  { name: 'Brazil', dialCode: '+55', code: 'BR', flag: '🇧🇷', maxDigits: 11, placeholder: '11 91234 5678' },
  { name: 'Mexico', dialCode: '+52', code: 'MX', flag: '🇲🇽', maxDigits: 10, placeholder: '55 1234 5678' },
];

// Sort countries by dial code length descending for longest-prefix matching
const SORTED_FOR_DETECTION = [...COUNTRIES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length
);

export function parsePhoneInput(rawInput: string): { country: Country; nationalNumber: string } {
  let clean = rawInput.trim();
  if (clean.startsWith('+')) {
    clean = clean.slice(1);
    for (const c of SORTED_FOR_DETECTION) {
      const codeDigits = c.dialCode.replace('+', '');
      if (clean.startsWith(codeDigits)) {
        const rawDigits = clean.slice(codeDigits.length).replace(/\D/g, '');
        return {
          country: c,
          nationalNumber: rawDigits.slice(0, c.maxDigits),
        };
      }
    }
  } else {
    // If user pasted without +, check if it matches a known dial code prefix with long number
    for (const c of SORTED_FOR_DETECTION) {
      const codeDigits = c.dialCode.replace('+', '');
      // Only match if the remaining number is at least 6 digits
      if (clean.startsWith(codeDigits) && clean.length >= codeDigits.length + 6) {
        const rawDigits = clean.slice(codeDigits.length).replace(/\D/g, '');
        return {
          country: c,
          nationalNumber: rawDigits.slice(0, c.maxDigits),
        };
      }
    }
  }

  // Default to India (10 digits max)
  return {
    country: COUNTRIES[0],
    nationalNumber: clean.replace(/\D/g, '').slice(0, COUNTRIES[0].maxDigits),
  };
}

interface PhoneInputWithCountryProps {
  value: string; // E.164 formatted string like "+919876543201"
  onChange: (fullE164: string, meta?: { countryCode: string; nationalNumber: string }) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export default function PhoneInputWithCountry({
  value,
  onChange,
  placeholder = 'Enter phone number',
  required = false,
  disabled = false,
  className = '',
}: PhoneInputWithCountryProps) {
  const [selectedCountry, setSelectedCountry] = useState<Country>(COUNTRIES[0]);
  const [nationalNumber, setNationalNumber] = useState('');
  const [showNumber, setShowNumber] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const numberInputRef = useRef<HTMLInputElement | null>(null);

  // Sync internal state with external value prop
  useEffect(() => {
    if (value) {
      const parsed = parsePhoneInput(value);
      setSelectedCountry(parsed.country);
      setNationalNumber(parsed.nationalNumber);
    } else {
      setNationalNumber('');
    }
  }, [value]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Handle typed/pasted text in phone input
  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;

    // Automatic country detection if input begins with '+' or user pastes international format
    if (raw.startsWith('+')) {
      const parsed = parsePhoneInput(raw);
      const max = parsed.country.maxDigits;
      const trimmed = parsed.nationalNumber.slice(0, max);
      setSelectedCountry(parsed.country);
      setNationalNumber(trimmed);
      const full = trimmed ? `${parsed.country.dialCode}${trimmed}` : '';
      onChange(full, { countryCode: parsed.country.dialCode, nationalNumber: trimmed });
      return;
    }

    // Normal national number input: strictly numbers only, capped to country max digits
    const max = selectedCountry.maxDigits;
    const cleanDigits = raw.replace(/\D/g, '').slice(0, max);

    // Check if user pasted a long number starting with a known dial code without '+' (e.g. 919876543210)
    if (cleanDigits.length >= 11 && cleanDigits.startsWith('91')) {
      const parsed = parsePhoneInput(`+${cleanDigits}`);
      const pMax = parsed.country.maxDigits;
      const trimmed = parsed.nationalNumber.slice(0, pMax);
      setSelectedCountry(parsed.country);
      setNationalNumber(trimmed);
      const full = trimmed ? `${parsed.country.dialCode}${trimmed}` : '';
      onChange(full, { countryCode: parsed.country.dialCode, nationalNumber: trimmed });
      return;
    }

    setNationalNumber(cleanDigits);
    const full = cleanDigits ? `${selectedCountry.dialCode}${cleanDigits}` : '';
    onChange(full, { countryCode: selectedCountry.dialCode, nationalNumber: cleanDigits });
  };

  const handleCountrySelect = (country: Country) => {
    const max = country.maxDigits;
    const trimmed = nationalNumber.slice(0, max);
    setSelectedCountry(country);
    setNationalNumber(trimmed);
    setIsOpen(false);
    setSearchQuery('');
    const full = trimmed ? `${country.dialCode}${trimmed}` : '';
    onChange(full, { countryCode: country.dialCode, nationalNumber: trimmed });
    setTimeout(() => numberInputRef.current?.focus(), 50);
  };

  const filteredCountries = COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.dialCode.includes(searchQuery) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <div className="flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all shadow-sm">
        {/* Country Selector Dropdown Trigger Button */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen(!isOpen)}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          className="flex items-center gap-1.5 px-3 py-2.5 rounded-l-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800/80 border-r border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-xs transition-colors shrink-0 select-none outline-none"
        >
          <span className="text-base leading-none">{selectedCountry.flag}</span>
          <span className="font-mono text-xs">{selectedCountry.dialCode}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-blue-600' : ''
            }`}
          />
        </button>

        {/* National Number Input Field with Masking, Strict MaxLength, and Digit Counter */}
        <div className="relative flex-1 flex items-center pr-2">
          <input
            ref={numberInputRef}
            type={showNumber ? 'tel' : 'password'}
            inputMode="numeric"
            autoComplete="tel"
            maxLength={selectedCountry.maxDigits}
            required={required}
            disabled={disabled}
            value={nationalNumber}
            onChange={handleNumberChange}
            placeholder={
              placeholder ||
              `Enter ${selectedCountry.maxDigits}-digit number (e.g. ${selectedCountry.placeholder || '98765 43210'})`
            }
            className="w-full px-3.5 py-2.5 bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-base sm:text-sm font-medium outline-none font-mono tracking-wider"
          />

          {/* Privacy Eye Toggle & Dynamic Digit Counter Badge */}
          <div className="flex items-center gap-1.5 shrink-0 select-none">
            {/* Show / Hide Eye Button */}
            <button
              type="button"
              onClick={() => setShowNumber(!showNumber)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors focus:outline-none"
              title={showNumber ? 'Hide mobile number' : 'Show mobile number'}
              tabIndex={-1}
            >
              {showNumber ? (
                <EyeOff className="w-4 h-4 text-slate-500 hover:text-slate-700 dark:text-slate-300" />
              ) : (
                <Eye className="w-4 h-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" />
              )}
            </button>

            {/* Counter Badge */}
            <span
              className={`text-[10px] sm:text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md transition-colors ${
                nationalNumber.length === selectedCountry.maxDigits
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-extrabold border border-emerald-500/30'
                  : 'text-slate-400 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-800'
              }`}
              title={`Country limit: exactly ${selectedCountry.maxDigits} digits`}
            >
              {nationalNumber.length}/{selectedCountry.maxDigits}
            </span>
            {nationalNumber.length === selectedCountry.maxDigits && (
              <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shadow-xs">
                ✓
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Floating Country Picker Popover Dropdown */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-72 sm:w-80 max-h-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
          {/* Search Header */}
          <div className="p-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search country or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Country List Options */}
          <div className="overflow-y-auto flex-1 divide-y divide-slate-100 dark:divide-slate-800/40 py-1">
            {filteredCountries.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-400">
                No matching country found
              </div>
            ) : (
              filteredCountries.map((c) => {
                const isSelected = selectedCountry.code === c.code && selectedCountry.dialCode === c.dialCode;
                return (
                  <button
                    key={`${c.code}-${c.dialCode}`}
                    type="button"
                    onClick={() => handleCountrySelect(c)}
                    className={`w-full px-3.5 py-2 flex items-center justify-between text-left hover:bg-blue-50/80 dark:hover:bg-blue-950/40 transition-colors ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 text-xs'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="text-lg leading-none">{c.flag}</span>
                      <span className="text-xs truncate">{c.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
                      <span>{c.dialCode}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-blue-600" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
