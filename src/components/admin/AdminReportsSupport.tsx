import React, { useEffect, useState } from 'react';
import {
  Flag,
  LifeBuoy,
  Send,
  ShieldAlert,
  CheckCircle2,
  Clock,
  MessageSquare,
  AlertTriangle,
} from 'lucide-react';
import {
  ReportStatus,
  SupportTicketDoc,
  SupportTicketStatus,
  UserReportDoc,
} from '../../types/backend.ts';
import {
  addSupportReply,
  subscribeAllReportsForAdmin,
  subscribeAllTicketsForAdmin,
  updateReportForAdmin,
} from '../../lib/firestoreService.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { toPersianDigits } from '../../design-system/utils/persian.ts';

export const AdminReportsSupport: React.FC = () => {
  const { currentUser, signInWithGoogle } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<'reports' | 'tickets'>('reports');
  const [reports, setReports] = useState<UserReportDoc[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [permissionWarning, setPermissionWarning] = useState(false);

  // Report editor state
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [reportStatusDraft, setReportStatusDraft] = useState<ReportStatus>('under_review');
  const [reportResponseDraft, setReportResponseDraft] = useState('');
  const [reportResolutionDraft, setReportResolutionDraft] = useState('');
  const [savingReport, setSavingReport] = useState(false);

  // Ticket thread state
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketReplyDraft, setTicketReplyDraft] = useState('');
  const [ticketStatusDraft, setTicketStatusDraft] = useState<SupportTicketStatus>('waiting_user');
  const [ticketResolutionDraft, setTicketResolutionDraft] = useState('');
  const [savingTicket, setSavingTicket] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const unsubReports = subscribeAllReportsForAdmin(
      (list) => {
        setReports(list);
        setPermissionWarning(false);
      },
      () => {
        setPermissionWarning(true);
      }
    );

    const unsubTickets = subscribeAllTicketsForAdmin(
      (list) => {
        setTickets(list);
        setPermissionWarning(false);
      },
      () => {
        setPermissionWarning(true);
      }
    );

    return () => {
      unsubReports();
      unsubTickets();
    };
  }, [currentUser?.uid]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || null;

  const handleSaveReport = async (rep: UserReportDoc) => {
    setSavingReport(true);
    try {
      await updateReportForAdmin(rep.id, {
        status: reportStatusDraft,
        adminResponse: reportResponseDraft.trim() || undefined,
        resolutionSummary: reportResolutionDraft.trim() || undefined,
        reporterId: rep.reporterId,
        targetTitle: rep.targetTitle,
      });
      setEditingReportId(null);
      showToast('پاسخ گزارش ذخیره شد.');
    } catch {
      showToast('خطا در ذخیره پاسخ. با حساب گوگل مدیر وارد شوید.');
    } finally {
      setSavingReport(false);
    }
  };

  const handleSendTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !ticketReplyDraft.trim()) return;
    setSavingTicket(true);
    try {
      await addSupportReply({
        ticketId: selectedTicket.id,
        currentMessages: selectedTicket.messages || [],
        senderRole: 'admin',
        senderName: 'مدیریت مالتو',
        body: ticketReplyDraft.trim(),
        newStatus: ticketStatusDraft,
        adminResolution: ticketResolutionDraft.trim() || undefined,
        ticketOwnerId: selectedTicket.userId,
        subject: selectedTicket.subject,
      });
      setTicketReplyDraft('');
      showToast('پاسخ شما ارسال شد.');
    } catch {
      showToast('خطا در ارسال پاسخ.');
    } finally {
      setSavingTicket(false);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return 'نامشخص';
    try {
      return new Date(iso).toLocaleDateString('fa-IR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-5 text-right" dir="rtl">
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
              برای دیدن و پاسخ دادن به گزارش‌ها و تیکت‌ها، با حساب گوگل مدیر (Metalsut93@gmail.com) وارد شوید.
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

      {/* Sub-navigation */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSubTab('reports')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'reports'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Flag className="w-4 h-4" />
            <span>گزارش‌های تخلف ({toPersianDigits(reports.length)})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('tickets')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'tickets'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <LifeBuoy className="w-4 h-4" />
            <span>تیکت‌های پشتیبانی ({toPersianDigits(tickets.length)})</span>
          </button>
        </div>
      </div>

      {/* REPORTS SECTION */}
      {activeSubTab === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              هنوز گزارشی ثبت نشده است.
            </div>
          ) : (
            reports.map((rep) => {
              const isEditing = editingReportId === rep.id;
              return (
                <div
                  key={rep.id}
                  className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-rose-600" />
                        <span className="text-sm font-bold text-slate-900">{rep.targetTitle}</span>
                        <span className="text-[11px] bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md font-medium">
                          {rep.categoryLabel || rep.reason}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        گزارش‌دهنده: {rep.reporterName} • تاریخ: {formatDate(rep.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                        {rep.status === 'submitted'
                          ? 'ثبت شده'
                          : rep.status === 'under_review'
                          ? 'در حال بررسی'
                          : rep.status === 'resolved'
                          ? 'حل شده'
                          : 'رد شده'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingReportId(null);
                          } else {
                            setEditingReportId(rep.id);
                            setReportStatusDraft(rep.status);
                            setReportResponseDraft(rep.adminResponse || '');
                            setReportResolutionDraft(rep.resolutionSummary || '');
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                      >
                        {isEditing ? 'بستن' : 'بررسی و پاسخ'}
                      </button>
                    </div>
                  </div>

                  {rep.details && (
                    <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                      {rep.details}
                    </p>
                  )}

                  {isEditing && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            وضعیت بررسی
                          </label>
                          <select
                            value={reportStatusDraft}
                            onChange={(e) => setReportStatusDraft(e.target.value as ReportStatus)}
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                          >
                            <option value="submitted">ثبت شده</option>
                            <option value="under_review">در حال بررسی</option>
                            <option value="resolved">حل شده</option>
                            <option value="dismissed">رد شده</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            نتیجه نهایی
                          </label>
                          <input
                            type="text"
                            value={reportResolutionDraft}
                            onChange={(e) => setReportResolutionDraft(e.target.value)}
                            placeholder="مثلاً آگهی حذف شد"
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          پاسخ به کاربر
                        </label>
                        <textarea
                          rows={2}
                          value={reportResponseDraft}
                          onChange={(e) => setReportResponseDraft(e.target.value)}
                          placeholder="پاسخی که کاربر در بخش گزارش‌های من می‌بیند..."
                          className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={savingReport}
                          onClick={() => handleSaveReport(rep)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {savingReport ? 'در حال ذخیره...' : 'ذخیره پاسخ'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SUPPORT TICKETS SECTION */}
      {activeSubTab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            {tickets.length === 0 ? (
              <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
                هنوز تیکتی ثبت نشده است.
              </div>
            ) : (
              tickets.map((tkt) => (
                <button
                  key={tkt.id}
                  type="button"
                  onClick={() => {
                    setSelectedTicketId(tkt.id);
                    setTicketStatusDraft(tkt.status === 'open' ? 'waiting_user' : tkt.status);
                    setTicketResolutionDraft(tkt.adminResolution || '');
                  }}
                  className={`w-full text-right p-4 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                    selectedTicketId === tkt.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold truncate">{tkt.subject}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        selectedTicketId === tkt.id
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {tkt.status === 'open'
                        ? 'باز'
                        : tkt.status === 'in_progress'
                        ? 'در حال پیگیری'
                        : tkt.status === 'waiting_user'
                        ? 'پاسخ داده شده'
                        : tkt.status === 'resolved'
                        ? 'حل شده'
                        : 'بسته شده'}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] line-clamp-1 ${
                      selectedTicketId === tkt.id ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    کاربر: {tkt.userName} • {tkt.categoryLabel}
                  </p>
                  <p
                    className={`text-[10px] flex items-center gap-1 ${
                      selectedTicketId === tkt.id ? 'text-slate-400' : 'text-slate-400'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    <span>{formatDate(tkt.updatedAt)}</span>
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            {!selectedTicket ? (
              <div className="py-12 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
                <MessageSquare className="w-6 h-6" />
                <span>برای دیدن گفتگو و پاسخ دادن، یک تیکت را انتخاب کنید.</span>
              </div>
            ) : (
              <>
                <div className="border-b border-slate-100 pb-3 space-y-1">
                  <h3 className="text-sm font-bold text-slate-900">{selectedTicket.subject}</h3>
                  <p className="text-[11px] text-slate-500">
                    ارسال‌کننده: {selectedTicket.userName} • دسته: {selectedTicket.categoryLabel}
                  </p>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {(selectedTicket.messages || []).map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-xl text-xs border ${
                        m.senderRole === 'admin'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] opacity-75 mb-1">
                        <span className="font-bold">{m.senderName}</span>
                        <span>{formatDate(m.createdAt)}</span>
                      </div>
                      <p className="leading-relaxed whitespace-pre-wrap">{m.body}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendTicketReply} className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={ticketStatusDraft}
                      onChange={(e) => setTicketStatusDraft(e.target.value as SupportTicketStatus)}
                      className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                    >
                      <option value="in_progress">در حال پیگیری</option>
                      <option value="waiting_user">پاسخ داده شده (انتظار کاربر)</option>
                      <option value="resolved">حل شده</option>
                      <option value="closed">بسته شده</option>
                    </select>
                    <input
                      type="text"
                      value={ticketResolutionDraft}
                      onChange={(e) => setTicketResolutionDraft(e.target.value)}
                      placeholder="خلاصه راه‌حل نهایی (در صورت حل شدن)"
                      className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={ticketReplyDraft}
                      onChange={(e) => setTicketReplyDraft(e.target.value)}
                      placeholder="پاسخ مدیر به کاربر..."
                      className="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                      required
                    />
                    <button
                      type="submit"
                      disabled={savingTicket}
                      className="px-4 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>ارسال</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
