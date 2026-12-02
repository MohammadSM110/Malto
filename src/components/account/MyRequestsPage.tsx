import React, { useMemo, useState } from 'react';
import {
  Send,
  Eye,
  XCircle,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { ItemRequestDoc, RequestStatus } from '../../types/backend.ts';
import { ExploreItem } from '../../data/exploreData.ts';
import { cancelItemRequest, completeItemRequest } from '../../lib/firestoreService.ts';
import { toPersianDigits } from '../../design-system/utils/persian.ts';
import { Badge } from '../../design-system/components/Badge.tsx';
import { Button } from '../../design-system/components/Button.tsx';
import { formatJalaliDate, getRequestStatusMeta } from './types.ts';

interface MyRequestsPageProps {
  requests: ItemRequestDoc[];
  allItemsMap: Map<string, ExploreItem>;
  onOpenItemById: (itemId: string) => void;
  onExplore: () => void;
  onToast: (msg: string) => void;
}

const PAGE_SIZE = 6;

export const MyRequestsPage: React.FC<MyRequestsPageProps> = ({
  requests,
  allItemsMap,
  onOpenItemById,
  onExplore,
  onToast,
}) => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'completed'>('all');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const normalizeFilterMatch = (status: RequestStatus, f: typeof filter) => {
    if (f === 'all') return true;
    if (f === 'rejected') return status === 'declined' || status === 'rejected';
    return status === f;
  };

  const counts = useMemo(() => {
    return {
      all: requests.length,
      pending: requests.filter((r) => r.status === 'pending').length,
      accepted: requests.filter((r) => r.status === 'accepted').length,
      rejected: requests.filter((r) => r.status === 'declined' || r.status === 'rejected').length,
      cancelled: requests.filter((r) => r.status === 'cancelled').length,
      completed: requests.filter((r) => r.status === 'completed').length,
    };
  }, [requests]);

  const filtered = useMemo(
    () => requests.filter((r) => normalizeFilterMatch(r.status, filter)),
    [requests, filter]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const tabs: Array<{ id: typeof filter; label: string }> = [
    { id: 'all', label: 'همه' },
    { id: 'pending', label: 'در انتظار' },
    { id: 'accepted', label: 'تایید شده' },
    { id: 'completed', label: 'تحویل شده' },
    { id: 'rejected', label: 'رد شده' },
    { id: 'cancelled', label: 'لغو شده' },
  ];

  const handleCancel = async (req: ItemRequestDoc) => {
    setBusyId(req.id);
    try {
      await cancelItemRequest(req.id);
      onToast(`درخواست شما برای «${req.itemTitle}» لغو شد.`);
    } catch {
      onToast('درخواست لغو نشد. دوباره امتحان کنید.');
    } finally {
      setBusyId(null);
    }
  };

  const handleComplete = async (req: ItemRequestDoc) => {
    setBusyId(req.id);
    try {
      await completeItemRequest(req.id, req.itemId, req.donorId, req.itemTitle);
      onToast(`تحویل «${req.itemTitle}» ثبت شد.`);
    } catch {
      onToast('ثبت تحویل انجام نشد. دوباره امتحان کنید.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4 text-start">
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#E2E8F0] shadow-xs flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Send size={18} className="text-indigo-600" />
            <h2 className="text-sm font-bold text-[#0F172A]">درخواست‌های من</h2>
          </div>
          <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-bold font-num">
            {toPersianDigits(requests.length)} درخواست
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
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
                  {toPersianDigits(counts[tab.id])}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {paged.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 border border-[#E2E8F0] text-center flex flex-col items-center gap-3">
          <Send size={28} className="text-[#94A3B8]" />
          <p className="text-xs text-[#64748B]">
            {requests.length === 0
              ? 'هنوز درخواستی نفرستاده‌اید.'
              : 'درخواستی در این وضعیت نیست.'}
          </p>
          {requests.length === 0 && (
            <Button variant="primary" size="sm" onClick={onExplore}>
              مشاهده آگهی‌ها
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {paged.map((req) => {
            const linked = allItemsMap.get(req.itemId);
            const statusMeta = getRequestStatusMeta(req.status);
            const isBusy = busyId === req.id;

            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-2xs flex flex-col gap-3"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={linked?.imageUrl || req.itemImageUrl || '/images/items/default-item.jpg'}
                    alt={req.itemTitle}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/items/default-item.jpg';
                    }}
                    className="w-16 h-16 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#0F172A] truncate">{req.itemTitle}</h3>
                      <Badge variant={statusMeta.variant} size="sm">
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1">
                      اهداکننده: {req.donorName}
                      {req.itemCity ? ` • ${req.itemCity}` : ''}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5 font-num inline-flex items-center gap-1">
                      <Clock size={11} />
                      <span>ارسال درخواست: {formatJalaliDate(req.createdAt, true)}</span>
                    </p>
                  </div>
                </div>

                {req.message && (
                  <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#334155]">
                    {req.message}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
                  <Button
                    variant="outline"
                    size="sm"
                    startIcon={<Eye size={13} />}
                    onClick={() => onOpenItemById(req.itemId)}
                  >
                    جزئیات آگهی
                  </Button>

                  {req.status === 'pending' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      isLoading={isBusy}
                      startIcon={<XCircle size={13} />}
                      onClick={() => handleCancel(req)}
                      className="text-rose-600 hover:bg-rose-50"
                    >
                      لغو درخواست
                    </Button>
                  )}

                  {req.status === 'accepted' && (
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={isBusy}
                      startIcon={<CheckCircle2 size={13} />}
                      onClick={() => handleComplete(req)}
                    >
                      تحویل گرفتم
                    </Button>
                  )}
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
