'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  PlayCircle,
  Clock,
  CheckCircle2,
  PauseCircle,
  XCircle,
  Trash2,
  ChevronDown,
  Check,
} from 'lucide-react';
import type { MediaSummary, WatchlistStatus } from '@/types';
import { setMediaStatus } from '@/lib/storage';
import { useMediaStatus } from '@/hooks/useStoredCollection';
import './ShelfSelector.css';

export interface ShelfOption {
  id: WatchlistStatus;
  label: string;
  shortLabel: string;
  color: string;
  icon: React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;
}

const SHELF_OPTIONS: ShelfOption[] = [
  {
    id: 'watching',
    label: 'Currently Watching',
    shortLabel: 'Watching',
    color: '#10B981',
    icon: PlayCircle,
  },
  {
    id: 'plan_to_watch',
    label: 'Plan to Watch',
    shortLabel: 'Plan to Watch',
    color: 'var(--accent, #F70063)',
    icon: Clock,
  },
  {
    id: 'completed',
    label: 'Completed',
    shortLabel: 'Completed',
    color: '#3B82F6',
    icon: CheckCircle2,
  },
  {
    id: 'on_hold',
    label: 'On Hold',
    shortLabel: 'On Hold',
    color: '#F59E0B',
    icon: PauseCircle,
  },
  {
    id: 'dropped',
    label: 'Dropped',
    shortLabel: 'Dropped',
    color: '#EF4444',
    icon: XCircle,
  },
];

interface Props {
  content: MediaSummary;
  variant?: 'card-badge' | 'button' | 'dropdown';
  className?: string;
  onStatusChange?: (status: WatchlistStatus | null) => void;
}

export default function ShelfSelector({
  content,
  variant = 'card-badge',
  className = '',
  onStatusChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const currentStatus = useMediaStatus(content.type, content.id);

  const computeMenuPosition = useCallback(() => {
    const anchor = containerRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const menuWidth = 196;
    const estHeight = 238;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = variant === 'card-badge' ? rect.right - menuWidth : rect.left;
    left = Math.max(8, Math.min(left, vw - menuWidth - 8));

    const spaceBelow = vh - rect.bottom - 10;
    const top =
      spaceBelow >= estHeight || spaceBelow >= rect.top - 10
        ? Math.min(vh - estHeight - 8, rect.bottom + 6)
        : Math.max(8, rect.top - estHeight - 6);

    setMenuPos({ top, left });
  }, [variant]);

  const toggleMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!open) {
        computeMenuPosition();
        setOpen(true);
      } else {
        setOpen(false);
      }
    },
    [computeMenuPosition, open]
  );

  // Close when clicked outside, scrolled, resized, or on Escape
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleViewportChange = () => computeMenuPosition();

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [open, computeMenuPosition]);

  const handleSelect = (status: WatchlistStatus | null, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMediaStatus(content, status);
    if (onStatusChange) onStatusChange(status);
    setOpen(false);
  };

  const handleQuickToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (currentStatus) {
      toggleMenu(e);
    } else {
      setMediaStatus(content, 'plan_to_watch');
      if (onStatusChange) onStatusChange('plan_to_watch');
    }
  };

  const activeOption = SHELF_OPTIONS.find(opt => opt.id === currentStatus);

  const renderPopover = () => {
    if (!open || !menuPos || typeof document === 'undefined') return null;
    return createPortal(
      <div
        ref={popoverRef}
        className="shelf-popover shelf-popover--portal"
        role="menu"
        style={{ top: menuPos.top, left: menuPos.left }}
        onClick={e => e.stopPropagation()}
      >
        <div className="shelf-popover__header">Move to Shelf</div>
        <div className="shelf-popover__list">
          {SHELF_OPTIONS.map(opt => {
            const isSelected = currentStatus === opt.id;
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                className={`shelf-popover__item ${isSelected ? 'shelf-popover__item--active' : ''}`}
                onClick={e => handleSelect(opt.id, e)}
              >
                <Icon size={15} style={{ color: opt.color }} />
                <span className="shelf-popover__item-label">{opt.label}</span>
                {isSelected && (
                  <Check size={13} className="shelf-popover__check" style={{ color: opt.color }} />
                )}
              </button>
            );
          })}
          {currentStatus && (
            <button
              type="button"
              className="shelf-popover__item shelf-popover__item--remove"
              onClick={e => handleSelect(null, e)}
            >
              <Trash2 size={14} />
              <span>Remove from Shelf</span>
            </button>
          )}
        </div>
      </div>,
      document.body
    );
  };

  // 1. DETAIL PAGE BUTTON VARIANT
  if (variant === 'button') {
    return (
      <div className={`shelf-selector-btn-wrap ${className}`} ref={containerRef}>
        <div className="shelf-selector-btn-group">
          <button
            type="button"
            className={`btn ${currentStatus ? 'btn--secondary shelf-selector-btn--active' : 'btn--ghost'}`}
            onClick={handleQuickToggle}
            aria-label={currentStatus ? `In shelf: ${activeOption?.label}` : 'Add to watchlist'}
          >
            {activeOption ? (
              <>
                <activeOption.icon size={18} style={{ color: activeOption.color }} />
                <span>{activeOption.shortLabel}</span>
              </>
            ) : (
              <>
                <Bookmark size={18} />
                <span>Add to Shelf</span>
              </>
            )}
          </button>
          <button
            type="button"
            className={`btn ${currentStatus ? 'btn--secondary' : 'btn--ghost'} shelf-selector-chevron-btn`}
            onClick={toggleMenu}
            aria-expanded={open}
            aria-label="Select shelf status"
          >
            <ChevronDown size={15} />
          </button>
        </div>

        {renderPopover()}
      </div>
    );
  }

  // 2. INLINE DROPDOWN VARIANT (used in Watchlist shelf manager)
  if (variant === 'dropdown') {
    return (
      <div className={`shelf-dropdown-wrap ${className}`} ref={containerRef}>
        <button
          type="button"
          className={`shelf-dropdown-trigger ${open ? 'shelf-dropdown-trigger--open' : ''}`}
          onClick={toggleMenu}
          aria-expanded={open}
        >
          <span className="shelf-dropdown-left">
            {activeOption ? (
              <>
                <span className="shelf-dropdown-dot" style={{ background: activeOption.color }} />
                <span>{activeOption.shortLabel}</span>
              </>
            ) : (
              <>
                <Bookmark size={13} />
                <span>Move to Shelf</span>
              </>
            )}
          </span>
          <ChevronDown
            size={13}
            className={`shelf-dropdown-chevron ${open ? 'is-open' : ''}`}
          />
        </button>

        {renderPopover()}
      </div>
    );
  }

  // 3. CARD BADGE VARIANT (top-right of MediaCard)
  return (
    <div className={`shelf-card-badge-container ${className}`} ref={containerRef}>
      <button
        type="button"
        className={`shelf-card-btn ${currentStatus ? 'shelf-card-btn--active' : ''}`}
        aria-label={currentStatus ? `In shelf: ${activeOption?.label}. Click to change` : 'Add to shelf'}
        title={currentStatus ? `Shelf: ${activeOption?.label} (Click to change)` : 'Add to Watchlist'}
        onClick={handleQuickToggle}
      >
        {activeOption ? (
          <activeOption.icon size={15} style={{ color: activeOption.color }} />
        ) : (
          <Bookmark size={14} />
        )}
      </button>

      {renderPopover()}
    </div>
  );
}
