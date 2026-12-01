import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ArrowRight,
  Gift,
  Compass,
  HeartHandshake,
} from 'lucide-react';
import { AuthPanelContent } from './AuthModal.tsx';
import { registerAndroidBackHandler } from '../lib/nativeAndroid.ts';
import givingIllustration from '../assets/images/onboarding_giving_1795428853917.jpg';
import discoveringIllustration from '../assets/images/onboarding_discovering_1795428853179.jpg';
import communityIllustration from '../assets/images/onboarding_community_1795428854954.jpg';

export interface AndroidOnboardingProps {
  onComplete: () => void;
}

interface OnboardingSlide {
  id: 'giving' | 'discovering' | 'community';
  stepLabel: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  FallbackIcon: React.FC<{ size?: number; className?: string }>;
  accentBg: string;
}

const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    id: 'giving',
    stepLabel: '۰۱ · بخشش آسان',
    title: 'آنچه بلااستفاده است، هدیه بدهید',
    description:
      'وسایل سالمی که دیگر به آن نیاز ندارید را در چند لحظه ثبت کنید تا رایگان به دست نیازمند واقعی برسد.',
    image: givingIllustration,
    imageAlt: 'بسته‌بندی و اهدای رایگان کتاب و وسایل سالم در مالتو',
    FallbackIcon: Gift,
    accentBg: 'from-[#EFF6FF] to-[#DBEAFE]',
  },
  {
    id: 'discovering',
    stepLabel: '۰۲ · کشف در محله',
    title: 'کالاهای رایگان اطراف را پیدا کنید',
    description:
      'هدایای ثبت‌شده در محله خودتان را بر اساس دسته‌بندی ببینید و بدون هیچ قیمت و معامله‌ای درخواست بدهید.',
    image: discoveringIllustration,
    imageAlt: 'جستجو و کشف کالاهای رایگان در محله با اپلیکیشن مالتو',
    FallbackIcon: Compass,
    accentBg: 'from-[#F0F9FF] to-[#E0F2FE]',
  },
  {
    id: 'community',
    stepLabel: '۰۳ · دیوار مهربانی',
    title: 'همدلی و اعتماد میان همسایگان',
    description:
      'در شبکه‌ای امن و محله‌محور با همسایه‌های خود هماهنگ شوید و فرهنگ بخشش بدون چشم‌داشت را زنده کنید.',
    image: communityIllustration,
    imageAlt: 'همسایگان در حال اهدای کالا در دیوار مهربانی محله',
    FallbackIcon: HeartHandshake,
    accentBg: 'from-[#EFF6FF] to-[#E2E8F0]',
  },
];

export const AndroidOnboarding: React.FC<AndroidOnboardingProps> = ({ onComplete }) => {
  // Steps 0, 1, 2 = feature slides; Step 3 = existing Login / Sign-Up screen
  const [step, setStep] = useState<number>(0);
  const [direction, setDirection] = useState<number>(1);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [authHeaderMode, setAuthHeaderMode] = useState<'login' | 'register' | 'forgot-password'>('login');
  const stepRef = useRef(step);
  stepRef.current = step;

  useEffect(() => {
    return registerAndroidBackHandler(() => {
      if (stepRef.current > 0) {
        setDirection(-1);
        setStep((prev) => Math.max(0, prev - 1));
        return true;
      }
      return false;
    });
  }, []);

  const isAuthStep = step === ONBOARDING_SLIDES.length;
  const currentSlide = ONBOARDING_SLIDES[Math.min(step, ONBOARDING_SLIDES.length - 1)];

  const goToStep = (nextStep: number) => {
    const clamped = Math.max(0, Math.min(ONBOARDING_SLIDES.length, nextStep));
    setDirection(clamped >= step ? 1 : -1);
    setStep(clamped);
  };

  const handleNext = () => {
    if (step < ONBOARDING_SLIDES.length) {
      goToStep(step + 1);
    }
  };

  const handleSkipToAuth = () => {
    goToStep(ONBOARDING_SLIDES.length);
  };

  const handleDragEnd = (_: unknown, info: { offset: { x: number }; velocity: { x: number } }) => {
    // RTL swipe convention: dragging left-to-right (positive X) advances to next slide
    const swipeThreshold = 45;
    if (info.offset.x > swipeThreshold || info.velocity.x > 300) {
      if (step < ONBOARDING_SLIDES.length - 1) {
        goToStep(step + 1);
      } else if (step === ONBOARDING_SLIDES.length - 1) {
        goToStep(ONBOARDING_SLIDES.length);
      }
    } else if (info.offset.x < -swipeThreshold || info.velocity.x < -300) {
      if (step > 0) {
        goToStep(step - 1);
      }
    }
  };

  // Final Screen: Existing Maltoo Login / Sign-Up Experience
  if (isAuthStep) {
    return (
      <div
        dir="rtl"
        className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col font-persian"
      >
        {/* Top App Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] pt-safe">
          <div className="max-w-md mx-auto w-full px-4 h-14 flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToStep(ONBOARDING_SLIDES.length - 1)}
              className="min-h-[44px] min-w-[44px] -mr-2 px-2 flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F172A] active:scale-[0.98] transition-transform cursor-pointer"
              aria-label="بازگشت به معرفی"
            >
              <ArrowRight size={18} />
              <span>بازگشت</span>
            </button>

            <div className="flex items-center gap-2">
              <img
                src="/logo.png"
                alt="مالتو"
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-lg object-contain bg-[#0E3058]"
              />
              <span className="text-sm font-black text-[#0E3058]">مالتو</span>
            </div>

            <button
              type="button"
              onClick={onComplete}
              className="min-h-[44px] px-2 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap"
            >
              ورود مهمان
            </button>
          </div>
        </header>

        {/* Main Existing Auth Form Container */}
        <main className="flex-1 overflow-y-auto px-4 py-5 pb-safe">
          <div className="max-w-md mx-auto w-full">
            <div className="mb-4 text-start">
              <h1 className="text-xl font-black text-[#0F172A] tracking-tight">
                {authHeaderMode === 'forgot-password'
                  ? 'بازیابی رمز عبور'
                  : authHeaderMode === 'register'
                  ? 'عضویت در خانواده مالتو'
                  : 'خوش آمدید؛ وارد حساب شوید'}
              </h1>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                {authHeaderMode === 'forgot-password'
                  ? 'برای بازیابی دسترسی به حساب کاربری مراحل زیر را دنبال کنید.'
                  : authHeaderMode === 'register'
                  ? 'حساب رایگان بسازید تا کالا اهدا کنید یا از همسایگان دریافت نمایید.'
                  : 'با گوگل یا شماره موبایل خود وارد شوید یا به عنوان مهمان به برنامه بروید.'}
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E2E8F0] p-4 shadow-xs">
              <AuthPanelContent
                onDismiss={onComplete}
                onAuthenticated={onComplete}
                dismissLabel="ادامه بدون ورود و مشاهده هدایا (کاربر مهمان)"
                showProtectedPrompt={false}
                onModeChange={setAuthHeaderMode}
              />
            </div>
          </div>
        </main>
      </div>
    );
  }

  const SlideIcon = currentSlide.FallbackIcon;
  const isImageBroken = Boolean(failedImages[currentSlide.id]);

  return (
    <div
      dir="rtl"
      className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between overflow-hidden select-none font-persian"
    >
      {/* Top Bar: Brand + Skip */}
      <header className="w-full max-w-md mx-auto px-5 pt-safe">
        <div className="h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0E3058] overflow-hidden flex items-center justify-center shadow-xs">
              <img
                src="/logo.png"
                alt="مالتو"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-base font-black text-[#0E3058] tracking-tight whitespace-nowrap">
              مالتو
            </span>
          </div>

          <button
            type="button"
            onClick={handleSkipToAuth}
            className="min-h-[44px] min-w-[44px] px-3 flex items-center justify-center text-sm font-semibold text-[#64748B] hover:text-[#0F172A] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            رد شدن
          </button>
        </div>
      </header>

      {/* Center Swipeable Slide Area */}
      <main className="flex-1 w-full max-w-md mx-auto px-5 flex flex-col justify-center py-2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0, x: direction > 0 ? -28 : 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction > 0 ? 28 : -28 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragEnd={handleDragEnd}
            className="flex flex-col items-center text-center touch-pan-y cursor-grab active:cursor-grabbing"
          >
            {/* Visual Container */}
            <div className="w-full aspect-[4/3] rounded-3xl overflow-hidden bg-white border border-[#E2E8F0] shadow-xs mb-7 relative">
              {!isImageBroken ? (
                <img
                  src={currentSlide.image}
                  alt={currentSlide.imageAlt}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [currentSlide.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className={`w-full h-full bg-gradient-to-br ${currentSlide.accentBg} flex flex-col items-center justify-center gap-3 p-6`}
                >
                  <div className="w-16 h-16 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shadow-md">
                    <SlideIcon size={32} />
                  </div>
                  <span className="text-sm font-bold text-[#0E3058]">
                    {currentSlide.title}
                  </span>
                </div>
              )}
            </div>

            {/* Quiet Unboxed Editorial Metadata */}
            <p className="text-xs font-semibold text-[#2563EB] tracking-normal mb-2 font-num">
              {currentSlide.stepLabel}
            </p>

            {/* Headline */}
            <h1 className="text-2xl font-black text-[#0F172A] leading-snug tracking-tight mb-3 text-balance px-2">
              {currentSlide.title}
            </h1>

            {/* Concise Persian Subtitle */}
            <p className="text-sm text-[#475569] leading-relaxed max-w-xs mx-auto">
              {currentSlide.description}
            </p>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Thumb-Zone Navigation */}
      <footer className="w-full max-w-md mx-auto px-5 pb-6 pb-safe">
        <div className="flex flex-col gap-5 pt-2">
          {/* Slide Progress Indicators */}
          <div
            className="flex items-center justify-center gap-2"
            role="tablist"
            aria-label="مراحل آشنایی با مالتو"
          >
            {ONBOARDING_SLIDES.map((slide, idx) => {
              const isActive = idx === step;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`اسلاید ${idx + 1}: ${slide.title}`}
                  onClick={() => goToStep(idx)}
                  className="min-h-[32px] px-1 flex items-center justify-center cursor-pointer"
                >
                  <span
                    className={`h-2 rounded-full transition-all duration-200 ${
                      isActive ? 'w-7 bg-[#2563EB]' : 'w-2 bg-[#CBD5E1]'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Primary Thumb CTA */}
          <button
            type="button"
            onClick={handleNext}
            className="w-full h-12 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#2563EB]/20 active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>{step === ONBOARDING_SLIDES.length - 1 ? 'ورود یا ثبت‌نام' : 'بعدی'}</span>
            <ChevronLeft size={18} />
          </button>
        </div>
      </footer>
    </div>
  );
};
