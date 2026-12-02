import React, { useState } from 'react';
import { Bookmark, Eye, Trash2, MapPin, ChevronRight, ChevronLeft } from 'lucide-react';
import { SavedItemDoc } from '../../types/backend.ts';
import { ExploreItem } from '../../data/exploreData.ts';
import { toggleSavedItem } from '../../lib/firestoreService.ts';
import { toPersianDigits } from '../../design-system/utils/persian.ts';
import { Badge } from '../../design-system/components/Badge.tsx';
import { Button } from '../../design-system/components/Button.tsx';
import { formatJalaliDate, getItemStatusMeta } from './types.ts';

interface SavedItemsPageProps {
  userId: string;
  savedItems: SavedItemDoc[];
  allItemsMap: Map<string, ExploreItem>;
  onOpenItemById: (itemId: string) => void;
  onExplore: () => void;
  onToast: (msg: string) => void;
}

const PAGE_SIZE = 6;

export const SavedItemsPage: React.FC<SavedItemsPageProps> = ({
  userId,
  savedItems,
  allItemsMap,
  onOpenItemById,
  onExplore,
  onToast,
}) => {
  const [page, setPage] = useState(1);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(savedItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = savedItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleRemove = async (saved: SavedItemDoc) => {
    setRemovingId(saved.itemId);
    try {
      await toggleSavedItem(userId, {
        id: saved.itemId,
        title: saved.itemTitle,
        imageUrl: saved.itemImageUrl,
        category: saved.itemCategory,
        categoryLabel: saved.itemCategoryLabel,
        condition: saved.itemCondition,
        city: saved.itemCity,
        district: saved.itemDistrict,
        status: saved.itemStatus,
        donorName: saved.donorName,
      });
      onToast('از نشان‌شده‌ها حذف شد.');
    } catch {
      onToast('حذف نشد. دوباره امتحان کنید.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4 text-start">
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#E2E8F0] shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bookmark size={18} className="text-amber-600" />
          <h2 className="text-sm font-bold text-[#0F172A]">نشان‌شده‌ها</h2>
        </div>
        <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full font-bold font-num">
          {toPersianDigits(savedItems.length)} مورد
        </span>
      </div>

      {paged.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 border border-[#E2E8F0] text-center flex flex-col items-center gap-3">
          <Bookmark size={28} className="text-[#94A3B8]" />
          <p className="text-xs text-[#64748B]">
            هنوز آگهی‌ای نشان نکرده‌اید. برای ذخیره، آیکون نشان را بزنید.
          </p>
          <Button variant="primary" size="sm" onClick={onExplore}>
            گشت‌وگذار در مالتو
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {paged.map((saved) => {
            const liveItem = allItemsMap.get(saved.itemId);
            const liveStatus = liveItem?.status || saved.itemStatus || 'available';
            const statusMeta = getItemStatusMeta(liveStatus);
            const isAvailable = liveStatus === 'available';

            return (
              <div
                key={saved.id}
                className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-2xs flex flex-col gap-3"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={liveItem?.imageUrl || saved.itemImageUrl || '/images/items/default-item.jpg'}
                    alt={saved.itemTitle}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/items/default-item.jpg';
                    }}
                    className="w-20 h-20 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#0F172A] truncate">
                        {liveItem?.title || saved.itemTitle}
                      </h3>
                      <Badge variant={statusMeta.variant} size="sm">
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1 flex items-center gap-1">
                      <MapPin size={12} className="text-[#94A3B8]" />
                      <span>
                        {saved.itemCity}
                        {saved.itemDistrict ? ` / ${saved.itemDistrict}` : ''}
                      </span>
                      {saved.itemCategoryLabel && <span>• {saved.itemCategoryLabel}</span>}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-1 font-num">
                      ذخیره شده در: {formatJalaliDate(saved.savedAt)} • اهداکننده: {saved.donorName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
                  <Button
                    variant="ghost"
                    size="sm"
                    isLoading={removingId === saved.itemId}
                    startIcon={<Trash2 size={13} />}
                    onClick={() => handleRemove(saved)}
                    className="text-rose-600 hover:bg-rose-50"
                  >
                    حذف
                  </Button>
                  <Button
                    variant={isAvailable ? 'primary' : 'outline'}
                    size="sm"
                    startIcon={<Eye size={13} />}
                    onClick={() => onOpenItemById(saved.itemId)}
                  >
                    جزئیات آگهی
                  </Button>
                </div>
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
