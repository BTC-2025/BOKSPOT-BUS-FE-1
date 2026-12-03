'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Clock, ChevronDown, Check } from 'lucide-react';

interface BokspotTimePickerProps {
  value: string;
  onChange: (val: string) => void;
  outputFormat?: '24h' | '12h';
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

const INTERVAL_OPTIONS_24H: { value24: string; label12: string }[] = Array.from(
  { length: 48 },
  (_, i) => {
    const totalMins = i * 30;
    const h24 = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    const value24 = `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const ap = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    const label12 = `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ap}`;
    return { value24, label12 };
  }
);

function parseTimeTo24h(raw: string): string | null {
  const s = (raw || '').trim().toUpperCase();
  if (!s) return null;

  // Match "HH:MM AM/PM" or "H:MM AM/PM" or "H AM/PM" or "HHMM AM/PM"
  const apMatch = s.match(/^(\d{1,2})(?::?(\d{2}))?\s*(AM|PM)$/);
  if (apMatch) {
    let h = Number(apMatch[1]);
    const m = apMatch[2] !== undefined ? Number(apMatch[2]) : 0;
    const ap = apMatch[3];
    if (h < 1 || h > 12 || m < 0 || m > 59) return null;
    if (ap === 'PM' && h < 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  // Match 24h "HH:MM" or "H:MM"
  const h24Match = s.match(/^(\d{1,2}):(\d{1,2})$/);
  if (h24Match) {
    const h = Number(h24Match[1]);
    const m = Number(h24Match[2]);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  return null;
}

function format24hTo12h(val24: string): string {
  const parsed = parseTimeTo24h(val24);
  if (!parsed) return val24 || '';
  const [hh, mm] = parsed.split(':').map(Number);
  const ap = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${ap}`;
}

/**
 * Generates smart "Use HH:MM AM/PM" suggestions from partial/shorthand user input
 * such as "555" -> ["05:55 PM", "05:55 AM"], "930" -> ["09:30 AM", "09:30 PM"],
 * "1755" -> ["05:55 PM"], "5pm" -> ["05:00 PM"].
 */
function getSmartSuggestions(raw: string): { value24: string; label12: string }[] {
  const s = (raw || '').trim().toUpperCase();
  if (!s) return [];

  // 1. Explicit AM/PM or 24h >= 13
  const exact = parseTimeTo24h(s);
  if (exact) {
    const [hh, mm] = exact.split(':').map(Number);
    const hasExplicitAp = s.includes('AM') || s.includes('PM');
    if (hasExplicitAp || hh >= 13 || hh === 0) {
      return [{ value24: exact, label12: format24hTo12h(exact) }];
    }
    // Ambiguous 1..12 without AM/PM (e.g. "5:55" or "9:30")
    const amVal = `${String(hh === 12 ? 0 : hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    const pmVal = `${String(hh === 12 ? 12 : hh + 12).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    const preferPm = hh >= 1 && hh <= 7;
    return preferPm
      ? [
          { value24: pmVal, label12: format24hTo12h(pmVal) },
          { value24: amVal, label12: format24hTo12h(amVal) },
        ]
      : [
          { value24: amVal, label12: format24hTo12h(amVal) },
          { value24: pmVal, label12: format24hTo12h(pmVal) },
        ];
  }

  // 2. Digits-only shorthand: "5", "555", "930", "1755", "0915" + optional AM/PM
  const compact = s.match(/^(\d{1,4})\s*(AM|PM|A|P)?$/);
  if (!compact) return [];

  const digits = compact[1];
  const apHint = compact[2];
  let h = 0;
  let m = 0;

  if (digits.length <= 2) {
    h = Number(digits);
    m = 0;
  } else if (digits.length === 3) {
    h = Number(digits.slice(0, 1));
    m = Number(digits.slice(1));
  } else {
    h = Number(digits.slice(0, 2));
    m = Number(digits.slice(2));
  }

  if (m < 0 || m > 59 || h < 0 || h > 23) return [];

  // 24-hour >= 13 or 00
  if (h >= 13 || h === 0) {
    const val24 = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    return [{ value24: val24, label12: format24hTo12h(val24) }];
  }

  // 1..12
  const amVal = `${String(h === 12 ? 0 : h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const pmVal = `${String(h === 12 ? 12 : h + 12).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  if (apHint && apHint.startsWith('P')) {
    return [{ value24: pmVal, label12: format24hTo12h(pmVal) }];
  }
  if (apHint && apHint.startsWith('A')) {
    return [{ value24: amVal, label12: format24hTo12h(amVal) }];
  }

  const preferPm = h >= 1 && h <= 7;
  return preferPm
    ? [
        { value24: pmVal, label12: format24hTo12h(pmVal) },
        { value24: amVal, label12: format24hTo12h(amVal) },
      ]
    : [
        { value24: amVal, label12: format24hTo12h(amVal) },
        { value24: pmVal, label12: format24hTo12h(pmVal) },
      ];
}

export function BokspotTimePicker({
  value,
  onChange,
  outputFormat = '24h',
  placeholder = '09:00 AM',
  className = '',
  disabled = false,
}: BokspotTimePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const normalized24 = useMemo(() => parseTimeTo24h(value) || '09:00', [value]);
  const [inputText, setInputText] = useState(() => format24hTo12h(normalized24));
  const [isOpen, setIsOpen] = useState(false);
  const [hasTyped, setHasTyped] = useState(false);

  useEffect(() => {
    setInputText(format24hTo12h(normalized24));
  }, [normalized24]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setHasTyped(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!isOpen || hasTyped || !listRef.current) return;
    const activeBtn = listRef.current.querySelector('[data-active="true"]') as HTMLElement | null;
    if (activeBtn) {
      activeBtn.scrollIntoView({ block: 'center' });
    }
  }, [isOpen, hasTyped]);

  const emitValue = (val24: string) => {
    onChange(outputFormat === '12h' ? format24hTo12h(val24) : val24);
  };

  const smartSuggestions = useMemo(
    () => (hasTyped ? getSmartSuggestions(inputText) : []),
    [hasTyped, inputText]
  );

  const commitTypedText = () => {
    if (smartSuggestions.length > 0) {
      const top = smartSuggestions[0];
      emitValue(top.value24);
      setInputText(top.label12);
      setHasTyped(false);
      return;
    }
    const parsed = parseTimeTo24h(inputText);
    if (parsed) {
      emitValue(parsed);
      setInputText(format24hTo12h(parsed));
    } else {
      setInputText(format24hTo12h(normalized24));
    }
    setHasTyped(false);
  };

  const filteredIntervals = useMemo(() => {
    if (!hasTyped || !inputText.trim()) return INTERVAL_OPTIONS_24H;
    const q = inputText.trim().toLowerCase();
    const matches = INTERVAL_OPTIONS_24H.filter(
      (opt) =>
        opt.label12.toLowerCase().includes(q) ||
        opt.label12.replace(/[:\s]/g, '').toLowerCase().includes(q.replace(/[:\s]/g, ''))
    );
    return matches;
  }, [hasTyped, inputText]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div
        className={`flex items-center gap-2 w-full bg-bg-primary border rounded-xl px-3 py-2 transition-colors ${
          isOpen
            ? 'border-[#ff6325] ring-2 ring-[#ff6325]/20'
            : 'border-border-brand hover:border-[#ff6325]/60'
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <Clock size={14} className="text-[#ff6325] shrink-0" />
        <input
          type="text"
          disabled={disabled}
          value={inputText}
          placeholder={placeholder}
          onFocus={(e) => {
            if (disabled) return;
            setHasTyped(false);
            setIsOpen(true);
            e.target.select();
          }}
          onChange={(e) => {
            setInputText(e.target.value);
            setHasTyped(true);
            setIsOpen(true);
          }}
          onBlur={() => {
            commitTypedText();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitTypedText();
              setIsOpen(false);
            } else if (e.key === 'Escape') {
              setInputText(format24hTo12h(normalized24));
              setHasTyped(false);
              setIsOpen(false);
            }
          }}
          className="w-full bg-transparent text-xs font-bold text-text-primary outline-none placeholder:text-text-muted min-w-0"
        />
        <button
          type="button"
          disabled={disabled}
          onMouseDown={(e) => {
            e.preventDefault();
            if (!disabled) {
              setHasTyped(false);
              setIsOpen((v) => !v);
            }
          }}
          className="text-text-muted hover:text-text-primary shrink-0 cursor-pointer"
          tabIndex={-1}
          aria-label="Toggle time dropdown"
        >
          <ChevronDown
            size={14}
            className={`transition-transform ${isOpen ? 'rotate-180 text-[#ff6325]' : ''}`}
          />
        </button>
      </div>

      {isOpen && !disabled && (
        <div
          ref={listRef}
          className="bokspot-time-scroll absolute left-0 top-full mt-1.5 w-full min-w-[165px] max-h-56 overflow-y-scroll rounded-2xl bg-bg-secondary dark:bg-[#0f172a] border border-border-brand shadow-2xl p-1.5 pr-1 z-50 space-y-0.5"
        >
          {smartSuggestions.length > 0 && (
            <div className="pb-1 mb-1 border-b border-border-brand space-y-0.5">
              {smartSuggestions.map((sug) => (
                <button
                  key={`use-${sug.value24}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    emitValue(sug.value24);
                    setInputText(sug.label12);
                    setHasTyped(false);
                    setIsOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 rounded-xl text-xs font-black text-[#ff6325] hover:bg-[#ff6325]/10 transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span>Use {sug.label12}</span>
                </button>
              ))}
            </div>
          )}

          {smartSuggestions.length === 0 && filteredIntervals.length === 0 && (
            <div className="px-3 py-2 text-xs font-medium text-text-muted">
              Enter a time like 9:15
            </div>
          )}

          {filteredIntervals.map((opt) => {
            const isActive = opt.value24 === normalized24;
            return (
              <button
                key={opt.value24}
                type="button"
                data-active={isActive ? 'true' : undefined}
                onMouseDown={(e) => {
                  e.preventDefault();
                  emitValue(opt.value24);
                  setInputText(opt.label12);
                  setHasTyped(false);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-between ${
                  isActive
                    ? 'bg-[#ff6325] text-white'
                    : 'text-text-primary hover:bg-bg-primary'
                }`}
              >
                <span>{opt.label12}</span>
                {isActive && <Check size={13} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
