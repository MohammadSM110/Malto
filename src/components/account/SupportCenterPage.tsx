import React, { useState } from 'react';
import {
  LifeBuoy,
  Plus,
  Send,
  MessageSquare,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
} from 'lucide-react';
import { SupportTicketDoc, SupportCategory } from '../../types/backend.ts';
import { ExploreItem } from '../../data/exploreData.ts';
import { createSupportTicket, addSupportReply } from '../../lib/firestoreService.ts';
import { toPersianDigits } from '../../design-system/utils/persian.ts';
import { Badge } from '../../design-system/components/Badge.tsx';
import { Button } from '../../design-system/components/Button.tsx';
import { formatJalaliDate, getTicketStatusMeta } from './types.ts';

interface SupportCenterPageProps {
  userId: string;
  userName: string;
  tickets: SupportTicketDoc[];
  userRelatedItems: ExploreItem[];
  onToast: (msg: string) => void;
}

const SUPPORT_CATEGORIES: Array<{ id: SupportCategory; label: string }> = [
  { id: 'account', label: 'حساب کاربری' },
  { id: 'listing', label: 'آگهی‌ها و ثبت هدیه' },
  { id: 'request_delivery', label: 'درخواست و تحویل' },
  { id: 'impact_stats', label: 'آمار اقتصادی و محیط‌زیست' },
  { id: 'safety_report', label: 'امنیت و گزارش تخلف' },
  { id: 'suggestion', label: 'پیشنهاد و انتقاد' },
  { id: 'other', label: 'سایر موارد' },
];

const PAGE_SIZE = 5;

export const SupportCenterPage: React.FC<SupportCenterPageProps> = ({
  userId,
  userName,
  tickets,
  userRelatedItems,
  onToast,
}) => {
  const [isNewFormOpen, setIsNewFormOpen] = useState(false);
  const [category, setCategory] = useState<SupportCategory>('listing');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [relatedItemId, setRelatedItemId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [page, setPage] = useState(1);

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || null;
  const totalPages = Math.max(1, Math.ceil(tickets.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedTickets = tickets.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (subject.trim().length < 4) {
      setFormError('موضوع باید حداقل ۴ حرف باشد.');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('توضیحات باید حداقل ۱۰ حرف باشد.');
      return;
    }

    const catObj = SUPPORT_CATEGORIES.find((c) => c.id === category) || SUPPORT_CATEGORIES[0];
    const relItem = userRelatedItems.find((it) => it.id === relatedItemId);

    setIsSubmitting(true);
    try {
      const created = await createSupportTicket({
        userId,
        userName,
        category,
        categoryLabel: catObj.label,
        subject: subject.trim(),
        description: description.trim(),
        relatedItemId: relItem?.id,
        relatedItemTitle: relItem?.title,
      });
      setSubject('');
      setDescription('');
      setRelatedItemId('');
      setIsNewFormOpen(false);
      setSelectedTicketId(created.id);
      onToast('پیام شما ثبت شد و به‌زودی بررسی می‌شود.');
    } catch {
      setFormError('پیام ثبت نشد. دوباره امتحان کنید.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    setIsSendingReply(true);
    try {
      await addSupportReply({
        ticketId: selectedTicket.id,
        currentMessages: selectedTicket.messages || [],
        senderRole: 'user',
        senderName: userName,
        body: replyText.trim(),
        newStatus: 'open',
      });
      setReplyText('');
      onToast('پیام شما ارسال شد.');
    } catch {
      onToast('پیام ارسال نشد. دوباره امتحان کنید.');
    } finally {
      setIsSendingReply(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 text-start">
      {/* Header */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#E2E8F0] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <LifeBuoy size={18} className="text-teal-600" />
          <h2 className="text-sm font-bold text-[#0F172A]">پشتیبانی</h2>
          <span className="text-xs bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-0.5 rounded-full font-bold font-num">
            {toPersianDigits(tickets.length)} تیکت
          </span>
        </div>

        <Button
          variant={isNewFormOpen ? 'outline' : 'primary'}
          size="sm"
          startIcon={<Plus size={14} />}
          onClick={() => setIsNewFormOpen((v) => !v)}
        >
          {isNewFormOpen ? 'بستن فرم' : 'ارسال پیام جدید'}
        </Button>
      </div>

      {/* New Ticket Form */}
      {isNewFormOpen && (
        <form
          onSubmit={handleSubmitTicket}
          className="bg-white rounded-3xl p-5 border border-[#BFDBFE] shadow-xs flex flex-col gap-4"
        >
          <h3 className="text-sm font-bold text-[#0F172A]">پیام جدید به پشتیبانی</h3>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#0F172A]">موضوع</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportCategory)}
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs text-[#0F172A]"
              >
                {SUPPORT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {userRelatedItems.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#0F172A]">آگهی مرتبط (اختیاری)</label>
                <select
                  value={relatedItemId}
                  onChange={(e) => setRelatedItemId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs text-[#0F172A]"
                >
                  <option value="">مربوط به آگهی خاصی نیست</option>
                  {userRelatedItems.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#0F172A]">عنوان *</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="سوال یا مشکل خود را کوتاه بنویسید..."
              className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs text-[#0F172A]"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#0F172A]">توضیحات *</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="توضیحات را بنویسید تا سریع‌تر راهنماییتان کنیم..."
              className="w-full p-3 rounded-xl border border-[#CBD5E1] bg-white text-xs text-[#0F172A] resize-none"
              required
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting} startIcon={<Send size={14} />}>
              ارسال پیام
            </Button>
          </div>
        </form>
      )}

      {/* Ticket Detail Thread OR Tickets List */}
      {selectedTicket ? (
        <div className="bg-white rounded-3xl p-5 border border-[#E2E8F0] shadow-xs flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2 border-b border-[#F1F5F9] pb-3">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSelectedTicketId(null)}
                className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1 cursor-pointer mb-1"
              >
                <ChevronRight size={14} />
                <span>همه تیکت‌ها</span>
              </button>
              <h3 className="text-sm font-bold text-[#0F172A]">{selectedTicket.subject}</h3>
              <p className="text-[11px] text-[#64748B]">
                موضوع: {selectedTicket.categoryLabel}
                {selectedTicket.relatedItemTitle ? ` • آگهی: ${selectedTicket.relatedItemTitle}` : ''}
              </p>
            </div>
            <Badge variant={getTicketStatusMeta(selectedTicket.status).variant} size="sm">
              {getTicketStatusMeta(selectedTicket.status).label}
            </Badge>
          </div>

          {selectedTicket.adminResolution && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block mb-0.5">نتیجه بررسی:</span>
                <span>{selectedTicket.adminResolution}</span>
              </div>
            </div>
          )}

          {/* Conversation messages */}
          <div className="flex flex-col gap-2.5 max-h-96 overflow-y-auto p-1">
            {(selectedTicket.messages || []).map((msg) => {
              const isAdmin = msg.senderRole === 'admin';
              return (
                <div
                  key={msg.id}
                  className={`p-3 rounded-2xl border text-xs space-y-1 max-w-[90%] ${
                    isAdmin
                      ? 'self-end bg-[#EFF6FF] border-[#BFDBFE] text-[#1E3A8A]'
                      : 'self-start bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-[10px] opacity-80">
                    <span className="font-bold">{isAdmin ? 'پشتیبانی مالتو' : msg.senderName}</span>
                    <span className="font-num">{formatJalaliDate(msg.createdAt, true)}</span>
                  </div>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.body}</p>
                </div>
              );
            })}
          </div>

          {selectedTicket.status !== 'closed' && (
            <form onSubmit={handleSendReply} className="flex gap-2 pt-2 border-t border-[#F1F5F9]">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="پیام خود را بنویسید..."
                className="flex-1 h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-xs text-[#0F172A]"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSendingReply}
                startIcon={<Send size={13} />}
              >
                ارسال
              </Button>
            </form>
          )}
        </div>
      ) : pagedTickets.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 border border-[#E2E8F0] text-center flex flex-col items-center gap-3">
          <MessageSquare size={28} className="text-[#94A3B8]" />
          <p className="text-xs text-[#64748B]">
            هنوز پیامی ثبت نکرده‌اید. اگر سوالی دارید، پیام جدید بفرستید.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {pagedTickets.map((tkt) => {
            const meta = getTicketStatusMeta(tkt.status);
            return (
              <button
                key={tkt.id}
                type="button"
                onClick={() => setSelectedTicketId(tkt.id)}
                className="bg-white hover:bg-[#F8FAFC] rounded-2xl p-4 border border-[#E2E8F0] shadow-2xs text-start flex flex-col gap-2 cursor-pointer transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                  <h3 className="text-sm font-bold text-[#0F172A]">{tkt.subject}</h3>
                  <Badge variant={meta.variant} size="sm">
                    {meta.label}
                  </Badge>
                </div>
                <p className="text-xs text-[#64748B] line-clamp-2">{tkt.description}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8] w-full pt-1 border-t border-[#F1F5F9] font-num">
                  <span>{tkt.categoryLabel}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} />
                    <span>به‌روزرسانی: {formatJalaliDate(tkt.updatedAt, true)}</span>
                  </span>
                </div>
              </button>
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
