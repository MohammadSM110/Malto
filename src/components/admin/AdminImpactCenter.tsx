import React, { useEffect, useState } from 'react';
import {
  Leaf,
  Coins,
  Scale,
  CheckCircle2,
  XCircle,
  Save,
  AlertTriangle,
  Recycle,
  BookOpen,
} from 'lucide-react';
import { EnvironmentalLogDoc, ImpactConfigDoc } from '../../types/backend.ts';
import {
  saveImpactConfig,
  subscribeAllEnvironmentalLogsForAdmin,
  subscribeImpactConfig,
  verifyEnvironmentalLogForAdmin,
} from '../../lib/firestoreService.ts';
import { DEFAULT_IMPACT_CONFIG, formatToman } from '../../lib/impactCalculator.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { toPersianDigits } from '../../design-system/utils/persian.ts';

export const AdminImpactCenter: React.FC = () => {
  const { currentUser, signInWithGoogle } = useAuth();
  const [config, setConfig] = useState<ImpactConfigDoc>(DEFAULT_IMPACT_CONFIG);
  const [logs, setLogs] = useState<EnvironmentalLogDoc[]>([]);
  const [permissionWarning, setPermissionWarning] = useState(false);

  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [weightOverrides, setWeightOverrides] = useState<Record<string, string>>({});
  const [busyLogId, setBusyLogId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const unsubConfig = subscribeImpactConfig((cfg) => {
      setConfig(cfg);
    });

    const unsubLogs = subscribeAllEnvironmentalLogsForAdmin(
      (list) => {
        setLogs(list);
        setPermissionWarning(false);
      },
      () => {
        setPermissionWarning(true);
      }
    );

    return () => {
      unsubConfig();
      unsubLogs();
    };
  }, [currentUser?.uid]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);
    try {
      await saveImpactConfig(config);
      showToast('تنظیمات ذخیره شد.');
    } catch {
      showToast('خطا در ذخیره تنظیمات. با حساب گوگل مدیر وارد شوید.');
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleVerifyLog = async (
    log: EnvironmentalLogDoc,
    status: 'verified' | 'rejected'
  ) => {
    setBusyLogId(log.id);
    try {
      const overrideVal = weightOverrides[log.id];
      const numericWeight = overrideVal ? Number(overrideVal) : undefined;
      await verifyEnvironmentalLogForAdmin(log.id, {
        status,
        actualWeightKg: numericWeight && numericWeight > 0 ? numericWeight : undefined,
        rejectionReason:
          status === 'rejected' ? 'تایید نشد.' : undefined,
        userId: log.userId,
        title: log.title,
      });
      showToast(
        status === 'verified'
          ? `مشارکت «${log.title}» تایید شد.`
          : `مشارکت «${log.title}» رد شد.`
      );
    } catch {
      showToast('خطا در ثبت بررسی.');
    } finally {
      setBusyLogId(null);
    }
  };

  const categoryEntries = Object.keys(DEFAULT_IMPACT_CONFIG.categoryEconomicAverages);
  const verifiedLogsCount = logs.filter((l) => l.status === 'verified').length;
  const verifiedTotalKg = logs
    .filter((l) => l.status === 'verified')
    .reduce((acc, l) => acc + (l.actualWeightKg ?? l.estimatedWeightKg ?? 0), 0);

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {permissionWarning && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              برای تغییر تنظیمات و تایید مشارکت‌ها، با حساب گوگل مدیر وارد شوید.
            </span>
          </div>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs cursor-pointer"
          >
            ورود با حساب گوگل مدیر
          </button>
        </div>
      )}

      {/* Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 block">کل ثبت‌ها</span>
          <span className="text-xl font-black text-slate-900 mt-1 block">
            {toPersianDigits(logs.length)} مورد
          </span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 block">تایید شده</span>
          <span className="text-xl font-black text-emerald-600 mt-1 block">
            {toPersianDigits(verifiedLogsCount)} مورد
          </span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 block">وزن کل تایید شده</span>
          <span className="text-xl font-black text-blue-600 mt-1 block">
            {toPersianDigits(Number(verifiedTotalKg.toFixed(2)))} کیلوگرم
          </span>
        </div>
      </div>

      {/* Category Economic Averages & Weight Config */}
      <form
        onSubmit={handleSaveConfig}
        className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-amber-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                تنظیمات ارزش اقتصادی و وزن
              </h2>
              <p className="text-[11px] text-slate-500">
                برای برآورد صرفه‌جویی و محاسبه وزن کتاب و کاغذ
              </p>
            </div>
          </div>
          <button
            type="submit"
            disabled={isSavingConfig}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSavingConfig ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {categoryEntries.map((catId) => {
            const label =
              config.categoryLabels?.[catId] ||
              DEFAULT_IMPACT_CONFIG.categoryLabels?.[catId] ||
              catId;
            const val = config.categoryEconomicAverages[catId] ?? 0;
            return (
              <div key={catId} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <label className="text-xs font-semibold text-slate-800 block">{label}</label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={val}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      categoryEconomicAverages: {
                        ...prev.categoryEconomicAverages,
                        [catId]: Math.max(0, Number(e.target.value) || 0),
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <span className="text-[10px] text-slate-500 block">{formatToman(val)}</span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
            <label className="text-xs font-semibold text-emerald-900 flex items-center gap-1">
              <Scale className="w-3.5 h-3.5" />
              <span>وزن برآوردی هر جلد کتاب (ک‌گ)</span>
            </label>
            <input
              type="number"
              step="0.05"
              min={0.05}
              value={config.defaultBookWeightKg}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  defaultBookWeightKg: Math.max(0.05, Number(e.target.value) || 0.45),
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-emerald-200 bg-white text-xs"
            />
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
            <label className="text-xs font-semibold text-emerald-900 flex items-center gap-1">
              <Recycle className="w-3.5 h-3.5" />
              <span>وزن برآوردی هر بسته کاغذ (ک‌گ)</span>
            </label>
            <input
              type="number"
              step="0.1"
              min={0.1}
              value={config.defaultPaperBundleWeightKg}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  defaultPaperBundleWeightKg: Math.max(0.1, Number(e.target.value) || 2),
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-emerald-200 bg-white text-xs"
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <label className="text-xs font-semibold text-slate-800 block">
              کل انتقال‌های جامعه (اختیاری)
            </label>
            <input
              type="number"
              min={0}
              value={config.communityTotalItemsTransferred || 0}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  communityTotalItemsTransferred: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs"
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <label className="text-xs font-semibold text-slate-800 block">
              کل کاغذ حفظ‌شده جامعه (ک‌گ - اختیاری)
            </label>
            <input
              type="number"
              step="1"
              min={0}
              value={config.communityTotalPaperKg || 0}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  communityTotalPaperKg: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs"
            />
          </div>
        </div>
      </form>

      {/* Environmental Logs Moderation Queue */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Leaf className="w-5 h-5 text-emerald-600" />
          <h2 className="text-sm font-bold text-slate-900">تایید مشارکت‌های بازیافت کاغذ و کتاب</h2>
        </div>

        {logs.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">
            هنوز مشارکتی ثبت نشده است.
          </p>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => (
              <div
                key={log.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {log.type === 'book_donation' ? (
                      <BookOpen className="w-4 h-4 text-sky-600" />
                    ) : (
                      <Recycle className="w-4 h-4 text-emerald-600" />
                    )}
                    <span className="text-xs font-bold text-slate-900">{log.title}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        log.status === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : log.status === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {log.status === 'verified'
                        ? 'تایید شده'
                        : log.status === 'rejected'
                        ? 'رد شده'
                        : 'در انتظار تایید'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    کاربر: {log.userName} • وزن:{' '}
                    {toPersianDigits(log.actualWeightKg ?? log.estimatedWeightKg)} کیلوگرم (
                    {log.isWeightEstimated ? 'برآوردی' : 'دقیق'})
                    {log.booksCount > 0 ? ` • ${toPersianDigits(log.booksCount)} جلد کتاب` : ''}
                  </p>
                  {log.description && <p className="text-[11px] text-slate-500">{log.description}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    placeholder="وزن دقیق (ک‌گ)"
                    value={weightOverrides[log.id] ?? ''}
                    onChange={(e) =>
                      setWeightOverrides((prev) => ({ ...prev, [log.id]: e.target.value }))
                    }
                    className="w-32 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                  <button
                    type="button"
                    disabled={busyLogId === log.id || log.status === 'verified'}
                    onClick={() => handleVerifyLog(log, 'verified')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>تایید</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyLogId === log.id || log.status === 'rejected'}
                    onClick={() => handleVerifyLog(log, 'rejected')}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>رد</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
