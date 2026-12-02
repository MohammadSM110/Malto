import React, { useState } from 'react';
import {
  Leaf,
  Coins,
  BookOpen,
  Recycle,
  Target,
  Award,
  Plus,
  CheckCircle2,
  Clock,
  Edit3,
  Save,
  Info,
  TrendingUp,
} from 'lucide-react';
import {
  EnvironmentalLogDoc,
  EnvironmentalLogType,
  ImpactConfigDoc,
  ImpactGoals,
} from '../../types/backend.ts';
import {
  ComputedUserImpact,
  computeGoalProgress,
  formatToman,
} from '../../lib/impactCalculator.ts';
import { createEnvironmentalLog } from '../../lib/firestoreService.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { toPersianDigits } from '../../design-system/utils/persian.ts';
import { Badge } from '../../design-system/components/Badge.tsx';
import { Button } from '../../design-system/components/Button.tsx';
import { formatJalaliDate, getEnvLogStatusMeta } from './types.ts';

interface ImpactAndGoalsPageProps {
  userId: string;
  userName: string;
  impact: ComputedUserImpact;
  goals: ImpactGoals;
  config: ImpactConfigDoc;
  envLogs: EnvironmentalLogDoc[];
  onToast: (msg: string) => void;
}

export const ImpactAndGoalsPage: React.FC<ImpactAndGoalsPageProps> = ({
  userId,
  userName,
  impact,
  goals,
  config,
  envLogs,
  onToast,
}) => {
  const { updateImpactGoals } = useAuth();
  const [historyMode, setHistoryMode] = useState<'monthly' | 'yearly'>('monthly');

  // Edit goals state
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [monthlyBooksTarget, setMonthlyBooksTarget] = useState(String(goals.monthlyBooksTarget));
  const [annualBooksTarget, setAnnualBooksTarget] = useState(String(goals.annualBooksTarget));
  const [monthlyPaperKgTarget, setMonthlyPaperKgTarget] = useState(String(goals.monthlyPaperKgTarget));
  const [annualPaperKgTarget, setAnnualPaperKgTarget] = useState(String(goals.annualPaperKgTarget));
  const [monthlyEconTarget, setMonthlyEconTarget] = useState(
    String(goals.monthlyEconomicTargetToman || '')
  );
  const [annualEconTarget, setAnnualEconTarget] = useState(
    String(goals.annualEconomicTargetToman || '')
  );
  const [isSavingGoals, setIsSavingGoals] = useState(false);

  // Environmental log form
  const [isLogFormOpen, setIsLogFormOpen] = useState(false);
  const [logType, setLogType] = useState<EnvironmentalLogType>('paper_recycling');
  const [logTitle, setLogTitle] = useState('');
  const [logBooksCount, setLogBooksCount] = useState('3');
  const [logWeightKg, setLogWeightKg] = useState('');
  const [logDesc, setLogDesc] = useState('');
  const [isSubmittingLog, setIsSubmittingLog] = useState(false);

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingGoals(true);
    try {
      await updateImpactGoals({
        monthlyBooksTarget: Math.max(1, Number(monthlyBooksTarget) || 5),
        annualBooksTarget: Math.max(1, Number(annualBooksTarget) || 40),
        monthlyPaperKgTarget: Math.max(0.5, Number(monthlyPaperKgTarget) || 5),
        annualPaperKgTarget: Math.max(1, Number(annualPaperKgTarget) || 50),
        monthlyEconomicTargetToman: monthlyEconTarget ? Math.max(0, Number(monthlyEconTarget)) : 0,
        annualEconomicTargetToman: annualEconTarget ? Math.max(0, Number(annualEconTarget)) : 0,
      });
      setIsEditingGoals(false);
      onToast('اهداف شما ذخیره شد.');
    } catch {
      onToast('اهداف ذخیره نشد. دوباره امتحان کنید.');
    } finally {
      setIsSavingGoals(false);
    }
  };

  const handleCreateEnvLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (logTitle.trim().length < 3) {
      onToast('عنوان مشارکت را بنویسید.');
      return;
    }
    setIsSubmittingLog(true);
    try {
      await createEnvironmentalLog({
        userId,
        userName,
        type: logType,
        title: logTitle.trim(),
        description: logDesc.trim(),
        booksCount: logType === 'book_donation' ? Math.max(1, Number(logBooksCount) || 1) : 0,
        actualWeightKg: logWeightKg ? Math.max(0.1, Number(logWeightKg)) : undefined,
        config,
      });
      setLogTitle('');
      setLogWeightKg('');
      setLogDesc('');
      setIsLogFormOpen(false);
      onToast('ثبت شد و پس از تایید به آمار شما اضافه می‌شود.');
    } catch {
      onToast('ثبت نشد. دوباره امتحان کنید.');
    } finally {
      setIsSubmittingLog(false);
    }
  };

  const goalItems = [
    {
      id: 'm-books',
      title: 'هدف ماهانه اهدای کتاب',
      current: impact.currentMonthBooks,
      target: goals.monthlyBooksTarget,
      unit: 'جلد',
      color: 'bg-[#2563EB]',
    },
    {
      id: 'y-books',
      title: 'هدف سالانه اهدای کتاب',
      current: impact.currentYearBooks,
      target: goals.annualBooksTarget,
      unit: 'جلد',
      color: 'bg-indigo-600',
    },
    {
      id: 'm-paper',
      title: 'هدف ماهانه بازیافت کاغذ و کتاب',
      current: impact.currentMonthPaperKg,
      target: goals.monthlyPaperKgTarget,
      unit: 'کیلوگرم',
      color: 'bg-emerald-600',
    },
    {
      id: 'y-paper',
      title: 'هدف سالانه بازیافت کاغذ و کتاب',
      current: impact.currentYearPaperKg,
      target: goals.annualPaperKgTarget,
      unit: 'کیلوگرم',
      color: 'bg-teal-600',
    },
  ];

  if (goals.monthlyEconomicTargetToman && goals.monthlyEconomicTargetToman > 0) {
    goalItems.push({
      id: 'm-econ',
      title: 'هدف ماهانه صرفه‌جویی اقتصادی (برآوردی)',
      current: impact.currentMonthEconomicToman,
      target: goals.monthlyEconomicTargetToman,
      unit: 'تومان',
      color: 'bg-amber-600',
    });
  }
  if (goals.annualEconomicTargetToman && goals.annualEconomicTargetToman > 0) {
    goalItems.push({
      id: 'y-econ',
      title: 'هدف سالانه صرفه‌جویی اقتصادی (برآوردی)',
      current: impact.currentYearEconomicToman,
      target: goals.annualEconomicTargetToman,
      unit: 'تومان',
      color: 'bg-orange-600',
    });
  }

  return (
    <div className="flex flex-col gap-5 text-start">
      {/* 1. ECONOMIC IMPACT */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Coins size={18} className="text-amber-600" />
            <h2 className="text-sm font-bold text-[#0F172A]">تاثیر اقتصادی شما</h2>
          </div>
          <Badge variant="warning" size="sm">
            برآوردی
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE]">
            <span className="text-[11px] text-[#1E40AF] font-semibold block">ارزش هدایای داده‌شده</span>
            <span className="text-base font-black text-[#0F172A] font-num block mt-1">
              {formatToman(impact.donatedValueToman)}
            </span>
            <span className="text-[11px] text-[#475569] font-num">
              {toPersianDigits(impact.donatedTransferredCount)} هدیه واگذارشده
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
            <span className="text-[11px] text-emerald-800 font-semibold block">ارزش هدایای دریافتی</span>
            <span className="text-base font-black text-[#0F172A] font-num block mt-1">
              {formatToman(impact.receivedValueToman)}
            </span>
            <span className="text-[11px] text-[#475569] font-num">
              {toPersianDigits(impact.receivedTransferredCount)} دریافت موفق
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
            <span className="text-[11px] text-amber-900 font-semibold block">کل صرفه‌جویی</span>
            <span className="text-base font-black text-[#0F172A] font-num block mt-1">
              {formatToman(impact.totalEconomicContributionToman)}
            </span>
            <span className="text-[11px] text-[#475569] font-num">صرفه‌جویی بدون معامله</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="text-[11px] text-[#475569] font-semibold block">انتقال‌های موفق</span>
            <span className="text-xl font-black text-[#2563EB] font-num block mt-1">
              {toPersianDigits(impact.totalTransferredCount)}
            </span>
            <span className="text-[11px] text-[#64748B]">بدون شمارش تکراری</span>
          </div>
        </div>

        {(config.communityTotalItemsTransferred || 0) > 0 && (
          <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#334155] flex flex-wrap items-center justify-between gap-2">
            <span>آمار کل جامعه مالتو:</span>
            <span className="font-bold text-[#0F172A] font-num">
              {toPersianDigits(config.communityTotalItemsTransferred)} انتقال موفق •{' '}
              {toPersianDigits(config.communityTotalPaperKg || 0)} کیلوگرم کاغذ و کتاب
            </span>
          </div>
        )}

        <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#475569] flex items-start gap-2">
          <Info size={14} className="text-[#2563EB] shrink-0 mt-0.5" />
          <span>
            در مالتو خریدوفروشی انجام نمی‌شود. این مبلغ‌ها فقط برآورد کلی برای نمایش صرفه‌جویی خانوارها هستند.
          </span>
        </div>
      </section>

      {/* 2. ENVIRONMENTAL IMPACT */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Leaf size={18} className="text-emerald-600" />
            <h2 className="text-sm font-bold text-[#0F172A]">تاثیر زیست‌محیطی</h2>
          </div>
          <Button
            variant={isLogFormOpen ? 'outline' : 'primary'}
            size="sm"
            startIcon={<Plus size={14} />}
            onClick={() => setIsLogFormOpen((v) => !v)}
          >
            {isLogFormOpen ? 'بستن فرم' : 'ثبت مشارکت بازیافت / کتاب'}
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-sky-900">
              <span className="inline-flex items-center gap-1">
                <BookOpen size={14} />
                <span>کتاب‌های اهدایی (استفاده مجدد)</span>
              </span>
            </div>
            <p className="text-lg font-black text-[#0F172A] font-num">
              {toPersianDigits(impact.reusedBooksCount)} جلد
            </p>
            <p className="text-[11px] text-sky-800 font-num">
              معادل {toPersianDigits(impact.reusedBooksKg)} کیلوگرم (تاییدشده:{' '}
              {toPersianDigits(impact.reusedBooksVerifiedKg)} • برآوردی:{' '}
              {toPersianDigits(impact.reusedBooksEstimatedKg)})
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
              <span className="inline-flex items-center gap-1">
                <Recycle size={14} />
                <span>مشارکت بازیافت کاغذ</span>
              </span>
            </div>
            <p className="text-lg font-black text-[#0F172A] font-num">
              {toPersianDigits(impact.paperRecyclingContributionsCount)} نوبت
            </p>
            <p className="text-[11px] text-emerald-800 font-num">
              معادل {toPersianDigits(impact.recycledPaperKg)} کیلوگرم (تاییدشده:{' '}
              {toPersianDigits(impact.recycledPaperVerifiedKg)} • برآوردی:{' '}
              {toPersianDigits(impact.recycledPaperEstimatedKg)})
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 space-y-1">
            <span className="text-xs font-semibold text-teal-900 block">جمع کل کاغذ و کتاب بازگشتی</span>
            <p className="text-lg font-black text-teal-700 font-num">
              {toPersianDigits(impact.totalPaperAndBooksKg)} کیلوگرم
            </p>
            <p className="text-[11px] text-teal-800 font-num">
              {impact.pendingLogsCount > 0
                ? `${toPersianDigits(impact.pendingLogsCount)} مورد (${toPersianDigits(
                    impact.pendingPaperKg
                  )} ک‌گ) در انتظار تایید`
                : 'همه موارد تایید شده‌اند'}
            </p>
          </div>
        </div>

        {/* Submit Environmental Contribution Form */}
        {isLogFormOpen && (
          <form
            onSubmit={handleCreateEnvLog}
            className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#BFDBFE] space-y-3"
          >
            <h3 className="text-xs font-bold text-[#0F172A]">ثبت اهدای کتاب یا تحویل کاغذ</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-[#0F172A]">نوع مشارکت</label>
                <select
                  value={logType}
                  onChange={(e) => setLogType(e.target.value as EnvironmentalLogType)}
                  className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs"
                >
                  <option value="paper_recycling">تحویل کاغذ یا مقوا برای بازیافت</option>
                  <option value="book_donation">اهدای کتاب</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-[#0F172A]">عنوان *</label>
                <input
                  type="text"
                  value={logTitle}
                  onChange={(e) => setLogTitle(e.target.value)}
                  placeholder="مثلاً تحویل جزوه‌های درسی یا کاغذ باطله"
                  className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs"
                  required
                />
              </div>

              {logType === 'book_donation' && (
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-[#0F172A]">تعداد کتاب (جلد)</label>
                  <input
                    type="number"
                    min={1}
                    value={logBooksCount}
                    onChange={(e) => setLogBooksCount(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs font-num"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-[#0F172A]">
                  وزن واقعی (کیلوگرم - اختیاری)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  value={logWeightKg}
                  onChange={(e) => setLogWeightKg(e.target.value)}
                  placeholder={`خالی = برآورد استاندارد (${toPersianDigits(
                    logType === 'book_donation'
                      ? config.defaultBookWeightKg
                      : config.defaultPaperBundleWeightKg
                  )} ک‌گ)`}
                  className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs font-num"
                />
              </div>
            </div>

            <input
              type="text"
              value={logDesc}
              onChange={(e) => setLogDesc(e.target.value)}
              placeholder="توضیحات بیشتر (اختیاری)"
              className="w-full h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs"
            />

            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="sm" isLoading={isSubmittingLog}>
                ثبت گزارش
              </Button>
            </div>
          </form>
        )}

        {/* Recent Environmental Logs */}
        {envLogs.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
            <h3 className="text-xs font-bold text-[#0F172A]">سوابق زیست‌محیطی شما</h3>
            <div className="flex flex-col gap-2">
              {envLogs.slice(0, 5).map((log) => {
                const stMeta = getEnvLogStatusMeta(log.status);
                const kg = log.actualWeightKg ?? log.estimatedWeightKg;
                return (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#0F172A] block">{log.title}</span>
                      <span className="text-[11px] text-[#64748B] font-num">
                        {log.type === 'book_donation'
                          ? `${toPersianDigits(log.booksCount)} جلد کتاب`
                          : 'بازیافت کاغذ'}{' '}
                        • {toPersianDigits(kg)} کیلوگرم (
                        {log.isWeightEstimated ? 'برآوردی' : 'وزن واقعی'}) •{' '}
                        {formatJalaliDate(log.contributionDate)}
                      </span>
                    </div>
                    <Badge variant={stMeta.variant} size="sm">
                      {stMeta.label}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 3. PERSONAL GOALS */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target size={18} className="text-[#2563EB]" />
            <h2 className="text-sm font-bold text-[#0F172A]">هدف‌گذاری شخصی و پیشرفت</h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            startIcon={<Edit3 size={13} />}
            onClick={() => setIsEditingGoals((v) => !v)}
          >
            {isEditingGoals ? 'انصراف' : 'ویرایش اهداف'}
          </Button>
        </div>

        {isEditingGoals && (
          <form
            onSubmit={handleSaveGoals}
            className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#BFDBFE] grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#0F172A]">هدف ماهانه کتاب (جلد)</label>
              <input
                type="number"
                min={1}
                value={monthlyBooksTarget}
                onChange={(e) => setMonthlyBooksTarget(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs font-num"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#0F172A]">هدف سالانه کتاب (جلد)</label>
              <input
                type="number"
                min={1}
                value={annualBooksTarget}
                onChange={(e) => setAnnualBooksTarget(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs font-num"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#0F172A]">هدف ماهانه کاغذ (کیلوگرم)</label>
              <input
                type="number"
                step="0.5"
                min={0.5}
                value={monthlyPaperKgTarget}
                onChange={(e) => setMonthlyPaperKgTarget(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs font-num"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#0F172A]">هدف سالانه کاغذ (کیلوگرم)</label>
              <input
                type="number"
                step="1"
                min={1}
                value={annualPaperKgTarget}
                onChange={(e) => setAnnualPaperKgTarget(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs font-num"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#0F172A]">
                هدف ماهانه اقتصادی (تومان - اختیاری)
              </label>
              <input
                type="number"
                min={0}
                step={100000}
                value={monthlyEconTarget}
                onChange={(e) => setMonthlyEconTarget(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs font-num"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#0F172A]">
                هدف سالانه اقتصادی (تومان - اختیاری)
              </label>
              <input
                type="number"
                min={0}
                step={500000}
                value={annualEconTarget}
                onChange={(e) => setAnnualEconTarget(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs font-num"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end pt-1">
              <Button type="submit" variant="primary" size="sm" isLoading={isSavingGoals} startIcon={<Save size={14} />}>
                ذخیره اهداف
              </Button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {goalItems.map((g) => {
            const prog = computeGoalProgress(g.current, g.target);
            return (
              <div key={g.id} className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0F172A]">{g.title}</span>
                  <span className="font-black text-[#2563EB] font-num">
                    {toPersianDigits(prog.percentage)}٪
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${g.color}`}
                    style={{ width: `${prog.percentage}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#64748B] font-num">
                  <span>
                    عملکرد: {g.unit === 'تومان' ? formatToman(g.current) : `${toPersianDigits(g.current)} ${g.unit}`} از{' '}
                    {g.unit === 'تومان' ? formatToman(g.target) : `${toPersianDigits(g.target)} ${g.unit}`}
                  </span>
                  <span>
                    {prog.isComplete
                      ? 'تکمیل شد!'
                      : `باقی‌مانده: ${
                          g.unit === 'تومان'
                            ? formatToman(prog.remaining)
                            : `${toPersianDigits(prog.remaining)} ${g.unit}`
                        }`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. MONTHLY & YEARLY HISTORY + MILESTONES */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp size={18} className="text-[#2563EB]" />
            <h2 className="text-sm font-bold text-[#0F172A]">تاریخچه عملکرد و دستاوردها</h2>
          </div>
          <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setHistoryMode('monthly')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                historyMode === 'monthly' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#64748B]'
              }`}
            >
              ماهانه
            </button>
            <button
              type="button"
              onClick={() => setHistoryMode('yearly')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                historyMode === 'yearly' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-[#64748B]'
              }`}
            >
              سالانه
            </button>
          </div>
        </div>

        {/* History table */}
        {(historyMode === 'monthly' ? impact.monthlyHistory : impact.yearlyHistory).length === 0 ? (
          <p className="text-xs text-[#64748B] p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] text-center">
            هنوز سابقه‌ای برای نمایش وجود ندارد.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-2.5 px-3">{historyMode === 'monthly' ? 'ماه' : 'سال'}</th>
                  <th className="py-2.5 px-3">اهدای موفق</th>
                  <th className="py-2.5 px-3">دریافت موفق</th>
                  <th className="py-2.5 px-3">کتاب (جلد)</th>
                  <th className="py-2.5 px-3">بازیافت (ک‌گ)</th>
                  <th className="py-2.5 px-3">ارزش برآوردی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] font-num">
                {historyMode === 'monthly'
                  ? impact.monthlyHistory.map((m) => (
                      <tr key={m.monthKey}>
                        <td className="py-2.5 px-3 font-semibold text-[#0F172A]">{m.monthLabel}</td>
                        <td className="py-2.5 px-3">{toPersianDigits(m.donatedItems)}</td>
                        <td className="py-2.5 px-3">{toPersianDigits(m.receivedItems)}</td>
                        <td className="py-2.5 px-3">{toPersianDigits(m.booksDonated)}</td>
                        <td className="py-2.5 px-3">{toPersianDigits(Number(m.paperRecycledKg.toFixed(2)))}</td>
                        <td className="py-2.5 px-3">{formatToman(m.economicValueToman)}</td>
                      </tr>
                    ))
                  : impact.yearlyHistory.map((y) => (
                      <tr key={y.yearKey}>
                        <td className="py-2.5 px-3 font-semibold text-[#0F172A]">{y.yearLabel}</td>
                        <td className="py-2.5 px-3">{toPersianDigits(y.donatedItems)}</td>
                        <td className="py-2.5 px-3">{toPersianDigits(y.receivedItems)}</td>
                        <td className="py-2.5 px-3">{toPersianDigits(y.booksDonated)}</td>
                        <td className="py-2.5 px-3">{toPersianDigits(Number(y.paperRecycledKg.toFixed(2)))}</td>
                        <td className="py-2.5 px-3">{formatToman(y.economicValueToman)}</td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Milestones */}
        <div className="pt-2 border-t border-[#F1F5F9] space-y-3">
          <div className="flex items-center gap-2">
            <Award size={16} className="text-amber-600" />
            <h3 className="text-xs font-bold text-[#0F172A]">نشان‌ها و دستاوردهای شخصی</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {impact.milestones.map((m) => (
              <div
                key={m.id}
                className={`p-3.5 rounded-2xl border flex items-start justify-between gap-3 ${
                  m.achieved
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    {m.achieved ? (
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    ) : (
                      <Clock size={14} className="text-[#94A3B8] shrink-0" />
                    )}
                    <span className="text-xs font-bold text-[#0F172A]">{m.title}</span>
                  </div>
                  <p className="text-[11px] text-[#64748B]">{m.description}</p>
                </div>
                <Badge variant={m.achieved ? 'success' : 'neutral'} size="sm" className="font-num shrink-0">
                  {toPersianDigits(m.progressText)}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
