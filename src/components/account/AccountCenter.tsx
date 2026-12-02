import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Lock,
  UserCheck,
  ShieldCheck,
  Leaf,
  HeartHandshake,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  EnvironmentalLogDoc,
  GiveawayItemDoc,
  ImpactConfigDoc,
  ItemRequestDoc,
  RecentlyViewedDoc,
  SavedItemDoc,
  SupportTicketDoc,
  UserReportDoc,
} from '../../types/backend.ts';
import { ExploreItem } from '../../data/exploreData.ts';
import {
  subscribeImpactConfig,
  subscribeRecentlyViewed,
  subscribeSavedItems,
  subscribeUserEnvironmentalLogs,
  subscribeUserReports,
  subscribeUserTickets,
} from '../../lib/firestoreService.ts';
import {
  DEFAULT_IMPACT_CONFIG,
  DEFAULT_IMPACT_GOALS,
  calculateProfileCompletion,
  calculateUserImpact,
} from '../../lib/impactCalculator.ts';
import { Button } from '../../design-system/components/Button.tsx';
import { AccountOverview } from './AccountOverview.tsx';
import { PersonalInfoPage } from './PersonalInfoPage.tsx';
import { MyListingsPage } from './MyListingsPage.tsx';
import { SavedItemsPage } from './SavedItemsPage.tsx';
import { RecentlyViewedPage } from './RecentlyViewedPage.tsx';
import { MyRequestsPage } from './MyRequestsPage.tsx';
import { MyReportsPage } from './MyReportsPage.tsx';
import { SupportCenterPage } from './SupportCenterPage.tsx';
import { ImpactAndGoalsPage } from './ImpactAndGoalsPage.tsx';
import { AccountSettingsPage } from './AccountSettingsPage.tsx';
import { ACCOUNT_SUBPAGE_TITLES, AccountSubpage } from './types.ts';

interface AccountCenterProps {
  subpage: AccountSubpage;
  onSubpageChange: (subpage: AccountSubpage) => void;
  allItems: ExploreItem[];
  myItems: ExploreItem[];
  outgoingRequests: ItemRequestDoc[];
  onOpenItem: (item: ExploreItem) => void;
  onOpenItemById: (itemId: string) => void;
  onEditItem: (item: GiveawayItemDoc) => void;
  onAddNewItem: () => void;
  onExplore: () => void;
  onToast: (msg: string) => void;
  onItemMutated?: (itemId: string, updates: Partial<ExploreItem> | 'deleted') => void;
}

export const AccountCenter: React.FC<AccountCenterProps> = ({
  subpage,
  onSubpageChange,
  allItems,
  myItems,
  outgoingRequests,
  onOpenItem,
  onOpenItemById,
  onEditItem,
  onAddNewItem,
  onExplore,
  onToast,
  onItemMutated,
}) => {
  const { currentUser, userProfile, userPrivate, isAuthenticated, setIsAuthModalOpen } = useAuth();

  const activeUserId = userProfile?.uid || currentUser?.uid || '';

  const [savedItems, setSavedItems] = useState<SavedItemDoc[]>([]);
  const [historyItems, setHistoryItems] = useState<RecentlyViewedDoc[]>([]);
  const [reports, setReports] = useState<UserReportDoc[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [envLogs, setEnvLogs] = useState<EnvironmentalLogDoc[]>([]);
  const [impactConfig, setImpactConfig] = useState<ImpactConfigDoc>(DEFAULT_IMPACT_CONFIG);

  useEffect(() => {
    const unsubConfig = subscribeImpactConfig(setImpactConfig);
    if (!activeUserId) {
      setSavedItems([]);
      setHistoryItems([]);
      setReports([]);
      setTickets([]);
      setEnvLogs([]);
      return () => unsubConfig();
    }

    const unsubSaved = subscribeSavedItems(activeUserId, setSavedItems);
    const unsubHistory = subscribeRecentlyViewed(activeUserId, setHistoryItems);
    const unsubReports = subscribeUserReports(activeUserId, setReports);
    const unsubTickets = subscribeUserTickets(activeUserId, setTickets);
    const unsubEnv = subscribeUserEnvironmentalLogs(activeUserId, setEnvLogs);

    return () => {
      unsubConfig();
      unsubSaved();
      unsubHistory();
      unsubReports();
      unsubTickets();
      unsubEnv();
    };
  }, [activeUserId]);

  const allItemsMap = useMemo(() => {
    const m = new Map<string, ExploreItem>();
    allItems.forEach((it) => m.set(it.id, it));
    return m;
  }, [allItems]);

  const userItemsAsGiveawayDocs: GiveawayItemDoc[] = useMemo(
    () =>
      myItems.map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        category: item.category,
        categoryLabel: item.categoryLabel,
        condition: item.condition,
        city: item.city,
        district: item.district,
        location: item.location,
        deliveryMethod: item.deliveryMethod,
        deliveryLabel: item.deliveryLabel,
        imageUrl: item.imageUrl,
        donorId: item.donorId || activeUserId,
        donorName: item.donorName,
        viewsCount: item.viewsCount,
        requestsCount: item.requestsCount,
        status: item.status || 'available',
        bookCount: item.bookCount,
        estimatedWeightKg: item.estimatedWeightKg,
        isPaperRecycling: item.isPaperRecycling,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
    [myItems, activeUserId]
  );

  const allItemsGiveawayMap = useMemo(() => {
    const map = new Map<string, GiveawayItemDoc>();
    allItems.forEach((item) => {
      map.set(item.id, {
        id: item.id,
        title: item.title,
        description: item.description,
        category: item.category,
        categoryLabel: item.categoryLabel,
        condition: item.condition,
        city: item.city,
        district: item.district,
        location: item.location,
        deliveryMethod: item.deliveryMethod,
        deliveryLabel: item.deliveryLabel,
        imageUrl: item.imageUrl,
        donorId: item.donorId || '',
        donorName: item.donorName,
        viewsCount: item.viewsCount,
        requestsCount: item.requestsCount,
        status: item.status || 'available',
        bookCount: item.bookCount,
        estimatedWeightKg: item.estimatedWeightKg,
        isPaperRecycling: item.isPaperRecycling,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      });
    });
    return map;
  }, [allItems]);

  const goals = userPrivate?.impactGoals || userProfile?.impactGoals || DEFAULT_IMPACT_GOALS;
  const completion = useMemo(
    () => calculateProfileCompletion(userProfile, userPrivate),
    [userProfile, userPrivate]
  );
  const impact = useMemo(
    () =>
      calculateUserImpact({
        userId: activeUserId,
        userItems: userItemsAsGiveawayDocs,
        outgoingRequests,
        allItemsMap: allItemsGiveawayMap,
        environmentalLogs: envLogs,
        config: impactConfig,
      }),
    [activeUserId, userItemsAsGiveawayDocs, outgoingRequests, allItemsGiveawayMap, envLogs, impactConfig]
  );

  const userRelatedItems = useMemo(() => {
    const map = new Map<string, ExploreItem>();
    myItems.forEach((it) => map.set(it.id, it));
    outgoingRequests.forEach((r) => {
      const found = allItemsMap.get(r.itemId);
      if (found) map.set(found.id, found);
    });
    return Array.from(map.values());
  }, [myItems, outgoingRequests, allItemsMap]);

  if (!isAuthenticated || !userProfile) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-[#E2E8F0] shadow-xs text-center flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
          <UserCheck size={30} />
        </div>
        <div className="space-y-1.5 max-w-sm">
          <h2 className="text-base font-black text-[#0F172A]">حساب کاربری مالتو</h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            برای مدیریت آگهی‌ها، پیگیری درخواست‌ها و پیام‌های پشتیبانی وارد حساب خود شوید.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
          <Lock size={13} />
          <span>شماره موبایل شما همیشه مخفی می‌ماند</span>
        </div>
        <Button variant="primary" size="md" onClick={() => setIsAuthModalOpen(true)}>
          ورود یا ثبت‌نام
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 text-start">
      {/* Subpage Sticky Navigation Bar */}
      {subpage !== 'overview' && (
        <div className="sticky top-2 z-20 bg-white/95 backdrop-blur-md rounded-2xl px-4 py-3 border border-[#E2E8F0] shadow-xs flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSubpageChange(subpage === 'terms' || subpage === 'about' ? 'settings' : 'overview')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
          >
            <ArrowRight size={15} />
            <span>{subpage === 'terms' || subpage === 'about' ? 'تنظیمات' : 'پروفایل'}</span>
          </button>
          <span className="text-xs font-bold text-[#0F172A] truncate">
            {ACCOUNT_SUBPAGE_TITLES[subpage]}
          </span>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={subpage}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16 }}
        >
          {subpage === 'overview' && (
            <AccountOverview
              userProfile={userProfile}
              userPrivate={userPrivate}
              completion={completion}
              impact={impact}
              goals={goals}
              counts={{
                myListings: myItems.length,
                savedItems: savedItems.length,
                recentlyViewed: historyItems.length,
                myRequests: outgoingRequests.length,
                myReports: reports.length,
                openTickets: tickets.filter((t) => t.status !== 'closed' && t.status !== 'resolved').length,
              }}
              onNavigate={onSubpageChange}
            />
          )}

          {subpage === 'personal-info' && (
            <PersonalInfoPage
              userProfile={userProfile}
              userPrivate={userPrivate}
              onToast={onToast}
            />
          )}

          {subpage === 'listings' && (
            <MyListingsPage
              items={myItems}
              onOpenItem={onOpenItem}
              onEditItem={onEditItem}
              onAddNewItem={onAddNewItem}
              onToast={onToast}
              onItemMutated={onItemMutated}
            />
          )}

          {subpage === 'saved' && (
            <SavedItemsPage
              userId={activeUserId}
              savedItems={savedItems}
              allItemsMap={allItemsMap}
              onOpenItemById={onOpenItemById}
              onExplore={onExplore}
              onToast={onToast}
            />
          )}

          {subpage === 'history' && (
            <RecentlyViewedPage
              userId={activeUserId}
              historyItems={historyItems}
              allItemsMap={allItemsMap}
              onOpenItemById={onOpenItemById}
              onExplore={onExplore}
              onToast={onToast}
            />
          )}

          {subpage === 'requests' && (
            <MyRequestsPage
              requests={outgoingRequests}
              allItemsMap={allItemsMap}
              onOpenItemById={onOpenItemById}
              onExplore={onExplore}
              onToast={onToast}
            />
          )}

          {subpage === 'reports' && (
            <MyReportsPage reports={reports} onOpenItemById={onOpenItemById} />
          )}

          {subpage === 'support' && (
            <SupportCenterPage
              userId={activeUserId}
              userName={userProfile.displayName || 'کاربر مالتو'}
              tickets={tickets}
              userRelatedItems={userRelatedItems}
              onToast={onToast}
            />
          )}

          {subpage === 'impact' && (
            <ImpactAndGoalsPage
              userId={activeUserId}
              userName={userProfile.displayName || 'کاربر مالتو'}
              impact={impact}
              goals={goals}
              config={impactConfig}
              envLogs={envLogs}
              onToast={onToast}
            />
          )}

          {subpage === 'settings' && (
            <AccountSettingsPage onNavigate={onSubpageChange} onToast={onToast} />
          )}

          {subpage === 'terms' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E2E8F0] shadow-xs space-y-4 text-xs leading-relaxed text-[#334155]">
              <div className="flex items-center gap-2 text-[#0F172A]">
                <ShieldCheck size={18} className="text-[#2563EB]" />
                <h2 className="text-sm font-bold">قوانین مالتو</h2>
              </div>
              <p>
                ۱. مالتو برای اهدای رایگان وسایل است. دریافت یا پیشنهاد پول، بیعانه یا معاوضه مالی مجاز نیست.
              </p>
              <p>
                ۲. شماره موبایل، ایمیل و آدرس خصوصی شما محفوظ می‌ماند و در آگهی‌ها نمایش داده نمی‌شود.
              </p>
              <p>
                ۳. آمارهای اقتصادی فقط برآورد کلی برای نمایش صرفه‌جویی هستند و قیمت‌گذاری کالا نیستند.
              </p>
              <p>
                ۴. لطفاً وضعیت وسایل را درست بنویسید و در هماهنگی تحویل با احترام رفتار کنید.
              </p>
            </div>
          )}

          {subpage === 'about' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E2E8F0] shadow-xs space-y-4 text-xs leading-relaxed text-[#334155]">
              <div className="flex items-center gap-2 text-[#0F172A]">
                <HeartHandshake size={18} className="text-emerald-600" />
                <h2 className="text-sm font-bold">درباره مالتو</h2>
              </div>
              <p>
                مالتو کمک می‌کند وسایل سالمی که دیگر استفاده نمی‌کنید، رایگان به دست کسی برسد که به آن‌ها نیاز دارد.
              </p>
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-2">
                <Leaf size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  هر کتابی که دوباره خوانده شود و هر کیلو کاغذی که بازیافت شود، هم به محیط‌زیست کمک می‌کند و هم هزینه‌های زندگی را کمتر می‌کند.
                </span>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
