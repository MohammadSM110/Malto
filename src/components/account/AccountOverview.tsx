import React from 'react';
import {
  User,
  Package,
  Bookmark,
  History,
  Send,
  Flag,
  LifeBuoy,
  Leaf,
  Settings,
  ChevronLeft,
  ShieldCheck,
  MapPin,
  Calendar,
  Phone,
  Edit3,
  Coins,
  BookOpen,
  Sparkles,
  Lock,
} from 'lucide-react';
import { UserProfile, UserPrivateDoc, ImpactGoals } from '../../types/backend.ts';
import { ComputedUserImpact, ProfileCompletionResult, formatToman, computeGoalProgress } from '../../lib/impactCalculator.ts';
import { toPersianDigits } from '../../design-system/utils/persian.ts';
import { Button } from '../../design-system/components/Button.tsx';
import { Badge } from '../../design-system/components/Badge.tsx';
import { AccountSubpage, formatJalaliDate, maskMobileNumber } from './types.ts';

interface AccountOverviewProps {
  userProfile: UserProfile;
  userPrivate: UserPrivateDoc | null;
  completion: ProfileCompletionResult;
  impact: ComputedUserImpact;
  goals: ImpactGoals;
  counts: {
    myListings: number;
    savedItems: number;
    recentlyViewed: number;
    myRequests: number;
    myReports: number;
    openTickets: number;
  };
  onNavigate: (subpage: AccountSubpage) => void;
}

export const AccountOverview: React.FC<AccountOverviewProps> = ({
  userProfile,
  userPrivate,
  completion,
  impact,
  goals,
  counts,
  onNavigate,
}) => {
  const phone = userPrivate?.phoneNumber || userProfile.phoneNumber;
  const isPhoneVerified = Boolean(userPrivate?.phoneVerified || userProfile.phoneVerified);
  const paperProgress = computeGoalProgress(impact.currentMonthPaperKg, goals.monthlyPaperKgTarget);
  const booksProgress = computeGoalProgress(impact.currentMonthBooks, goals.monthlyBooksTarget);

  const navCards: Array<{
    id: AccountSubpage;
    title: string;
    subtitle: string;
    badge?: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: 'listings',
      title: 'آگهی‌های من',
      subtitle: 'مدیریت آگهی‌های فعال و واگذارشده',
      badge: `${toPersianDigits(counts.myListings)} مورد`,
      icon: <Package size={18} />,
      accent: 'bg-[#EFF6FF] text-[#2563EB]',
    },
    {
      id: 'requests',
      title: 'درخواست‌های من',
      subtitle: 'پیگیری درخواست‌ها و ثبت تحویل',
      badge: `${toPersianDigits(counts.myRequests)} درخواست`,
      icon: <Send size={18} />,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      id: 'saved',
      title: 'نشان‌شده‌ها',
      subtitle: 'آگهی‌هایی که ذخیره کرده‌اید',
      badge: `${toPersianDigits(counts.savedItems)} آگهی`,
      icon: <Bookmark size={18} />,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      id: 'history',
      title: 'بازدیدهای اخیر',
      subtitle: 'آگهی‌هایی که اخیراً دیده‌اید',
      badge: `${toPersianDigits(counts.recentlyViewed)} بازدید`,
      icon: <History size={18} />,
      accent: 'bg-slate-100 text-slate-700',
    },
    {
      id: 'reports',
      title: 'گزارش‌های من',
      subtitle: 'پیگیری گزارش‌های ارسالی',
      badge: counts.myReports > 0 ? `${toPersianDigits(counts.myReports)} گزارش` : undefined,
      icon: <Flag size={18} />,
      accent: 'bg-rose-50 text-rose-600',
    },
    {
      id: 'support',
      title: 'پشتیبانی',
      subtitle: 'ارسال پیام و پیگیری تیکت‌ها',
      badge: counts.openTickets > 0 ? `${toPersianDigits(counts.openTickets)} فعال` : undefined,
      icon: <LifeBuoy size={18} />,
      accent: 'bg-teal-50 text-teal-600',
    },
    {
      id: 'personal-info',
      title: 'اطلاعات شخصی',
      subtitle: 'نام، عکس، موبایل و شهر',
      badge: `${toPersianDigits(completion.percentage)}٪ تکمیل`,
      icon: <User size={18} />,
      accent: 'bg-sky-50 text-sky-600',
    },
    {
      id: 'settings',
      title: 'تنظیمات',
      subtitle: 'اعلان‌ها، حریم خصوصی و خروج',
      icon: <Settings size={18} />,
      accent: 'bg-slate-100 text-slate-700',
    },
  ];

  return (
    <div className="flex flex-col gap-5 text-start">
      {/* 1. IDENTITY & ACCOUNT SUMMARY CARD */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            {userProfile.avatarUrl ? (
              <img
                src={userProfile.avatarUrl}
                alt={userProfile.displayName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-[#E2E8F0] shadow-xs shrink-0"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center font-black text-2xl shadow-xs shrink-0">
                {userProfile.displayName ? userProfile.displayName.charAt(0) : 'م'}
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-[#0F172A] truncate">
                  {userProfile.displayName || 'کاربر مالتو'}
                </h1>
                {isPhoneVerified ? (
                  <Badge variant="success" size="sm">
                    موبایل تاییدشده
                  </Badge>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('personal-info')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                  >
                    <span>تایید شماره موبایل</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1 font-num" title="شماره موبایل شما محرمانه است">
                  <Phone size={13} className="text-[#94A3B8]" />
                  <span dir="ltr">{maskMobileNumber(phone)}</span>
                  <Lock size={11} className="text-emerald-600" />
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} className="text-[#94A3B8]" />
                  <span>
                    {userProfile.city || 'تهران'}
                    {userProfile.district && userProfile.district !== 'انتخاب‌نشده'
                      ? ` • ${userProfile.district}`
                      : ''}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 font-num">
                  <Calendar size={13} className="text-[#94A3B8]" />
                  <span>عضویت: {formatJalaliDate(userProfile.createdAt)}</span>
                </span>
              </div>

              {userProfile.bio && (
                <p className="text-xs text-[#475569] line-clamp-2 pt-0.5">{userProfile.bio}</p>
              )}
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              startIcon={<Edit3 size={14} />}
              onClick={() => onNavigate('personal-info')}
              className="flex-1 sm:flex-initial"
            >
              ویرایش پروفایل
            </Button>
          </div>
        </div>

        {/* Profile Completion Progress */}
        <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#0F172A]">
              <ShieldCheck size={15} className="text-[#2563EB]" />
              <span>تکمیل پروفایل</span>
            </div>
            <span className="font-bold text-[#2563EB] font-num">
              {toPersianDigits(completion.percentage)}٪ ({toPersianDigits(completion.completedSteps)} از{' '}
              {toPersianDigits(completion.totalSteps)})
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
              style={{ width: `${completion.percentage}%` }}
            />
          </div>
          {completion.percentage < 100 && (
            <div className="flex items-center justify-between text-[11px] text-[#64748B]">
              <span>
                پیشنهاد: {completion.checks.find((c) => !c.completed)?.label || 'تکمیل مشخصات'}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('personal-info')}
                className="text-[#2563EB] font-semibold hover:underline cursor-pointer"
              >
                تکمیل اطلاعات
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 2. ORGANIZED ACCOUNT SECTIONS NAVIGATION GRID */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-[#0F172A]">بخش‌های حساب</h2>
          <span className="text-[11px] text-[#64748B]">اطلاعات شما محفوظ است</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {navCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="group bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#BFDBFE] rounded-2xl p-4 flex items-center justify-between gap-3 transition-all text-start cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.accent}`}>
                  {card.icon}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] truncate">
                      {card.title}
                    </h3>
                    {card.badge && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] font-num shrink-0">
                        {card.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64748B] truncate mt-0.5">{card.subtitle}</p>
                </div>
              </div>
              <ChevronLeft
                size={16}
                className="text-[#94A3B8] group-hover:text-[#2563EB] transition-colors shrink-0"
              />
            </button>
          ))}
        </div>
      </section>

      {/* 3. SOCIAL & ENVIRONMENTAL IMPACT SPOTLIGHT */}
      <section className="rounded-3xl p-5 sm:p-6 bg-linear-to-br from-[#0F172A] via-[#1E293B] to-[#0F3D2E] text-white shadow-sm flex flex-col gap-4 border border-slate-800">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-0.5 rounded-full">
              <Leaf size={13} />
              <span>تاثیر اقتصادی و زیست‌محیطی شما</span>
            </div>
            <h2 className="text-base sm:text-lg font-black">
              تاثیر شما در مالتو
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-white/8 border border-white/10">
            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
              <span className="inline-flex items-center gap-1">
                <Coins size={13} className="text-amber-300" />
                <span>صرفه‌جویی برآوردی</span>
              </span>
            </div>
            <p className="text-base sm:text-lg font-black text-white font-num">
              {formatToman(impact.totalEconomicContributionToman)}
            </p>
            <p className="text-[11px] text-slate-300 mt-0.5 font-num">
              {toPersianDigits(impact.totalTransferredCount)} انتقال موفق
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/8 border border-white/10">
            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
              <span className="inline-flex items-center gap-1">
                <BookOpen size={13} className="text-sky-300" />
                <span>کتاب‌های اهدایی</span>
              </span>
            </div>
            <p className="text-base sm:text-lg font-black text-white font-num">
              {toPersianDigits(impact.reusedBooksCount)} جلد
            </p>
            <p className="text-[11px] text-slate-300 mt-0.5 font-num">
              هدف این ماه: {toPersianDigits(booksProgress.percentage)}٪
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/8 border border-white/10">
            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
              <span className="inline-flex items-center gap-1">
                <Sparkles size={13} className="text-emerald-300" />
                <span>کاغذ و کتاب بازیافتی</span>
              </span>
            </div>
            <p className="text-base sm:text-lg font-black text-emerald-300 font-num">
              {toPersianDigits(impact.totalPaperAndBooksKg)} کیلوگرم
            </p>
            <p className="text-[11px] text-slate-300 mt-0.5 font-num">
              تایید شده: {toPersianDigits(impact.verifiedTotalKg)} ک‌گ • برآوردی:{' '}
              {toPersianDigits(impact.estimatedTotalKg)} ک‌گ
            </p>
          </div>
        </div>

        {/* Monthly Paper Goal Bar */}
        <div className="p-3 rounded-2xl bg-white/6 border border-white/10 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-200 font-medium">
              هدف کاغذ این ماه ({toPersianDigits(impact.currentMonthPaperKg)} از{' '}
              {toPersianDigits(goals.monthlyPaperKgTarget)} کیلوگرم)
            </span>
            <span className="font-bold text-emerald-300 font-num">
              {toPersianDigits(paperProgress.percentage)}٪
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${paperProgress.percentage}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('impact')}
          className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold bg-white text-[#0F172A] hover:bg-emerald-50 px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
        >
          <span>مشاهده آمار کامل</span>
          <ChevronLeft size={14} />
        </button>
      </section>
    </div>
  );
};
