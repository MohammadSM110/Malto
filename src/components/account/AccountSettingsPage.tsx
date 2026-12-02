import React, { useState } from 'react';
import {
  Bell,
  Lock,
  Shield,
  LogOut,
  Trash2,
  User,
  FileText,
  Info,
  ChevronLeft,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { NotificationSettings, PrivacySettings } from '../../types/backend.ts';
import { Button } from '../../design-system/components/Button.tsx';
import { AccountSubpage } from './types.ts';

interface AccountSettingsPageProps {
  onNavigate: (subpage: AccountSubpage) => void;
  onToast: (msg: string) => void;
}

export const AccountSettingsPage: React.FC<AccountSettingsPageProps> = ({
  onNavigate,
  onToast,
}) => {
  const {
    userProfile,
    userPrivate,
    updateNotificationSettings,
    updatePrivacySettings,
    signOut,
    deleteAccount,
  } = useAuth();

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const notifSettings: NotificationSettings = {
    newRequests: true,
    requestUpdates: true,
    supportReplies: true,
    reportUpdates: true,
    impactMilestones: true,
    ...(userPrivate?.notificationSettings || userProfile?.notificationSettings || {}),
  };

  const privacySettings: PrivacySettings = {
    showCityPublicly: true,
    showDistrictOnItems: true,
    allowDirectRequestMessages: true,
    hidePhoneFromAllUsers: true,
    ...(userPrivate?.privacySettings || userProfile?.privacySettings || {}),
  };

  const handleToggleNotif = async (key: keyof NotificationSettings) => {
    try {
      await updateNotificationSettings({ [key]: !notifSettings[key] });
      onToast('ذخیره شد.');
    } catch {
      onToast('تنظیمات ذخیره نشد. دوباره امتحان کنید.');
    }
  };

  const handleTogglePrivacy = async (key: 'showCityPublicly' | 'showDistrictOnItems' | 'allowDirectRequestMessages') => {
    try {
      await updatePrivacySettings({ [key]: !privacySettings[key] });
      onToast('ذخیره شد.');
    } catch {
      onToast('تنظیمات حریم خصوصی ذخیره نشد. دوباره امتحان کنید.');
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (deleteConfirmText.trim() !== 'حذف') return;
    setIsDeleting(true);
    try {
      await deleteAccount();
      setIsDeleteModalOpen(false);
      onToast('حساب شما حذف شد.');
    } catch {
      onToast('حساب حذف نشد. دوباره امتحان کنید.');
    } finally {
      setIsDeleting(false);
    }
  };

  const ToggleRow: React.FC<{
    label: string;
    description: string;
    checked: boolean;
    onChange: () => void;
    disabled?: boolean;
  }> = ({ label, description, checked, onChange, disabled }) => (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-[#F1F5F9] last:border-b-0">
      <div className="space-y-0.5">
        <span className="text-xs font-bold text-[#0F172A] block">{label}</span>
        <span className="text-[11px] text-[#64748B] block">{description}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={onChange}
        className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
          checked ? 'bg-[#2563EB]' : 'bg-[#CBD5E1]'
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <div
          className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
            checked ? '-translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-5 text-start">
      {/* Quick Shortcuts to Profile / Phone / City */}
      <section className="bg-white rounded-3xl p-5 border border-[#E2E8F0] shadow-xs space-y-2">
        <h2 className="text-sm font-bold text-[#0F172A] mb-2 flex items-center gap-2">
          <User size={17} className="text-[#2563EB]" />
          <span>اطلاعات حساب</span>
        </h2>
        <button
          type="button"
          onClick={() => onNavigate('personal-info')}
          className="w-full p-3 rounded-2xl bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] flex items-center justify-between text-xs font-semibold text-[#0F172A] cursor-pointer"
        >
          <span>ویرایش نام، عکس، موبایل و شهر ({userProfile?.city || 'تهران'})</span>
          <ChevronLeft size={15} className="text-[#64748B]" />
        </button>
      </section>

      {/* Notification Preferences */}
      <section className="bg-white rounded-3xl p-5 border border-[#E2E8F0] shadow-xs space-y-2">
        <div className="flex items-center gap-2 pb-2 border-b border-[#F1F5F9]">
          <Bell size={17} className="text-[#2563EB]" />
          <h2 className="text-sm font-bold text-[#0F172A]">اعلان‌ها</h2>
        </div>

        <ToggleRow
          label="درخواست‌های جدید"
          description="وقتی کسی برای آگهی شما درخواست می‌فرستد"
          checked={notifSettings.newRequests}
          onChange={() => handleToggleNotif('newRequests')}
        />
        <ToggleRow
          label="وضعیت درخواست‌های من"
          description="وقتی درخواست شما تایید، رد یا تکمیل می‌شود"
          checked={notifSettings.requestUpdates}
          onChange={() => handleToggleNotif('requestUpdates')}
        />
        <ToggleRow
          label="پاسخ‌های پشتیبانی"
          description="وقتی تیم پشتیبانی به پیام شما پاسخ می‌دهد"
          checked={notifSettings.supportReplies}
          onChange={() => handleToggleNotif('supportReplies')}
        />
        <ToggleRow
          label="نتیجه گزارش‌ها"
          description="وقتی وضعیت گزارش‌های شما تغییر می‌کند"
          checked={notifSettings.reportUpdates}
          onChange={() => handleToggleNotif('reportUpdates')}
        />
        <ToggleRow
          label="دستاوردهای زیست‌محیطی"
          description="وقتی آمار بازیافت شما تایید می‌شود یا به هدفتان می‌رسید"
          checked={notifSettings.impactMilestones}
          onChange={() => handleToggleNotif('impactMilestones')}
        />
      </section>

      {/* Privacy & Security */}
      <section className="bg-white rounded-3xl p-5 border border-[#E2E8F0] shadow-xs space-y-2">
        <div className="flex items-center gap-2 pb-2 border-b border-[#F1F5F9]">
          <Lock size={17} className="text-emerald-600" />
          <h2 className="text-sm font-bold text-[#0F172A]">حریم خصوصی</h2>
        </div>

        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2 my-2">
          <Shield size={15} className="text-emerald-600 shrink-0 mt-0.5" />
          <span>
            شماره موبایل، ایمیل و آدرس دقیق شما هیچ‌وقت برای دیگران نمایش داده نمی‌شود.
          </span>
        </div>

        <ToggleRow
          label="نمایش شهر در آگهی‌ها"
          description="تا همشهریان آگهی‌های شما را راحت‌تر پیدا کنند"
          checked={privacySettings.showCityPublicly}
          onChange={() => handleTogglePrivacy('showCityPublicly')}
        />
        <ToggleRow
          label="نمایش محله در جزئیات آگهی"
          description="کمک می‌کند هماهنگی تحویل حضوری راحت‌تر شود"
          checked={privacySettings.showDistrictOnItems}
          onChange={() => handleTogglePrivacy('showDistrictOnItems')}
        />
        <ToggleRow
          label="دریافت پیام همراه درخواست"
          description="کاربران بتوانند هنگام درخواست یک توضیح کوتاه بنویسند"
          checked={privacySettings.allowDirectRequestMessages}
          onChange={() => handleTogglePrivacy('allowDirectRequestMessages')}
        />
      </section>

      {/* Terms & About */}
      <section className="bg-white rounded-3xl p-5 border border-[#E2E8F0] shadow-xs space-y-2">
        <button
          type="button"
          onClick={() => onNavigate('terms')}
          className="w-full p-3 rounded-2xl hover:bg-[#F8FAFC] flex items-center justify-between text-xs font-semibold text-[#0F172A] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <FileText size={15} className="text-[#64748B]" />
            <span>قوانین مالتو</span>
          </span>
          <ChevronLeft size={15} className="text-[#94A3B8]" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="w-full p-3 rounded-2xl hover:bg-[#F8FAFC] flex items-center justify-between text-xs font-semibold text-[#0F172A] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Info size={15} className="text-[#64748B]" />
            <span>درباره مالتو</span>
          </span>
          <ChevronLeft size={15} className="text-[#94A3B8]" />
        </button>
      </section>

      {/* Logout & Account Deletion */}
      <section className="bg-white rounded-3xl p-5 border border-[#E2E8F0] shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <Button
          variant="outline"
          size="md"
          startIcon={<LogOut size={15} />}
          onClick={() => signOut()}
          className="text-slate-700"
        >
          خروج از حساب
        </Button>

        <Button
          variant="ghost"
          size="md"
          startIcon={<Trash2 size={15} />}
          onClick={() => {
            setDeleteConfirmText('');
            setIsDeleteModalOpen(true);
          }}
          className="text-rose-600 hover:bg-rose-50"
        >
          حذف حساب
        </Button>
      </section>

      {/* Strict Delete Account Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#E2E8F0] shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle size={20} />
              <h3 className="text-sm font-bold text-[#0F172A]">حذف حساب کاربری</h3>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              با حذف حساب، آگهی‌های فعال شما غیرفعال و اطلاعات خصوصی پاک می‌شوند. برای تایید، کلمه «حذف» را بنویسید.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="بنویسید: حذف"
              className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm text-[#0F172A]"
            />
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setIsDeleteModalOpen(false)}
              >
                انصراف
              </Button>
              <Button
                variant="danger"
                size="sm"
                className="flex-1"
                isLoading={isDeleting}
                disabled={deleteConfirmText.trim() !== 'حذف'}
                onClick={handleConfirmDeleteAccount}
              >
                حذف حساب
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
