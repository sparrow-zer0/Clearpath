import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Milestone } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sortMilestones(milestones: Milestone[]) {
  return [...milestones].sort((a, b) => {
    // 1. Uncompleted first
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    // 2. Sort by targetDate if available
    if (a.targetDate && b.targetDate) {
      return new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime();
    }
    
    // 3. If one has targetDate and other doesn't
    if (a.targetDate) return -1;
    if (b.targetDate) return 1;

    // 4. Fallback to percentage in title
    const getPercent = (title: string) => {
      const match = title.match(/(\d+)%/);
      return match ? parseInt(match[1]) : 0;
    };
    
    const aPercent = getPercent(a.title);
    const bPercent = getPercent(b.title);
    
    if (aPercent !== bPercent) {
      return aPercent - bPercent;
    }

    return a.title.localeCompare(b.title);
  });
}

export function sanitizeInput(input: string): string {
  if (!input) return '';
  // Strip HTML tags completely
  let sanitized = input.replace(/<[^>]*>?/gm, '');
  // Remove potential script injection patterns
  sanitized = sanitized.replace(/javascript:/gi, '');
  sanitized = sanitized.replace(/onclick|onerror|onmouseover|onload/gi, '');
  return sanitized.trim();
}

export function formatCurrency(amount: number, currency: string = 'USD', locale: string = 'en-US') {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
  }).format(amount);
}

export function formatPercent(value: number, locale: string = 'en-US') {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value / 100);
}

export function formatDate(date: string | Date, locale: string = 'en-US') {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}
