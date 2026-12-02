import React, { useState, useRef } from 'react';
import {
  Camera,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Lock,
  ShieldCheck,
  Phone,
  MapPin,
  User,
  Save,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { UserProfile, UserPrivateDoc } from '../../types/backend.ts';
import { IRANIAN_CITIES, getDistrictsForCity } from '../../data/locationsData.ts';
import { fileToOptimizedDataUrl, validateImageFile } from '../../lib/storage.ts';
import { calculateProfileCompletion } from '../../lib/impactCalculator.ts';
import { isValidIranianMobile, normalizeIranianPhone } from '../../utils/phoneUtils.ts';
import { toPersianDigits } from '../../design-system/utils/persian.ts';
import { Button } from '../../design-system/components/Button.tsx';
import { Badge } from '../../design-system/components/Badge.tsx';

interface PersonalInfoPageProps {
  userProfile: UserProfile;
  userPrivate: UserPrivateDoc | null;
  onToast: (msg: string) => void;
}

export const PersonalInfoPage: React.FC<PersonalInfoPageProps> = ({
  userProfile,
  userPrivate,
  onToast,
}) => {
  const { updateUserProfileData, verifyMobileNumber } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [displayName, setDisplayName] = useState(userProfile.displayName || '');
  const [city, setCity] = useState(userProfile.city || 'تهران');
  const [district, setDistrict] = useState(
    userProfile.district && userProfile.district !== 'انتخاب‌نشده' ? userProfile.district : ''
  );
  const [bio, setBio] = useState(userProfile.bio || '');
  const [address, setAddress] = useState(userPrivate?.address || userProfile.address || '');
  const [avatarUrl, setAvatarUrl] = useState(userProfile.avatarUrl || '');

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Mobile phone verification flow
  const initialPhone = userPrivate?.phoneNumber || userProfile.phoneNumber || '';
  const isAlreadyVerified = Boolean(userPrivate?.phoneVerified || userProfile.phoneVerified);
  const [phoneInput, setPhoneInput] = useState(initialPhone);
  const [otpStep, setOtpStep] = useState<'idle' | 'code_sent'>('idle');
  const [generatedOtp, setGeneratedOtp] = useState<string>('');
  const [otpInput, setOtpInput] = useState('');
  const [isVerifyingPhone, setIsVerifyingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const availableDistricts = getDistrictsForCity(city);
  const completion = calculateProfileCompletion(
    { ...userProfile, displayName, city, district, bio, avatarUrl },
    userPrivate
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);

    const valid = validateImageFile(file);
    if (!valid.valid) {
      setFormError(valid.error || 'فایل تصویر نامعتبر است.');
      return;
    }

    setIsUploadingPhoto(true);
    try {
      // Compress under 200KB limit enforced in firestore.rules
      const optimized = await fileToOptimizedDataUrl(file, 360, 0.78);
      if (optimized.length > 195000) {
        const ultraCompact = await fileToOptimizedDataUrl(file, 260, 0.65);
        setAvatarUrl(ultraCompact);
      } else {
        setAvatarUrl(optimized);
      }
      onToast('عکس انتخاب شد. برای ثبت، دکمه ذخیره را بزنید.');
    } catch {
      setFormError('عکس پردازش نشد. عکس دیگری انتخاب کنید.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (displayName.trim().length < 3) {
      setFormError('نام و نام خانوادگی باید حداقل ۳ حرف باشد.');
      return;
    }
    if (!city.trim()) {
      setFormError('شهر خود را انتخاب کنید.');
      return;
    }

    setIsSaving(true);
    try {
      await updateUserProfileData({
        displayName: displayName.trim(),
        city: city.trim(),
        district: district.trim() || 'انتخاب‌نشده',
        bio: bio.trim(),
        address: address.trim(),
        avatarUrl: avatarUrl || '',
      });
      onToast('تغییرات ذخیره شد.');
    } catch (err: any) {
      setFormError(err?.message || 'تغییرات ذخیره نشد. دوباره امتحان کنید.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendOtp = () => {
    setPhoneError(null);
    const normalized = normalizeIranianPhone(phoneInput);
    if (!isValidIranianMobile(normalized)) {
      setPhoneError('شماره موبایل ۱۱ رقمی معتبر وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).');
      return;
    }
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(code);
    setOtpInput('');
    setOtpStep('code_sent');
  };

  const handleConfirmOtp = async () => {
    setPhoneError(null);
    if (otpInput.trim() !== generatedOtp) {
      setPhoneError('کد تایید اشتباه است. دوباره امتحان کنید.');
      return;
    }
    setIsVerifyingPhone(true);
    try {
      await verifyMobileNumber(phoneInput);
      setOtpStep('idle');
      setGeneratedOtp('');
      onToast('شماره موبایل شما تایید شد.');
    } catch (err: any) {
      setPhoneError(err?.message || 'شماره تایید نشد. دوباره امتحان کنید.');
    } finally {
      setIsVerifyingPhone(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 text-start">
      {/* Completion Checklist */}
      <section className="bg-white rounded-3xl p-5 border border-[#E2E8F0] shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-[#2563EB]" />
            <h2 className="text-sm font-bold text-[#0F172A]">تکمیل پروفایل</h2>
          </div>
          <Badge variant={completion.percentage === 100 ? 'success' : 'brand'} size="sm">
            {toPersianDigits(completion.percentage)}٪ تکمیل
          </Badge>
        </div>
        <div className="w-full h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
            style={{ width: `${completion.percentage}%` }}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {completion.checks.map((item) => (
            <div
              key={item.id}
              className={`flex items-center gap-2 text-xs px-3 py-2 rounded-xl border ${
                item.completed
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                  : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
              }`}
            >
              <CheckCircle2
                size={14}
                className={item.completed ? 'text-emerald-600 shrink-0' : 'text-slate-300 shrink-0'}
              />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Personal Information & Photo Form */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs flex flex-col gap-5"
      >
        <div className="flex items-center gap-2 border-b border-[#F1F5F9] pb-3">
          <User size={18} className="text-[#2563EB]" />
          <h2 className="text-sm font-bold text-[#0F172A]">مشخصات و عکس پروفایل</h2>
        </div>

        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Avatar uploader */}
        <div className="flex flex-wrap items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName || 'کاربر مالتو'}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-2xl object-cover border border-[#E2E8F0] shadow-xs"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center font-black text-2xl border border-[#BFDBFE]">
              {displayName ? displayName.charAt(0) : 'م'}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isUploadingPhoto}
                startIcon={<Camera size={14} />}
                onClick={() => fileInputRef.current?.click()}
              >
                تغییر عکس
              </Button>
              {avatarUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  startIcon={<Trash2 size={14} />}
                  onClick={() => setAvatarUrl('')}
                  className="text-rose-600 hover:bg-rose-50"
                >
                  حذف عکس
                </Button>
              )}
            </div>
            <p className="text-[11px] text-[#64748B]">
              فرمت‌های مجاز: JPG، PNG، WEBP
            </p>
          </div>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#0F172A]">نام و نام خانوادگی *</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="مثلاً سارا رادمهر"
              className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#0F172A]">شهر محل سکونت *</label>
            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setDistrict('');
              }}
              className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            >
              {IRANIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#0F172A]">محله یا محدوده</label>
            {availableDistricts.length > 0 ? (
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              >
                <option value="">انتخاب محله...</option>
                {availableDistricts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="نام محله"
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A]"
              />
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5">
              <span>آدرس (اختیاری و محرمانه)</span>
              <Lock size={12} className="text-emerald-600" />
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="برای هماهنگی راحت‌تر تحویل"
              className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-[#0F172A]">معرفی کوتاه (اختیاری)</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            maxLength={300}
            placeholder="کوتاه درباره خودتان یا چیزهایی که می‌خواهید اهدا کنید بنویسید..."
            className="w-full p-3 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] resize-none"
          />
          <span className="text-[11px] text-[#94A3B8] font-num">
            {toPersianDigits(bio.length)} / {toPersianDigits(300)} کاراکتر
          </span>
        </div>

        <div className="flex justify-end pt-2 border-t border-[#F1F5F9]">
          <Button type="submit" variant="primary" isLoading={isSaving} startIcon={<Save size={15} />}>
            ذخیره تغییرات
          </Button>
        </div>
      </form>

      {/* Mobile Number & Verification */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
          <div className="flex items-center gap-2">
            <Phone size={18} className="text-[#2563EB]" />
            <h2 className="text-sm font-bold text-[#0F172A]">شماره موبایل</h2>
          </div>
          <Badge variant={isAlreadyVerified ? 'success' : 'warning'} size="sm">
            {isAlreadyVerified ? 'تایید شده' : 'در انتظار تایید'}
          </Badge>
        </div>

        <div className="p-3 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E3A8A] flex items-start gap-2">
          <Lock size={15} className="shrink-0 mt-0.5 text-[#2563EB]" />
          <span>
            شماره موبایل شما محرمانه است و در آگهی‌ها نمایش داده نمی‌شود.
          </span>
        </div>

        {phoneError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{phoneError}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="tel"
            dir="ltr"
            value={phoneInput}
            onChange={(e) => {
              setPhoneInput(e.target.value);
              if (otpStep === 'code_sent') setOtpStep('idle');
            }}
            placeholder="09123456789"
            className="flex-1 h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm font-num text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
          <Button type="button" variant="outline" onClick={handleSendOtp} startIcon={<KeyRound size={14} />}>
            {isAlreadyVerified && normalizeIranianPhone(phoneInput) === normalizeIranianPhone(initialPhone)
              ? 'تایید دوباره'
              : 'ارسال کد تایید'}
          </Button>
        </div>

        {otpStep === 'code_sent' && (
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#475569]">کد تایید:</span>
              <span className="font-black text-[#2563EB] text-base font-num tracking-widest" dir="ltr">
                {generatedOtp}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                maxLength={4}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="کد ۴ رقمی"
                className="flex-1 h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm text-center font-num"
              />
              <Button
                type="button"
                variant="primary"
                isLoading={isVerifyingPhone}
                onClick={handleConfirmOtp}
              >
                تایید
              </Button>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-[#F1F5F9] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#64748B]">
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-[#94A3B8]" />
            <span>موقعیت فعلی: {city} {district ? `(${district})` : ''}</span>
          </div>
          <div className="flex items-center gap-2 font-num">
            <ShieldCheck size={14} className="text-[#94A3B8]" />
            <span>شناسه کاربری: {userProfile.uid.slice(0, 14)}...</span>
          </div>
        </div>
      </section>
    </div>
  );
};
