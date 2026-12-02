import React, { useMemo, useState } from 'react';
import {
  Package,
  Search,
  Eye,
  Edit3,
  Power,
  RefreshCw,
  CheckCircle2,
  Trash2,
  Plus,
  MessageSquare,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { ExploreItem } from '../../data/exploreData.ts';
import { GiveawayItemDoc, ItemStatus } from '../../types/backend.ts';
import {
  deactivateItem,
  reactivateItem,
  renewItem,
  updateItem,
  deleteItem,
} from '../../lib/firestoreService.ts';
import { toPersianDigits } from '../../design-system/utils/persian.ts';
import { Badge } from '../../design-system/components/Badge.tsx';
import { Button } from '../../design-system/components/Button.tsx';
import { formatJalaliDate, getItemStatusMeta } from './types.ts';

interface MyListingsPageProps {
  items: ExploreItem[];
  onOpenItem: (item: ExploreItem) => void;
  onEditItem: (item: GiveawayItemDoc) => void;
  onAddNewItem: () => void;
  onToast: (msg: string) => void;
  onItemMutated?: (itemId: string, updates: Partial<ExploreItem> | 'deleted') => void;
}

const PAGE_SIZE = 6;

export const MyListingsPage: React.FC<MyListingsPageProps> = ({
  items,
  onOpenItem,
  onEditItem,
  onAddNewItem,
  onToast,
  onItemMutated,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | ItemStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<ExploreItem | null>(null);

  const filterTabs: Array<{ id: 'all' | ItemStatus; label: string }> = [
    { id: 'all', label: 'همه' },
    { id: 'available', label: 'فعال' },
    { id: 'pending', label: 'در انتظار تایید' },
    { id: 'given', label: 'واگذارشده' },
    { id: 'reserved', label: 'رزرو شده' },
    { id: 'expired', label: 'منقضی' },
    { id: 'rejected', label: 'رد شده' },
    { id: 'inactive', label: 'غیرفعال' },
  ];

  const countByStatus = useMemo(() => {
    const map: Record<string, number> = { all: items.length };
    items.forEach((it) => {
      const st = it.status || 'available';
      map[st] = (map[st] || 0) + 1;
    });
    return map;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const st = item.status || 'available';
      const matchesStatus = statusFilter === 'all' || st === statusFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [items, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedItems = filteredItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const runAction = async (
    itemId: string,
    fn: () => Promise<void>,
    optimisticUpdates: Partial<ExploreItem> | 'deleted',
    toastMsg: string
  ) => {
    setBusyId(itemId);
    try {
      await fn();
      onItemMutated?.(itemId, optimisticUpdates);
      onToast(toastMsg);
    } catch {
      onToast('خطایی پیش آمد. دوباره امتحان کنید.');
    } finally {
      setBusyId(null);
    }
  };

  const toGiveawayDoc = (item: ExploreItem): GiveawayItemDoc => ({
    id: item.id,
    title: item.title,
    description: item.description,
    category: item.category,
    categoryLabel: item.categoryLabel,
    condition: item.condition,
    city: item.city,
    district: item.district,
    location: item.location,
    pickupAddress: item.pickupAddress,
    deliveryMethod: item.deliveryMethod,
    deliveryLabel: item.deliveryLabel,
    urgentPickup: item.urgentPickup,
    imageUrl: item.imageUrl,
    images: item.images,
    donorId: item.donorId || '',
    donorName: item.donorName,
    viewsCount: item.viewsCount,
    requestsCount: item.requestsCount,
    status: item.status || 'available',
    bookCount: item.bookCount,
    estimatedWeightKg: item.estimatedWeightKg,
    isPaperRecycling: item.isPaperRecycling,
    rejectionReason: item.rejectionReason,
    expiresAt: item.expiresAt,
    deactivatedAt: item.deactivatedAt,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  });

  return (
    <div className="flex flex-col gap-4 text-start">
      {/* Header & Search */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#E2E8F0] shadow-xs flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Package size={18} className="text-[#2563EB]" />
            <h2 className="text-sm font-bold text-[#0F172A]">آگهی‌های من</h2>
            <span className="text-xs bg-[#EFF6FF] text-[#2563EB] px-2.5 py-0.5 rounded-full font-bold font-num">
              {toPersianDigits(items.length)} آگهی
            </span>
          </div>
          <Button variant="primary" size="sm" startIcon={<Plus size={14} />} onClick={onAddNewItem}>
            ثبت آگهی جدید
          </Button>
        </div>

        <div className="relative">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="جستجو در عنوان، دسته‌بندی یا شهر..."
            className="w-full h-10 pr-9 pl-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-xs text-[#0F172A] focus:outline-none focus:bg-white focus:border-[#2563EB]"
          />
        </div>

        {/* Status Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {filterTabs.map((tab) => {
            const count = countByStatus[tab.id] || 0;
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:bg-[#F1F5F9]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 rounded-full font-num ${
                    active ? 'bg-white/20 text-white' : 'bg-[#E2E8F0] text-[#475569]'
                  }`}
                >
                  {toPersianDigits(count)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Listings */}
      {pagedItems.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 border border-[#E2E8F0] text-center flex flex-col items-center gap-3">
          <Package size={28} className="text-[#94A3B8]" />
          <p className="text-xs text-[#64748B]">
            {items.length === 0
              ? 'هنوز آگهی ثبت نکرده‌اید.'
              : 'آگهی با این مشخصات پیدا نشد.'}
          </p>
          {items.length === 0 && (
            <Button variant="primary" size="sm" startIcon={<Plus size={14} />} onClick={onAddNewItem}>
              ثبت اولین آگهی
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {pagedItems.map((item) => {
            const status = item.status || 'available';
            const meta = getItemStatusMeta(status);
            const isBusy = busyId === item.id;

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-2xs flex flex-col gap-3"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={item.imageUrl || '/images/items/default-item.jpg'}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/items/default-item.jpg';
                    }}
                    className="w-20 h-20 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#0F172A] truncate">{item.title}</h3>
                      <Badge variant={meta.variant} size="sm">
                        {meta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1">
                      {item.categoryLabel} • {item.city} {item.district ? `/ ${item.district}` : ''}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#64748B] mt-1.5 font-num">
                      <span>ثبت: {formatJalaliDate(item.createdAt)}</span>
                      <span className="inline-flex items-center gap-1 text-[#2563EB] font-semibold">
                        <MessageSquare size={12} />
                        {toPersianDigits(item.requestsCount || 0)} درخواست
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye size={12} />
                        {toPersianDigits(item.viewsCount || 0)} بازدید
                      </span>
                    </div>
                  </div>
                </div>

                {status === 'rejected' && item.rejectionReason && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                    <span>دلیل رد شدن: {item.rejectionReason}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
                  <button
                    type="button"
                    onClick={() => onOpenItem(item)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Eye size={13} />
                    <span>جزئیات آگهی</span>
                  </button>

                  {status !== 'given' && (
                    <button
                      type="button"
                      onClick={() => onEditItem(toGiveawayDoc(item))}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#334155] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 size={13} />
                      <span>ویرایش</span>
                    </button>
                  )}

                  {(status === 'available' || status === 'reserved') && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(
                            item.id,
                            () => updateItem(item.id, { status: 'given' }),
                            { status: 'given' },
                            'آگهی به عنوان واگذارشده ثبت شد.'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 size={13} />
                        <span>ثبت واگذاری</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(
                            item.id,
                            () => deactivateItem(item.id),
                            { status: 'inactive' },
                            'آگهی غیرفعال شد.'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Power size={13} />
                        <span>غیرفعال کردن</span>
                      </button>
                    </>
                  )}

                  {(status === 'inactive' || status === 'given' || status === 'rejected') && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(
                          item.id,
                          () => reactivateItem(item.id),
                          { status: 'available' },
                          'آگهی دوباره فعال شد.'
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw size={13} />
                      <span>فعال‌سازی دوباره</span>
                    </button>
                  )}

                  {status === 'expired' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(
                          item.id,
                          () => renewItem(item.id),
                          { status: 'available' },
                          'آگهی برای ۳۰ روز تمدید شد.'
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw size={13} />
                      <span>تمدید آگهی</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setConfirmDeleteTarget(item)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="حذف آگهی"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Pagination */}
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

      {/* Custom Delete Confirmation Modal (no window.confirm) */}
      {confirmDeleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 border border-[#E2E8F0] shadow-xl space-y-4">
            <div className="flex items-center gap-2 text-rose-600">
              <Trash2 size={18} />
              <h3 className="text-sm font-bold text-[#0F172A]">حذف آگهی</h3>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              از حذف آگهی «{confirmDeleteTarget.title}» مطمئن هستید؟ این کار قابل برگشت نیست.
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setConfirmDeleteTarget(null)}
              >
                انصراف
              </Button>
              <Button
                variant="danger"
                size="sm"
                className="flex-1"
                isLoading={busyId === confirmDeleteTarget.id}
                onClick={async () => {
                  const target = confirmDeleteTarget;
                  setConfirmDeleteTarget(null);
                  await runAction(
                    target.id,
                    () => deleteItem(target.id),
                    'deleted',
                    'با موفقیت حذف شد.'
                  );
                }}
              >
                حذف آگهی
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
