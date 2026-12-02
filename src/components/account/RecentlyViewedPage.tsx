import React, { useState } from 'react';
import { History, Trash2, Eye, Clock, MapPin, ChevronRight, ChevronLeft } from 'lucide-react';
import { RecentlyViewedDoc } from '../../types/backend.ts';
import { ExploreItem } from '../../data/exploreData.ts';
import { clearRecentlyViewed } from '../../lib/firestoreService.ts';
import { formatPersianTimeAgo, toPersianDigits } from '../../design-system/utils/persian.ts';
import { Badge } from '../../design-system/components/Badge.tsx';
import { Button } from '../../design-system/components/Button.tsx';
import { formatJalaliDate, getItemStatusMeta } from './types.ts';

interface RecentlyViewedPageProps {
  userId: string;
  historyItems: RecentlyViewedDoc[];
  allItemsMap: Map<string, ExploreItem>;
  onOpenItemById: (itemId: string) => void;
  onExplore: () => void;
  onToast: (msg: string) => void;
}

const PAGE_SIZE = 8;

export const RecentlyViewedPage: React.FC<RecentlyViewedPageProps> = ({
  userId,
  historyItems,
  allItemsMap,
  onOpenItemById,
  onExplore,
  onToast,
}) => {
  const [page, setPage] = useState(1);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const totalPages = Math.max(1, Math.ceil(historyItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = historyItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleClearHistory = async () => {
    setIsClearing(true);
    try {
      await clearRecentlyViewed(userId);
      setConfirmClearOpen(false);
      onToast('بازدیدهای اخیر پاک شد.');
    } catch {
      onToast('بازدیدها پاک نشد. دوباره امتحان کنید.');
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 text-start">
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#E2E8F0] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History size={18} className="text-[#2563EB]" />
          <h2 className="text-sm font-bold text-[#0F172A]">بازدیدهای اخیر</h2>
          <span className="text-xs bg-[#F1F5F9] text-[#475569] px-2.5 py-0.5 rounded-full font-bold font-num">
            {toPersianDigits(historyItems.length)} مورد
          </span>
        </div>

        {historyItems.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            startIcon={<Trash2 size={14} />}
            onClick={() => setConfirmClearOpen(true)}
            className="text-rose-600 hover:bg-rose-50"
          >
            پاک کردن همه
          </Button>
        )}
      </div>

      {paged.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 border border-[#E2E8F0] text-center flex flex-col items-center gap-3">
          <History size={28} className="text-[#94A3B8]" />
          <p className="text-xs text-[#64748B]">هنوز آگهی‌ای ندیده‌اید.</p>
          <Button variant="primary" size="sm" onClick={onExplore}>
            گشت‌وگذار در مالتو
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {paged.map((entry) => {
            const liveItem = allItemsMap.get(entry.itemId);
            const status = liveItem?.status || entry.itemStatus || 'available';
            const statusMeta = getItemStatusMeta(status);

            return (
              <div
                key={entry.id}
                className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#E2E8F0] shadow-2xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={liveItem?.imageUrl || entry.itemImageUrl || '/images/items/default-item.jpg'}
                    alt={entry.itemTitle}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/items/default-item.jpg';
                    }}
                    className="w-16 h-16 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] truncate">
                        {liveItem?.title || entry.itemTitle}
                      </h3>
                      <Badge variant={statusMeta.variant} size="sm">
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={11} className="text-[#94A3B8]" />
                        {entry.itemCity}
                        {entry.itemDistrict ? ` / ${entry.itemDistrict}` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 font-num">
                        <Clock size={11} className="text-[#94A3B8]" />
                        {formatPersianTimeAgo(entry.viewedAt)} ({formatJalaliDate(entry.viewedAt, true)})
                      </span>
                      {entry.viewCount > 1 && (
                        <span className="text-[#2563EB] font-semibold font-num">
                          {toPersianDigits(entry.viewCount)} بار مشاهده
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  startIcon={<Eye size={13} />}
                  onClick={() => onOpenItemById(entry.itemId)}
                  className="shrink-0"
                >
                  جزئیات آگهی
                </Button>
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

      {/* Clear History Confirmation Modal */}
      {confirmClearOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 border border-[#E2E8F0] shadow-xl space-y-4">
            <div className="flex items-center gap-2 text-rose-600">
              <Trash2 size={18} />
              <h3 className="text-sm font-bold text-[#0F172A]">پاک کردن بازدیدهای اخیر</h3>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              از پاک کردن بازدیدهای اخیر مطمئن هستید؟ نشان‌شده‌ها و درخواست‌های شما تغییر نمی‌کنند.
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setConfirmClearOpen(false)}
              >
                انصراف
              </Button>
              <Button
                variant="danger"
                size="sm"
                className="flex-1"
                isLoading={isClearing}
                onClick={handleClearHistory}
              >
                پاک کردن همه
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
