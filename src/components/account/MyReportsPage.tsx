import React, { useState } from 'react';
import {
  Flag,
  Clock,
  ShieldCheck,
  MessageCircle,
  Eye,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { UserReportDoc } from '../../types/backend.ts';
import { toPersianDigits } from '../../design-system/utils/persian.ts';
import { Badge } from '../../design-system/components/Badge.tsx';
import { Button } from '../../design-system/components/Button.tsx';
import { formatJalaliDate, getReportStatusMeta } from './types.ts';

interface MyReportsPageProps {
  reports: UserReportDoc[];
  onOpenItemById: (itemId: string) => void;
}

const PAGE_SIZE = 6;

export const MyReportsPage: React.FC<MyReportsPageProps> = ({ reports, onOpenItemById }) => {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(reports.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = reports.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-4 text-start">
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#E2E8F0] shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Flag size={18} className="text-rose-600" />
          <h2 className="text-sm font-bold text-[#0F172A]">گزارش‌های من</h2>
        </div>
        <span className="text-xs bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-0.5 rounded-full font-bold font-num">
          {toPersianDigits(reports.length)} گزارش
        </span>
      </div>

      {paged.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 border border-[#E2E8F0] text-center flex flex-col items-center gap-3">
          <ShieldCheck size={28} className="text-emerald-500" />
          <p className="text-xs text-[#64748B]">
            هنوز گزارشی ثبت نکرده‌اید. اگر مورد مشکوکی دیدید، از صفحه آگهی گزارش دهید.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {paged.map((rep) => {
            const statusMeta = getReportStatusMeta(rep.status);
            return (
              <div
                key={rep.id}
                className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-2xs flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#0F172A]">{rep.targetTitle}</span>
                      <span className="text-[11px] bg-[#F1F5F9] text-[#475569] px-2 py-0.5 rounded-md">
                        {rep.categoryLabel || rep.reason}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] font-num inline-flex items-center gap-1">
                      <Clock size={11} />
                      <span>تاریخ ثبت: {formatJalaliDate(rep.createdAt, true)}</span>
                    </p>
                  </div>
                  <Badge variant={statusMeta.variant} size="sm">
                    {statusMeta.label}
                  </Badge>
                </div>

                {rep.details && (
                  <p className="text-xs text-[#334155] bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
                    {rep.details}
                  </p>
                )}

                {rep.adminResponse && (
                  <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E40AF]">
                      <MessageCircle size={13} />
                      <span>پاسخ تیم مالتو</span>
                    </div>
                    <p className="text-xs text-[#1E3A8A] leading-relaxed">{rep.adminResponse}</p>
                  </div>
                )}

                {rep.resolutionSummary && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <ShieldCheck size={13} />
                      <span>نتیجه بررسی</span>
                    </div>
                    <p className="text-xs text-emerald-900 leading-relaxed">{rep.resolutionSummary}</p>
                  </div>
                )}

                {rep.targetType === 'item' && rep.targetId && (
                  <div className="flex justify-end pt-1 border-t border-[#F1F5F9]">
                    <Button
                      variant="outline"
                      size="sm"
                      startIcon={<Eye size={13} />}
                      onClick={() => onOpenItemById(rep.targetId)}
                    >
                      جزئیات آگهی
                    </Button>
                  </div>
                )}
              </div>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                startIcon={<ChevronRight size={14} />}
              >
                قبلی
              </Button>
              <span className="text-xs text-[#64748B] font-num">
                صفحه {toPersianDigits(currentPage)} از {toPersianDigits(totalPages)}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                endIcon={<ChevronLeft size={14} />}
              >
                بعدی
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
