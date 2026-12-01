import React, { useState, useEffect } from 'react';
import { useAuth, isDistrictMissing } from '../context/AuthContext.tsx';
import { Modal } from '../design-system/components/Modal.tsx';
import { Button } from '../design-system/components/Button.tsx';
import { Input } from '../design-system/components/Input.tsx';
import {
  ShieldCheck,
  HeartHandshake,
  CheckCircle2,
  LogOut,
  AlertCircle,
  MapPin,
  UserPlus,
  LogIn,
  Building2,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Mail,
  HelpCircle,
  Loader2,
} from 'lucide-react';
import {
  IRANIAN_CITIES,
  getDistrictsForCity,
  DEFAULT_CITY,
  DEFAULT_DISTRICT,
} from '../data/locationsData.ts';
import {
  normalizeIranianPhone,
  isValidIranianMobile,
} from '../utils/phoneUtils.ts';

const GoogleIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 18,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

export interface AuthPanelContentProps {
  onDismiss?: () => void;
  onAuthenticated?: () => void;
  dismissLabel?: string;
  showProtectedPrompt?: boolean;
  onModeChange?: (mode: 'login' | 'register' | 'forgot-password') => void;
}

export const AuthPanelContent: React.FC<AuthPanelContentProps> = ({
  onDismiss,
  onAuthenticated,
  dismissLabel = 'انصراف و ادامه مرور آزادانه اقلام (کاربر مهمان)',
  showProtectedPrompt = true,
  onModeChange,
}) => {
  const {
    currentUser,
    userProfile,
    closeAuthModal,
    authPrompt,
    signInWithGoogle,
    loginWithPhone,
    registerWithPhone,
    sendPasswordReset,
    updateUserProfileData,
    completePendingAuth,
    signOut,
    loading,
  } = useAuth();

  const handleDismiss = onDismiss || closeAuthModal;

  // Mode: 'login' | 'register' | 'forgot-password'
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot-password'>('login');

  // Login Form State
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginErrors, setLoginErrors] = useState<{ phone?: string; password?: string }>({});

  // Registration Form State
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCity, setRegCity] = useState(DEFAULT_CITY);
  const [regDistrict, setRegDistrict] = useState(DEFAULT_DISTRICT);
  const [customDistrict, setCustomDistrict] = useState('');
  const [isOtherDistrict, setIsOtherDistrict] = useState(false);
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [regBio, setRegBio] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regErrors, setRegErrors] = useState<{
    name?: string;
    phone?: string;
    district?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  // Forgot Password State
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [isSendingReset, setIsSendingReset] = useState(false);

  // General Auth & Google state
  const [authError, setAuthError] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Profile completion state (if logged in without district, e.g., new Google user)
  const [needsDistrictCompletion, setNeedsDistrictCompletion] = useState(false);
  const [missingDistrictCity, setMissingDistrictCity] = useState(DEFAULT_CITY);
  const [missingDistrictVal, setMissingDistrictVal] = useState(DEFAULT_DISTRICT);
  const [isOtherCompletionDistrict, setIsOtherCompletionDistrict] = useState(false);
  const [customCompletionDistrict, setCustomCompletionDistrict] = useState('');
  const [completionError, setCompletionError] = useState<string | null>(null);
  const [isSavingDistrict, setIsSavingDistrict] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Update district dropdown when registration city changes
  useEffect(() => {
    const districts = getDistrictsForCity(regCity);
    if (districts.length > 0) {
      setRegDistrict(districts[0]);
      setIsOtherDistrict(false);
    }
  }, [regCity]);

  // Check if current user profile is missing district
  useEffect(() => {
    if (userProfile && isDistrictMissing(userProfile.district)) {
      setNeedsDistrictCompletion(true);
      const nextCity = userProfile.city || DEFAULT_CITY;
      setMissingDistrictCity(nextCity);
      const dists = getDistrictsForCity(nextCity);
      setMissingDistrictVal(dists[0] || DEFAULT_DISTRICT);
      setIsOtherCompletionDistrict(false);
      setCustomCompletionDistrict('');
      setCompletionError(null);
    } else {
      setNeedsDistrictCompletion(false);
    }
  }, [userProfile]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [userProfile?.avatarUrl]);

  // Clear errors when switching tabs
  const switchMode = (mode: 'login' | 'register' | 'forgot-password') => {
    setAuthMode(mode);
    onModeChange?.(mode);
    setAuthError(null);
    setLoginErrors({});
    setRegErrors({});
    setResetError(null);
    setResetSuccess(null);
  };

  /**
   * Handle One-Tap Google Sign-In / Sign-Up
   */
  const handleGoogleAuth = async () => {
    setAuthError(null);
    setLoginErrors({});
    setRegErrors({});
    setIsGoogleLoading(true);

    try {
      const profile = await signInWithGoogle();
      if (profile && !isDistrictMissing(profile.district)) {
        onAuthenticated?.();
      }
    } catch (err: any) {
      const code = err?.code;
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('پنجره ورود گوگل بسته شد. در صورت تمایل دوباره تلاش کنید.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('پنجره ورود گوگل توسط مرورگر مسدود شد. لطفاً اجازه باز شدن پنجره را بدهید.');
      } else if (code === 'auth/network-request-failed') {
        setAuthError('خطا در اتصال اینترنت. لطفاً اتصال خود را بررسی کرده و دوباره تلاش کنید.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('دامنه فعلی برای ورود گوگل در تنظیمات احراز هویت مجاز نشده است.');
      } else if (code === 'auth/account-exists-with-different-credential') {
        setAuthError('حسابی با این ایمیل از طریق روش دیگری ثبت شده است.');
      } else {
        setAuthError(err?.message || 'خطا در اتصال به حساب گوگل. لطفاً دوباره امتحان کنید.');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  /**
   * Handle Phone / Email + Password Login
   */
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const errors: { phone?: string; password?: string } = {};
    const trimmedInput = loginPhone.trim();
    const isEmail = trimmedInput.includes('@');
    const normalizedPhone = isEmail ? '' : normalizeIranianPhone(trimmedInput);

    if (!trimmedInput) {
      errors.phone = 'شماره موبایل یا ایمیل الزامی است.';
    } else if (!isEmail && !isValidIranianMobile(normalizedPhone)) {
      errors.phone = 'لطفاً یک شماره موبایل معتبر ۱۱ رقمی (مانند ۰۹۱۲۳۴۵۶۷۸۹) یا ایمیل وارد کنید.';
    }

    if (!loginPassword) {
      errors.password = 'رمز عبور الزامی است.';
    }

    if (Object.keys(errors).length > 0) {
      setLoginErrors(errors);
      return;
    }

    setLoginErrors({});

    try {
      await loginWithPhone(trimmedInput, loginPassword);
      onAuthenticated?.();
    } catch (err: any) {
      setAuthError(err?.message || 'خطا در ورود به حساب کاربری. لطفاً دوباره امتحان کنید.');
    }
  };

  /**
   * Handle Registration Submit with Required Phone, City, District, Password and Confirm Password
   */
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const finalDistrict = isOtherDistrict ? customDistrict.trim() : regDistrict.trim();
    const normalizedPhone = normalizeIranianPhone(regPhone);

    const errors: {
      name?: string;
      phone?: string;
      district?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    // 1. Full name validation
    if (!regName.trim()) {
      errors.name = 'نام و نام خانوادگی الزامی است.';
    } else if (regName.trim().length < 3) {
      errors.name = 'نام و نام خانوادگی باید حداقل ۳ حرف باشد.';
    }

    // 2. Phone number validation (REQUIRED)
    if (!regPhone.trim()) {
      errors.phone = 'شماره موبایل الزامی است.';
    } else if (!isValidIranianMobile(normalizedPhone)) {
      errors.phone = 'شماره موبایل معتبر نیست. لطفاً یک شماره ۱۱ رقمی با ۰۹ (مانند ۰۹۱۲۳۴۵۶۷۸۹) وارد فرمایید.';
    }

    // 3. District validation (REQUIRED)
    if (!finalDistrict) {
      errors.district = 'انتخاب یا ثبت محله سکونت الزامی است.';
    }

    // 4. Password validation (REQUIRED)
    if (!regPassword) {
      errors.password = 'رمز عبور الزامی است.';
    } else if (regPassword.length < 6) {
      errors.password = 'رمز عبور باید حداقل ۶ کاراکتر باشد.';
    }

    // 5. Confirm password validation (REQUIRED & MATCH)
    if (!regConfirmPassword) {
      errors.confirmPassword = 'تکرار رمز عبور الزامی است.';
    } else if (regPassword !== regConfirmPassword) {
      errors.confirmPassword = 'تکرار رمز عبور با رمز عبور وارد شده مطابقت ندارد.';
    }

    if (Object.keys(errors).length > 0) {
      setRegErrors(errors);
      return;
    }

    setRegErrors({});

    try {
      await registerWithPhone({
        displayName: regName.trim(),
        phoneNumber: normalizedPhone,
        password: regPassword,
        city: regCity,
        district: finalDistrict,
        bio: regBio.trim() || undefined,
        email: regEmail.trim() || undefined,
      });
      onAuthenticated?.();
    } catch (err: any) {
      setAuthError(err?.message || 'مشکلی در ثبت‌نام پیش آمد. لطفاً دوباره بررسی کنید.');
    }
  };

  /**
   * Handle Forgot Password Email Reset
   */
  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetSuccess(null);

    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setResetError('لطفاً یک آدرس ایمیل معتبر وارد فرمایید.');
      return;
    }

    setIsSendingReset(true);
    try {
      await sendPasswordReset(resetEmail.trim());
      setResetSuccess(
        'پیوند بازیابی رمز عبور با موفقیت به ایمیل شما ارسال شد. لطفاً صندوق ورودی و پوشه هرزنامه (Spam) را بررسی فرمایید.'
      );
    } catch (err: any) {
      setResetError(err?.message || 'ارسال ایمیل بازیابی با خطا مواجه شد. لطفاً دوباره بررسی فرمایید.');
    } finally {
      setIsSendingReset(false);
    }
  };

  /**
   * Handle Missing District Update (Post-Google Registration Step)
   */
  const handleSaveMissingDistrict = async () => {
    const finalDistrict = isOtherCompletionDistrict
      ? customCompletionDistrict.trim()
      : missingDistrictVal.trim();

    if (!finalDistrict || finalDistrict.length < 2) {
      setCompletionError('لطفاً نام محله سکونت خود را انتخاب یا وارد فرمایید (حداقل ۲ حرف).');
      return;
    }

    setCompletionError(null);
    setIsSavingDistrict(true);
    try {
      await updateUserProfileData({
        city: missingDistrictCity,
        district: finalDistrict,
      });
      setNeedsDistrictCompletion(false);
      completePendingAuth();
      onAuthenticated?.();
    } catch (err) {
      console.error('Failed to update district:', err);
      setCompletionError('ذخیره شهر و محله با خطا مواجه شد. لطفاً دوباره امتحان کنید.');
    } finally {
      setIsSavingDistrict(false);
    }
  };

  const promptConfig = authPrompt || {
    isOpen: false,
    title: 'حساب کاربری مالتو',
    description: 'پلتفرم ۱۰۰٪ رایگان اهدای کالا بدون قیمت و خرید/فروش',
    actionType: 'general',
  };

  const currentDistricts = getDistrictsForCity(regCity);
  const completionDistricts = getDistrictsForCity(missingDistrictCity);

  return (
      <div className="flex flex-col text-start">
        {/* Context badge if triggered by a protected action */}
        {showProtectedPrompt && promptConfig.actionType && promptConfig.actionType !== 'general' && (
          <div className="mb-4 p-3 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E40AF] flex items-start gap-2">
            <ShieldCheck size={16} className="text-[#2563EB] shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              {promptConfig.actionType === 'create_giveaway' && (
                <span>
                  <strong>اقدام نیازمند حساب:</strong> برای ثبت کالای اهدایی و مشخص بودن محله تحویل برای همسایگان، لطفاً وارد حساب خود شوید.
                </span>
              )}
              {promptConfig.actionType === 'request_item' && (
                <span>
                  <strong>اقدام نیازمند حساب:</strong> برای ارسال درخواست دریافت و هماهنگی با اهداکننده، ثبت مشخصات و شماره تماس الزامی است.
                </span>
              )}
              {promptConfig.actionType === 'manage_content' && (
                <span>
                  <strong>اقدام نیازمند حساب:</strong> برای مشاهده پیام‌ها، اعلان‌ها و پیگیری هدایا، لطفاً وارد حساب شوید.
                </span>
              )}
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {authError && (
          <div className="p-3 mb-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2 leading-relaxed">
            <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        {/* ========================================================================= */}
        {/* CASE 1: USER IS ALREADY LOGGED IN */}
        {/* ========================================================================= */}
        {userProfile || currentUser ? (
          <div className="flex flex-col gap-4">
            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                {userProfile?.avatarUrl && !avatarFailed ? (
                  <img
                    src={userProfile.avatarUrl}
                    alt={userProfile.displayName || 'تصویر کاربر'}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-12 h-12 rounded-2xl object-cover border border-[#E2E8F0] shrink-0 shadow-xs"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-[#2563EB] text-white font-bold flex items-center justify-center text-base shrink-0 shadow-xs">
                    {userProfile?.displayName ? userProfile.displayName.charAt(0) : 'م'}
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5 flex-wrap">
                    <span className="truncate">{userProfile?.displayName || 'کاربر مالتو'}</span>
                    <span className="text-[10px] text-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 rounded-full font-medium shrink-0">
                      متصل
                    </span>
                  </h4>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-[#64748B]">
                    <span className="flex items-center gap-1">
                      <MapPin size={13} className="text-[#2563EB] shrink-0" />
                      <span>
                        {userProfile?.city || 'تهران'} /{' '}
                        {isDistrictMissing(userProfile?.district)
                          ? 'محله انتخاب‌نشده'
                          : userProfile?.district}
                      </span>
                    </span>
                    {userProfile?.phoneNumber && (
                      <span className="flex items-center gap-1 font-mono" dir="ltr">
                        <Phone size={12} className="text-[#64748B]" />
                        <span>{userProfile.phoneNumber}</span>
                      </span>
                    )}
                    {!userProfile?.phoneNumber && userProfile?.email && (
                      <span className="flex items-center gap-1 truncate max-w-[190px]" dir="ltr">
                        <Mail size={12} className="text-[#64748B] shrink-0" />
                        <span className="truncate">{userProfile.email}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Prompt to complete required city & district if missing (e.g. post-Google sign-up) */}
            {needsDistrictCompletion ? (
              <div className="p-4 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E3A8A] flex flex-col gap-3">
                <div className="flex items-start gap-2">
                  <MapPin size={17} className="text-[#2563EB] shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <strong className="block text-[#0F172A] mb-0.5">
                      مرحله پایانی: انتخاب شهر و محله شما
                    </strong>
                    <span>
                      حساب گوگل شما با موفقیت متصل شد! برای نمایش هدایای رایگان اطراف و هماهنگی با همسایگان، شهر و محله خود را انتخاب کنید:
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-semibold text-[#0F172A] block mb-1">
                      شهر: <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={missingDistrictCity}
                        onChange={(e) => {
                          setMissingDistrictCity(e.target.value);
                          const dists = getDistrictsForCity(e.target.value);
                          if (dists.length > 0) setMissingDistrictVal(dists[0]);
                          setIsOtherCompletionDistrict(false);
                          setCompletionError(null);
                        }}
                        className="w-full h-10 px-3 pr-8 rounded-xl bg-white border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 cursor-pointer"
                      >
                        {IRANIAN_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <Building2
                        size={15}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-[#0F172A]">
                        محله: <span className="text-red-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsOtherCompletionDistrict(!isOtherCompletionDistrict);
                          setCompletionError(null);
                        }}
                        className="text-[10px] text-[#2563EB] hover:underline cursor-pointer"
                      >
                        {isOtherCompletionDistrict ? 'انتخاب از لیست' : 'محله دیگر؟'}
                      </button>
                    </div>

                    {isOtherCompletionDistrict ? (
                      <Input
                        value={customCompletionDistrict}
                        onChange={(e) => {
                          setCustomCompletionDistrict(e.target.value);
                          if (completionError) setCompletionError(null);
                        }}
                        placeholder="نام محله خود را بنویسید..."
                        className="h-10 text-xs bg-white"
                      />
                    ) : (
                      <div className="relative">
                        <select
                          value={missingDistrictVal}
                          onChange={(e) => {
                            setMissingDistrictVal(e.target.value);
                            if (completionError) setCompletionError(null);
                          }}
                          className="w-full h-10 px-3 pr-8 rounded-xl bg-white border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 cursor-pointer"
                        >
                          {completionDistricts.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                        <MapPin
                          size={15}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#2563EB] pointer-events-none"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {completionError && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[11px] flex items-start gap-1.5">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{completionError}</span>
                  </div>
                )}

                <Button
                  variant="primary"
                  size="md"
                  disabled={isSavingDistrict}
                  onClick={handleSaveMissingDistrict}
                  className="w-full font-bold shadow-md shadow-[#2563EB]/20 cursor-pointer"
                >
                  {isSavingDistrict ? 'در حال ذخیره...' : 'ذخیره شهر و محله و ورود به مالتو'}
                </Button>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534] flex items-start gap-2">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <div>
                  <strong>شما عضو فعال مالتو هستید.</strong> اکنون می‌توانید بدون محدودیت کالا ثبت کنید، درخواست دریافت ارسال کنید و با هم‌محله‌ای‌ها هماهنگ شوید.
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDismiss}
                className="flex-1"
              >
                {needsDistrictCompletion ? 'بعداً انتخاب می‌کنم' : 'بازگشت به برنامه'}
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={signOut}
                startIcon={<LogOut size={14} />}
                className="flex-1"
              >
                خروج از حساب
              </Button>
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* CASE 2: AUTH FORMS (LOGIN / SIGN UP / FORGOT PASSWORD) */
          /* ========================================================================= */
          <div className="flex flex-col gap-3">
            {/* Mode Switcher Tabs (Only visible when NOT in forgot password mode) */}
            {authMode !== 'forgot-password' && (
              <div className="flex p-1 bg-[#F1F5F9] rounded-2xl border border-[#E2E8F0] mb-1">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-white text-[#2563EB] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <LogIn size={15} />
                  <span>ورود به حساب</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-white text-[#2563EB] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <UserPlus size={15} />
                  <span>ثبت‌نام کاربر جدید</span>
                </button>
              </div>
            )}

            {/* ------------------------------------------------------------------ */}
            {/* TAB 1: LOGIN (GOOGLE ONE-TAP + PHONE + PASSWORD) */}
            {/* ------------------------------------------------------------------ */}
            {authMode === 'login' && (
              <div className="flex flex-col gap-3.5">
                {/* Google Sign-In Button at Top */}
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={loading || isGoogleLoading}
                  className="w-full min-h-[44px] h-11 px-4 rounded-xl bg-white hover:bg-[#F8FAFC] active:scale-[0.98] border border-[#E2E8F0] hover:border-[#CBD5E1] text-[#0F172A] text-xs sm:text-[13px] font-semibold flex items-center justify-center gap-2.5 shadow-2xs transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/30 whitespace-nowrap"
                >
                  {isGoogleLoading ? (
                    <Loader2 size={17} className="animate-spin text-[#2563EB] shrink-0" />
                  ) : (
                    <GoogleIcon size={18} />
                  )}
                  <span>
                    {isGoogleLoading ? 'در حال اتصال به گوگل...' : 'ورود با حساب گوگل'}
                  </span>
                </button>

                {/* Hairline Divider */}
                <div className="relative flex items-center">
                  <div className="flex-grow border-t border-[#E2E8F0]" />
                  <span className="shrink-0 mx-3 text-[11px] font-medium text-[#64748B]">
                    یا ورود با شماره موبایل
                  </span>
                  <div className="flex-grow border-t border-[#E2E8F0]" />
                </div>

                {/* Phone + Password Login Form */}
                <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3">
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl flex flex-col gap-3">
                    {/* Phone Number Field */}
                    <div>
                      <label className="text-xs font-semibold text-[#0F172A] block mb-1">
                        شماره موبایل <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Input
                          value={loginPhone}
                          onChange={(e) => {
                            setLoginPhone(e.target.value);
                            if (loginErrors.phone) setLoginErrors((prev) => ({ ...prev, phone: undefined }));
                          }}
                          placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                          dir="ltr"
                          error={loginErrors.phone}
                          className="h-10 text-xs font-mono pl-9"
                        />
                        <Phone
                          size={15}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none"
                        />
                      </div>
                    </div>

                    {/* Password Field */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-[#0F172A]">
                          رمز عبور <span className="text-red-500">*</span>
                        </label>
                      </div>
                      <div className="relative">
                        <Input
                          type={showLoginPassword ? 'text' : 'password'}
                          value={loginPassword}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            if (loginErrors.password) setLoginErrors((prev) => ({ ...prev, password: undefined }));
                          }}
                          placeholder="••••••••"
                          dir="ltr"
                          error={loginErrors.password}
                          className="h-10 text-xs font-mono pl-9 pr-9"
                        />
                        <Lock
                          size={15}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword(!showLoginPassword)}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A] p-0.5 cursor-pointer"
                          tabIndex={-1}
                        >
                          {showLoginPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>

                      {/* "Forgot password?" link below password field */}
                      <div className="flex justify-end mt-1.5">
                        <button
                          type="button"
                          onClick={() => switchMode('forgot-password')}
                          className="text-xs text-[#2563EB] hover:underline font-medium cursor-pointer"
                        >
                          فراموشی رمز عبور؟
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={loading}
                    startIcon={<LogIn size={16} />}
                    className="w-full font-bold shadow-md shadow-[#2563EB]/20 cursor-pointer"
                  >
                    {loading ? 'در حال ورود...' : 'ورود به حساب کاربری'}
                  </Button>
                </form>

                {/* Bottom Switcher to Sign Up */}
                <div className="text-center pt-2 border-t border-[#F1F5F9] text-xs text-[#64748B]">
                  <span>هنوز در مالتو عضو نشده‌اید؟ </span>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="text-[#2563EB] font-bold hover:underline cursor-pointer"
                  >
                    ثبت‌نام کاربر جدید
                  </button>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------------ */}
            {/* TAB 2: REGISTRATION (GOOGLE + NAME, PHONE, CITY, DISTRICT, PASSWORD) */}
            {/* ------------------------------------------------------------------ */}
            {authMode === 'register' && (
              <div className="flex flex-col gap-3.5">
                {/* Google Sign-Up Button at Top */}
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={loading || isGoogleLoading}
                  className="w-full min-h-[44px] h-11 px-4 rounded-xl bg-white hover:bg-[#F8FAFC] active:scale-[0.98] border border-[#E2E8F0] hover:border-[#CBD5E1] text-[#0F172A] text-xs sm:text-[13px] font-semibold flex items-center justify-center gap-2.5 shadow-2xs transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/30 whitespace-nowrap"
                >
                  {isGoogleLoading ? (
                    <Loader2 size={17} className="animate-spin text-[#2563EB] shrink-0" />
                  ) : (
                    <GoogleIcon size={18} />
                  )}
                  <span>
                    {isGoogleLoading ? 'در حال اتصال به گوگل...' : 'ثبت‌نام سریع با گوگل'}
                  </span>
                </button>

                {/* Hairline Divider */}
                <div className="relative flex items-center">
                  <div className="flex-grow border-t border-[#E2E8F0]" />
                  <span className="shrink-0 mx-3 text-[11px] font-medium text-[#64748B]">
                    یا ثبت‌نام با شماره موبایل
                  </span>
                  <div className="flex-grow border-t border-[#E2E8F0]" />
                </div>

                <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-3">
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl flex flex-col gap-3">
                  {/* Full Name */}
                  <div>
                    <label className="text-xs font-semibold text-[#0F172A] block mb-1">
                      نام و نام خانوادگی <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={regName}
                      onChange={(e) => {
                        setRegName(e.target.value);
                        if (regErrors.name) setRegErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="مثلاً: مریم احمدی"
                      error={regErrors.name}
                      className="h-10 text-xs"
                    />
                  </div>

                  {/* Phone Number (REQUIRED) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-[#0F172A]">
                        شماره موبایل <span className="text-red-500 font-bold">* (الزامی)</span>
                      </label>
                    </div>
                    <div className="relative">
                      <Input
                        value={regPhone}
                        onChange={(e) => {
                          setRegPhone(e.target.value);
                          if (regErrors.phone) setRegErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                        dir="ltr"
                        error={regErrors.phone}
                        className="h-10 text-xs font-mono pl-9"
                      />
                      <Phone
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none"
                      />
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1">
                      جهت ورود به حساب و هماهنگی دریافت کالا (بدون پیامک تأیید)
                    </p>
                  </div>

                  {/* City & Neighborhood (Required) Selection */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* City Selection */}
                    <div>
                      <label className="text-xs font-semibold text-[#0F172A] block mb-1">
                        انتخاب شهر: <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <select
                          value={regCity}
                          onChange={(e) => setRegCity(e.target.value)}
                          className="w-full h-10 px-3 pr-8 rounded-xl bg-white border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 cursor-pointer"
                        >
                          {IRANIAN_CITIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <Building2
                          size={15}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none"
                        />
                      </div>
                    </div>

                    {/* Neighborhood Selection (REQUIRED) */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-[#0F172A] flex items-center gap-1">
                          <span>انتخاب محله:</span>
                          <span className="text-red-500 font-bold">* (الزامی)</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setIsOtherDistrict(!isOtherDistrict)}
                          className="text-[10px] text-[#2563EB] hover:underline cursor-pointer"
                        >
                          {isOtherDistrict ? 'انتخاب از لیست' : 'محله دیگر؟'}
                        </button>
                      </div>

                      {isOtherDistrict ? (
                        <Input
                          value={customDistrict}
                          onChange={(e) => {
                            setCustomDistrict(e.target.value);
                            if (regErrors.district)
                              setRegErrors((prev) => ({ ...prev, district: undefined }));
                          }}
                          placeholder="نام محله خود را بنویسید..."
                          error={regErrors.district}
                          className="h-10 text-xs"
                        />
                      ) : (
                        <div className="relative">
                          <select
                            value={regDistrict}
                            onChange={(e) => {
                              setRegDistrict(e.target.value);
                              if (regErrors.district)
                                setRegErrors((prev) => ({ ...prev, district: undefined }));
                            }}
                            className={`w-full h-10 px-3 pr-8 rounded-xl bg-white border text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 cursor-pointer ${
                              regErrors.district ? 'border-red-500 bg-red-50/20' : 'border-[#CBD5E1]'
                            }`}
                          >
                            {currentDistricts.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <MapPin
                            size={15}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#2563EB] pointer-events-none"
                          />
                        </div>
                      )}

                      {regErrors.district && (
                        <span className="text-[11px] text-red-600 font-medium block mt-1">
                          {regErrors.district}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Note about why neighborhood is required */}
                  <div className="p-2.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] text-[#1E40AF] flex items-start gap-1.5">
                    <MapPin size={14} className="text-[#2563EB] shrink-0 mt-0.5" />
                    <span>
                      <strong>چرا انتخاب محله الزامی است؟</strong> مالتو یک پلتفرم محله‌محور برای اهدای ۱۰۰٪ رایگان کالا است تا انتقال کالا بین همسایگان نزدیک با کمترین مسافت انجام شود.
                    </span>
                  </div>

                  {/* Password & Confirm Password (REQUIRED) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Password */}
                    <div>
                      <label className="text-xs font-semibold text-[#0F172A] block mb-1">
                        رمز عبور <span className="text-red-500 font-bold">*</span>
                      </label>
                      <div className="relative">
                        <Input
                          type={showRegPassword ? 'text' : 'password'}
                          value={regPassword}
                          onChange={(e) => {
                            setRegPassword(e.target.value);
                            if (regErrors.password) setRegErrors((prev) => ({ ...prev, password: undefined }));
                          }}
                          placeholder="حداقل ۶ کاراکتر"
                          dir="ltr"
                          error={regErrors.password}
                          className="h-10 text-xs font-mono pl-8"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword(!showRegPassword)}
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A] p-0.5 cursor-pointer"
                          tabIndex={-1}
                        >
                          {showRegPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div>
                      <label className="text-xs font-semibold text-[#0F172A] block mb-1">
                        تکرار رمز عبور <span className="text-red-500 font-bold">*</span>
                      </label>
                      <div className="relative">
                        <Input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={regConfirmPassword}
                          onChange={(e) => {
                            setRegConfirmPassword(e.target.value);
                            if (regErrors.confirmPassword)
                              setRegErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                          }}
                          placeholder="تکرار دقیق رمز عبور"
                          dir="ltr"
                          error={regErrors.confirmPassword}
                          className="h-10 text-xs font-mono pl-8"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A] p-0.5 cursor-pointer"
                          tabIndex={-1}
                        >
                          {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Optional Backup Email */}
                  <div>
                    <label className="text-xs font-medium text-[#475569] block mb-1">
                      ایمیل پشتیبان (اختیاری - جهت بازیابی رمز عبور):
                    </label>
                    <Input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@example.com"
                      dir="ltr"
                      className="h-10 text-xs font-mono"
                    />
                  </div>

                  {/* Optional Bio */}
                  <div>
                    <label className="text-xs font-medium text-[#475569] block mb-1">
                      معرفی کوتاه یا انگیزه اهدا (اختیاری):
                    </label>
                    <Input
                      value={regBio}
                      onChange={(e) => setRegBio(e.target.value)}
                      placeholder="مثلاً: علاقه‌مند به بازیافت و اهدای کتاب و وسایل سالم"
                      className="h-10 text-xs"
                    />
                  </div>
                </div>

                  {/* Submit button */}
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={loading || isGoogleLoading}
                    startIcon={<UserPlus size={16} />}
                    className="w-full font-bold shadow-md shadow-[#2563EB]/20 cursor-pointer"
                  >
                    {loading ? 'در حال ثبت‌نام...' : 'تکمیل ثبت‌نام و عضویت در مالتو'}
                  </Button>

                  {/* Bottom Switcher to Login */}
                  <div className="text-center pt-2 border-t border-[#F1F5F9] text-xs text-[#64748B]">
                    <span>قبلاً در مالتو حساب داشته‌اید؟ </span>
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="text-[#2563EB] font-bold hover:underline cursor-pointer"
                    >
                      ورود به حساب
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ------------------------------------------------------------------ */}
            {/* VIEW 3: FORGOT PASSWORD FLOW */}
            {/* ------------------------------------------------------------------ */}
            {authMode === 'forgot-password' && (
              <div className="flex flex-col gap-3.5">
                {/* Back button to return to login */}
                <div className="flex items-center justify-between pb-1">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="flex items-center gap-1.5 text-xs text-[#2563EB] hover:underline font-semibold cursor-pointer"
                  >
                    <ArrowRight size={15} />
                    <span>بازگشت به صفحه ورود</span>
                  </button>
                </div>

                {/* Clear, honest system notice regarding SMS absence */}
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2 leading-relaxed">
                  <HelpCircle size={17} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>راهنمای بازیابی دسترسی:</strong> به دلیل عدم فعال‌سازی سامانه پیامکی در حال حاضر، کد بازیابی به صورت پیامک ارسال نمی‌شود. می‌توانید از روش‌های زیر برای ورود مجدد یا بازنشانی رمز استفاده فرمایید:
                  </div>
                </div>

                {/* Option 1: Send Password Reset via Email */}
                <form
                  onSubmit={handleForgotPasswordSubmit}
                  className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl flex flex-col gap-2.5"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                    <Mail size={16} className="text-[#2563EB]" />
                    <span>روش اول: ارسال پیوند بازنشانی رمز به ایمیل</span>
                  </div>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">
                    در صورتی که در هنگام ثبت‌نام، ایمیل پشتیبان وارد کرده‌اید یا ایمیل گوگل متصل دارید، آدرس ایمیل خود را وارد نمایید:
                  </p>

                  <div className="relative">
                    <Input
                      type="email"
                      value={resetEmail}
                      onChange={(e) => {
                        setResetEmail(e.target.value);
                        setResetError(null);
                        setResetSuccess(null);
                      }}
                      placeholder="example@gmail.com"
                      dir="ltr"
                      className="h-10 text-xs font-mono pl-9"
                    />
                    <Mail
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none"
                    />
                  </div>

                  {resetError && (
                    <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-1.5">
                      <AlertCircle size={14} className="shrink-0 mt-0.5" />
                      <span>{resetError}</span>
                    </div>
                  )}

                  {resetSuccess && (
                    <div className="p-2.5 rounded-xl bg-green-50 border border-green-200 text-green-700 text-xs flex items-start gap-1.5">
                      <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                      <span>{resetSuccess}</span>
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={isSendingReset}
                    className="w-full mt-1 cursor-pointer"
                  >
                    {isSendingReset ? 'در حال ارسال پیوند...' : 'ارسال لینک تغییر رمز به ایمیل'}
                  </Button>
                </form>

                {/* Option 2: Support Contact */}
                <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-100 text-[11px] text-[#1E40AF] leading-relaxed">
                  <strong>نیاز به پشتیبانی اختصاصی دارید؟</strong> در صورت بروز هرگونه مشکل یا عدم دسترسی به حساب، با پشتیبانی جامعه مالتو از طریق ایمیل{' '}
                  <span className="font-mono font-bold" dir="ltr">
                    support@maalto.ir
                  </span>{' '}
                  در ارتباط باشید تا در اسرع وقت راهنمایی شوید.
                </div>
              </div>
            )}

            {/* Dismiss CTA to continue anonymous browsing freely */}
            <div className="pt-2 border-t border-[#F1F5F9] text-center">
              <button
                type="button"
                onClick={handleDismiss}
                className="text-xs text-[#64748B] hover:text-[#0F172A] font-medium underline underline-offset-4 cursor-pointer"
              >
                {dismissLabel}
              </button>
            </div>
          </div>
        )}
      </div>
  );
};

export const AuthModal: React.FC = () => {
  const { isAuthModalOpen, closeAuthModal, authPrompt } = useAuth();
  const [headerMode, setHeaderMode] = useState<'login' | 'register' | 'forgot-password'>('login');

  const promptConfig = authPrompt || {
    isOpen: false,
    title: 'حساب کاربری مالتو',
    description: 'پلتفرم ۱۰۰٪ رایگان اهدای کالا بدون قیمت و خرید/فروش',
    actionType: 'general',
  };

  return (
    <Modal
      isOpen={isAuthModalOpen}
      onClose={closeAuthModal}
      maxWidth="md"
      title={
        <div className="flex items-center gap-3 text-start">
          <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shadow-xs shrink-0">
            <HeartHandshake size={22} />
          </div>
          <div className="flex flex-col">
            <h2 className="text-base font-bold text-[#0F172A]">
              {headerMode === 'forgot-password'
                ? 'بازیابی رمز عبور'
                : headerMode === 'register'
                ? 'ثبت‌نام کاربر جدید در مالتو'
                : promptConfig.title || 'ورود به حساب کاربری مالتو'}
            </h2>
            <p className="text-[11px] text-[#64748B]">
              {headerMode === 'forgot-password'
                ? 'راهنمای دسترسی به حساب کاربری'
                : headerMode === 'register'
                ? 'اهدای رایگان و بدون قیمت برای هم‌محله‌ای‌ها'
                : promptConfig.description || 'شبکه اهدای ۱۰۰٪ رایگان کالا بین همسایگان'}
            </p>
          </div>
        </div>
      }
    >
      <AuthPanelContent onModeChange={setHeaderMode} />
    </Modal>
  );
};
