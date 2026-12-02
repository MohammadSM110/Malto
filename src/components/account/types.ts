import { ItemStatus, RequestStatus, ReportStatus, SupportTicketStatus, EnvironmentalLogStatus } from '../../types/backend.ts';

export type AccountSubpage =
  | 'overview'
  | 'personal-info'
  | 'listings'
  | 'saved'
  | 'history'
  | 'requests'
  | 'reports'
  | 'support'
  | 'impact'
  | 'settings'
  | 'terms'
  | 'about';

export const ACCOUNT_SUBPAGE_TITLES: Record<AccountSubpage, string> = {
  overview: 'حساب کاربری',
  'personal-info': 'اطلاعات شخصی',
  listings: 'آگهی‌های من',
  saved: 'نشان‌شده‌ها',
  history: 'بازدیدهای اخیر',
  requests: 'درخواست‌های من',
  reports: 'گزارش‌های من',
  support: 'پشتیبانی',
  impact: 'تاثیر من و اهداف',
  settings: 'تنظیمات',
  terms: 'قوانین مالتو',
  about: 'درباره مالتو',
};

export function maskMobileNumber(phone?: string | null): string {
  if (!phone) return 'ثبت‌نشده';
  const clean = phone.trim();
  if (clean.length < 7) return clean;
  return `${clean.slice(0, 4)}***${clean.slice(-4)}`;
}

export function formatJalaliDate(iso?: string | null, withTime = false): string {
  if (!iso) return 'نامشخص';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'نامشخص';
    if (withTime) {
      return d.toLocaleDateString('fa-IR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    return d.toLocaleDateString('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return 'نامشخص';
  }
}

export function getItemStatusMeta(status?: ItemStatus): {
  label: string;
  variant: 'success' | 'warning' | 'neutral' | 'error' | 'brand';
} {
  switch (status) {
    case 'available':
      return { label: 'فعال', variant: 'success' };
    case 'pending':
      return { label: 'در انتظار تایید', variant: 'warning' };
    case 'reserved':
      return { label: 'رزرو شده', variant: 'brand' };
    case 'given':
      return { label: 'واگذارشده', variant: 'neutral' };
    case 'inactive':
      return { label: 'غیرفعال', variant: 'neutral' };
    case 'expired':
      return { label: 'منقضی', variant: 'warning' };
    case 'rejected':
      return { label: 'رد شده', variant: 'error' };
    default:
      return { label: 'فعال', variant: 'success' };
  }
}

export function getRequestStatusMeta(status: RequestStatus): {
  label: string;
  variant: 'success' | 'warning' | 'neutral' | 'error' | 'brand';
} {
  switch (status) {
    case 'pending':
      return { label: 'در انتظار', variant: 'warning' };
    case 'accepted':
      return { label: 'تایید شده', variant: 'brand' };
    case 'completed':
      return { label: 'تحویل شده', variant: 'success' };
    case 'declined':
    case 'rejected':
      return { label: 'رد شده', variant: 'error' };
    case 'cancelled':
      return { label: 'لغو شده', variant: 'neutral' };
    default:
      return { label: 'نامشخص', variant: 'neutral' };
  }
}

export function getReportStatusMeta(status: ReportStatus): {
  label: string;
  variant: 'success' | 'warning' | 'neutral' | 'error' | 'brand';
} {
  switch (status) {
    case 'submitted':
      return { label: 'ثبت‌شده', variant: 'neutral' };
    case 'under_review':
      return { label: 'در حال بررسی', variant: 'warning' };
    case 'resolved':
      return { label: 'رسیدگی شده', variant: 'success' };
    case 'dismissed':
      return { label: 'بسته شده', variant: 'error' };
    default:
      return { label: 'ثبت‌شده', variant: 'neutral' };
  }
}

export function getTicketStatusMeta(status: SupportTicketStatus): {
  label: string;
  variant: 'success' | 'warning' | 'neutral' | 'error' | 'brand';
} {
  switch (status) {
    case 'open':
      return { label: 'باز', variant: 'brand' };
    case 'in_progress':
      return { label: 'در حال پیگیری', variant: 'warning' };
    case 'waiting_user':
      return { label: 'پاسخ داده شده', variant: 'success' };
    case 'resolved':
      return { label: 'حل شده', variant: 'success' };
    case 'closed':
      return { label: 'بسته شده', variant: 'neutral' };
    default:
      return { label: 'باز', variant: 'brand' };
  }
}

export function getEnvLogStatusMeta(status: EnvironmentalLogStatus): {
  label: string;
  variant: 'success' | 'warning' | 'error';
} {
  switch (status) {
    case 'verified':
      return { label: 'تایید شده', variant: 'success' };
    case 'pending_verification':
      return { label: 'در انتظار تایید', variant: 'warning' };
    case 'rejected':
      return { label: 'رد شده', variant: 'error' };
  }
}
