/**
 * Maalto Design System & Free-Donation Platform
 * 
 * Redesigned based on the Figma specification:
 * - 100% Free Donation Model (NO pricing, NO buying/selling, NO commercial checkout)
 * - Signature Electric Cobalt Blue (#2563EB) & Slate palette
 * - RTL-first layout with Persian typography (Vazirmatn) and logical properties
 * - Direct implementation of Figma components:
 *     - Feed Header with warm Persian greeting, location pin & search
 *     - Active & Inactive category pills (همه, کتاب, مبلمان, سرگرمی, پوشیدنی, ابزار, کودک)
 *     - Featured Hero Card ("دوچرخه در حد" with "سالم" condition badge)
 *     - Donation Feed Card ("لباس و سرهمی نوزادی" with text info & thumbnail)
 *     - Bottom Navigation with center "اهدا کردن" action
 *     - Donation detail and donation submission workflows
 */

import React, { useState } from 'react';
import {
  Button,
  Input,
  Textarea,
  Badge,
  ConditionBadge,
  CategoryPill,
  TagChip,
  Card,
  HeroCard,
  HeroCardData,
  HeroCardStack,
  HeroCardStackItem,
  DonationFeedCard,
  DonationFeedItem,
  FeedHeader,
  Header,
  BottomNavigation,
  BottomNavTab,
  Alert,
  EmptyState,
  ErrorState,
  DonationFeedCardSkeleton,
  Tabs,
  toPersianDigits,
  formatPersianTimeAgo,
  DonationDetailModal,
  DonateModal,
} from './design-system/index.ts';
import { APP_CONFIG, CATEGORIES_CONFIG } from './design-system/config/navigation.ts';
import { ExplorePage } from './components/ExplorePage.tsx';
import { ItemDetailPage } from './components/ItemDetailPage.tsx';
import { AddItemFlow } from './components/AddItemFlow.tsx';
import { DonationSuccessPage } from './components/DonationSuccessPage.tsx';
import { SplashScreen } from './components/SplashScreen.tsx';
import { AndroidOnboarding } from './components/AndroidOnboarding.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { EXPLORE_ITEMS, ExploreItem } from './data/exploreData.ts';
import { AuthProvider, useAuth, isDistrictMissing } from './context/AuthContext.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { RequestsManager } from './components/RequestsManager.tsx';
import { AdminPanel } from './components/admin/AdminPanel.tsx';
import { AccountCenter } from './components/account/AccountCenter.tsx';
import { AccountSubpage } from './components/account/types.ts';
import {
  isNativeAndroid,
  hasCompletedAndroidOnboardingSync,
  verifyAndroidOnboardingCompleted,
  markAndroidOnboardingCompleted,
  initAndroidNativeShell,
  registerAndroidBackHandler,
} from './lib/nativeAndroid.ts';
import { getApiUrl } from './lib/api.ts';
import {
  subscribeItems,
  subscribeNotifications,
  subscribeDonorRequests,
  subscribeUserRequests,
  incrementItemViews,
  seedInitialDataIfEmpty,
} from './lib/firestoreService.ts';
import { NotificationDoc, ItemRequestDoc, GiveawayItemDoc } from './types/backend.ts';
import {
  Gift,
  Heart,
  Sparkles,
  Layers,
  Smartphone,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Plus,
  PlusCircle,
  Compass,
  MessageSquare,
  User,
  SlidersHorizontal,
  Eye,
  LogOut,
  Trash2,
} from 'lucide-react';

function MaaltoApp({
  onNavigateToAdmin,
  onNavigateToLanding,
  initialTab = 'home',
  initialSection = 'overview',
  initialAction,
  initialItemId,
}: {
  onNavigateToAdmin?: () => void;
  onNavigateToLanding?: () => void;
  initialTab?: BottomNavTab;
  initialSection?: AccountSubpage;
  initialAction?: 'donate' | null;
  initialItemId?: string | null;
}) {
  const { currentUser, userProfile, isAuthenticated, isAuthModalOpen, setIsAuthModalOpen, signOut, updateUserProfileData } = useAuth();
  // Application & Studio State
  const [viewMode, setViewMode] = useState<'app' | 'tokens'>('app');
  const [dir, setDir] = useState<'rtl' | 'ltr'>('rtl');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mobileTab, setMobileTab] = useState<BottomNavTab>(initialTab || 'home');
  const [profileSubpage, setProfileSubpage] = useState<AccountSubpage>(initialSection || 'overview');
  const [selectedItem, setSelectedItem] = useState<DonationFeedItem | null>(null);
  const [selectedDetailItem, setSelectedDetailItem] = useState<ExploreItem | null>(null);
  const [isAddItemOpen, setIsAddItemOpen] = useState(initialAction === 'donate');
  const [editingItem, setEditingItem] = useState<GiveawayItemDoc | null>(null);
  const [submittedSuccessItem, setSubmittedSuccessItem] = useState<ExploreItem | null>(null);
  const [isDonateModalOpen, setIsDonateModalOpen] = useState(false);
  const [requestToast, setRequestToast] = useState<string | null>(null);
  const [activeTokensTab, setActiveTokensTab] = useState('colors');
  const [isPopularStackDismissed, setIsPopularStackDismissed] = useState<boolean>(false);

  // Real-time Firestore items synced with backend
  const [firestoreItems, setFirestoreItems] = useState<ExploreItem[]>(EXPLORE_ITEMS);
  const [isLoadingItems, setIsLoadingItems] = useState<boolean>(true);
  const [itemsError, setItemsError] = useState<string | null>(null);

  // Sync initial tab, profile section, or action if changed
  React.useEffect(() => {
    if (initialTab) {
      setMobileTab(initialTab);
    }
    if (initialSection) {
      setProfileSubpage(initialSection);
    }
    if (initialAction === 'donate') {
      setIsAddItemOpen(true);
    }
  }, [initialTab, initialSection, initialAction]);

  // Sync URL query params for Profile subpages cleanly on web without breaking native Capacitor shell
  React.useEffect(() => {
    if (typeof window === 'undefined' || isNativeAndroid()) return;
    try {
      const url = new URL(window.location.href);
      if (mobileTab === 'profile') {
        url.searchParams.set('tab', 'profile');
        if (profileSubpage && profileSubpage !== 'overview') {
          url.searchParams.set('section', profileSubpage);
        } else {
          url.searchParams.delete('section');
        }
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      } else if (url.searchParams.get('tab') === 'profile') {
        url.searchParams.delete('section');
        url.searchParams.set('tab', mobileTab);
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {}
  }, [mobileTab, profileSubpage]);

  // Open initial item if requested
  React.useEffect(() => {
    if (initialItemId && firestoreItems.length > 0) {
      const found = firestoreItems.find((it) => it.id === initialItemId);
      if (found) {
        setSelectedDetailItem(found);
      }
    }
  }, [initialItemId, firestoreItems]);

  // Real-time backend notifications and incoming requests
  const [realNotifications, setRealNotifications] = useState<NotificationDoc[]>([]);
  const [realIncomingRequests, setRealIncomingRequests] = useState<ItemRequestDoc[]>([]);
  const [realOutgoingRequests, setRealOutgoingRequests] = useState<ItemRequestDoc[]>([]);
  const [backendHealth, setBackendHealth] = useState<{
    status: string;
    services?: Record<string, string>;
  } | null>(null);

  // Android-only offline connection notice (no effect on Web)
  const [isAndroidOffline, setIsAndroidOffline] = useState<boolean>(() => {
    return isNativeAndroid() && typeof navigator !== 'undefined' && navigator.onLine === false;
  });

  React.useEffect(() => {
    if (!isNativeAndroid()) return;
    const handleOnline = () => setIsAndroidOffline(false);
    const handleOffline = () => setIsAndroidOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Android hardware/gesture back button navigation stack inside MaaltoApp
  const maaltoBackStateRef = React.useRef({
    isAuthModalOpen: false,
    selectedItem: null as DonationFeedItem | null,
    isDonateModalOpen: false,
    submittedSuccessItem: null as ExploreItem | null,
    isAddItemOpen: false,
    selectedDetailItem: null as ExploreItem | null,
    mobileTab: 'home' as BottomNavTab,
    profileSubpage: 'overview' as AccountSubpage,
  });
  maaltoBackStateRef.current = {
    isAuthModalOpen,
    selectedItem,
    isDonateModalOpen,
    submittedSuccessItem,
    isAddItemOpen,
    selectedDetailItem,
    mobileTab,
    profileSubpage,
  };

  React.useEffect(() => {
    return registerAndroidBackHandler(() => {
      const s = maaltoBackStateRef.current;
      if (s.isAuthModalOpen) {
        setIsAuthModalOpen(false);
        return true;
      }
      if (s.selectedItem) {
        setSelectedItem(null);
        return true;
      }
      if (s.isDonateModalOpen) {
        setIsDonateModalOpen(false);
        return true;
      }
      if (s.submittedSuccessItem) {
        setSubmittedSuccessItem(null);
        return true;
      }
      if (s.isAddItemOpen) {
        setIsAddItemOpen(false);
        setEditingItem(null);
        return true;
      }
      if (s.selectedDetailItem) {
        setSelectedDetailItem(null);
        return true;
      }
      if (s.mobileTab === 'profile' && s.profileSubpage !== 'overview') {
        setProfileSubpage(
          s.profileSubpage === 'terms' || s.profileSubpage === 'about' ? 'settings' : 'overview'
        );
        return true;
      }
      if (s.mobileTab !== 'home') {
        setMobileTab('home');
        return true;
      }
      return false;
    });
  }, [setIsAuthModalOpen]);

  // Frontend -> Backend communication check
  React.useEffect(() => {
    fetch(getApiUrl('/api/health'))
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setBackendHealth(data);
        }
      })
      .catch((err) => {
        console.warn('Backend /api/health check:', err);
      });
  }, []);

  React.useEffect(() => {
    setIsLoadingItems(true);
    // Seed initial dataset if database is empty on first boot
    seedInitialDataIfEmpty(currentUser?.uid);

    const unsubscribe = subscribeItems(
      (items) => {
        setIsLoadingItems(false);
        setItemsError(null);
        if (items && items.length > 0) {
          const nowMs = Date.now();
          const mapped: ExploreItem[] = items.map((doc) => {
            const isAutoExpired =
              doc.status === 'available' &&
              Boolean(doc.expiresAt) &&
              new Date(doc.expiresAt as string).getTime() < nowMs;
            return {
              id: doc.id,
              title: doc.title,
              description: doc.description,
              category: doc.category,
              categoryLabel: doc.categoryLabel,
              condition: doc.condition,
              location: doc.location || `${doc.city} / ${doc.district}`,
              city: doc.city,
              district: doc.district,
              timeAgo: formatPersianTimeAgo(doc.createdAt || (doc as any).timeAgo),
              createdAt: doc.createdAt || new Date().toISOString(),
              imageUrl: doc.imageUrl,
              images: doc.images || [doc.imageUrl],
              donorId: doc.donorId,
              donorName: doc.donorName,
              donorBadge: doc.donorBadge || 'اهداکننده تاییدشده',
              donorJoined: doc.donorJoined || '۱۴۰۳',
              donorDonatedCount: doc.donorDonatedCount || 3,
              donorResponseTime: doc.donorResponseTime || 'زیر ۳۰ دقیقه',
              donorRating: doc.donorRating || '۵.۰',
              pickupAddress: doc.pickupAddress,
              deliveryMethod: doc.deliveryMethod,
              deliveryLabel: doc.deliveryLabel,
              urgentPickup: doc.urgentPickup,
              viewsCount: doc.viewsCount || 1,
              requestsCount: doc.requestsCount || 0,
              specs: doc.specs,
              status: isAutoExpired ? 'expired' : doc.status,
              bookCount: doc.bookCount,
              estimatedWeightKg: doc.estimatedWeightKg,
              isPaperRecycling: doc.isPaperRecycling,
              rejectionReason: doc.rejectionReason,
              expiresAt: doc.expiresAt,
              deactivatedAt: doc.deactivatedAt,
              updatedAt: doc.updatedAt,
            };
          });
          setFirestoreItems(mapped);

          // Also sync to donationItems
          const feedMapped: DonationFeedItem[] = mapped.map((i) => ({
            id: i.id,
            title: i.title,
            description: i.description,
            condition: i.condition,
            timeAgo: i.timeAgo,
            imageUrl: i.imageUrl,
            donorName: i.donorName,
            location: i.location,
          }));
          setDonationItems(feedMapped);
        } else {
          setFirestoreItems(EXPLORE_ITEMS);
        }
      },
      (error) => {
        console.warn('Realtime items subscription error, resiliently keeping seed items:', error);
        setIsLoadingItems(false);
        setFirestoreItems(EXPLORE_ITEMS);
      }
    );

    return () => unsubscribe();
  }, [currentUser?.uid]);

  // Realtime subscription to user's notifications and received requests (only when Firebase Auth is active)
  React.useEffect(() => {
    const firebaseUid = currentUser?.uid;
    if (!firebaseUid) {
      setRealNotifications([]);
      setRealIncomingRequests([]);
      setRealOutgoingRequests([]);
      return;
    }

    const unsubNotifs = subscribeNotifications(firebaseUid, (list) => {
      setRealNotifications(list);
    });

    const unsubReqs = subscribeDonorRequests(firebaseUid, (reqs) => {
      setRealIncomingRequests(reqs);
    });

    const unsubUserReqs = subscribeUserRequests(firebaseUid, (reqs) => {
      setRealOutgoingRequests(reqs);
    });

    return () => {
      unsubNotifs();
      unsubReqs();
      unsubUserReqs();
    };
  }, [currentUser?.uid]);

  const realUnreadNotifsCount = realNotifications.filter((n) => !n.read).length;
  const realPendingRequestsCount = realIncomingRequests.filter((r) => r.status === 'pending').length;
  const realTotalBadgeCount = realUnreadNotifsCount + realPendingRequestsCount;

  // Local storage cache of user-donated item IDs to guarantee instantaneous zero-latency sync
  const [localDonatedIds, setLocalDonatedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('maalto_my_donated_ids') || '[]');
    } catch {
      return [];
    }
  });

  const activeUserUids = [
    currentUser?.uid,
    userProfile?.uid,
  ].filter(Boolean) as string[];

  // User-owned items in the database (synced instantly across Firestore and local donor tracking)
  const myDonatedItems = firestoreItems.filter((item) => {
    if (localDonatedIds.includes(item.id)) return true;
    const itemDonorId = (item as any).donorId;
    if (!itemDonorId || activeUserUids.length === 0) return false;
    return activeUserUids.includes(itemDonorId);
  });

  // Real counts of donated items and received items (synced with actual database state)
  const realDonatedCount = !currentUser && !userProfile
    ? 0
    : Math.max(myDonatedItems.length, typeof userProfile?.donatedCount === 'number' ? userProfile.donatedCount : 0);

  const realReceivedCount = !currentUser && !userProfile
    ? 0
    : typeof userProfile?.receivedCount === 'number' && userProfile.receivedCount > 0
    ? userProfile.receivedCount
    : realOutgoingRequests.filter((r) => r.status === 'accepted' || r.status === 'completed').length;

  // Active user city location context (default Tehran or from user profile)
  const [activeCity, setActiveCity] = useState<string>(() => {
    try {
      return localStorage.getItem('maalto_user_city') || userProfile?.city || 'تهران';
    } catch {
      return userProfile?.city || 'تهران';
    }
  });

  React.useEffect(() => {
    if (userProfile?.city) {
      setActiveCity(userProfile.city);
      try {
        localStorage.setItem('maalto_user_city', userProfile.city);
      } catch {}
    }
  }, [userProfile?.city]);

  const userDistrict = !isDistrictMissing(userProfile?.district) ? userProfile!.district : 'همه محله‌ها';
  const userLocationLabel = `${activeCity} • ${userDistrict}`;

  // Publicly visible catalog items (excludes inactive, expired, rejected, pending)
  const publicCatalogItems = React.useMemo(() => {
    const hiddenStatuses = new Set(['inactive', 'expired', 'rejected', 'pending']);
    return firestoreItems.filter((item) => !hiddenStatuses.has(item.status || 'available'));
  }, [firestoreItems]);

  // Home Feed items: Prioritizes newest public items from the user's city
  const homeCityItems = React.useMemo(() => {
    const activeCityTrim = activeCity.trim();
    return publicCatalogItems
      .filter((item) => {
        const itemCity = (item.city || '').trim();
        const matchesCity =
          itemCity === activeCityTrim ||
          (item.location && item.location.includes(activeCityTrim)) ||
          (!itemCity && activeCityTrim === 'تهران');
        return matchesCity;
      })
      .sort((a, b) => {
        const timeA = new Date((a as any).createdAt || 0).getTime();
        const timeB = new Date((b as any).createdAt || 0).getTime();
        return timeB - timeA; // newest first
      });
  }, [publicCatalogItems, activeCity]);

  // Most-viewed items from ALL cities connected to the Explore feed (sorted dynamically by popularity/viewsCount)
  const mostViewedExploreItems: HeroCardStackItem[] = React.useMemo(() => {
    const activeItems = publicCatalogItems.filter((item) => item.status !== 'given');
    return [...activeItems]
      .sort((a, b) => {
        // Internal ranking signal based on views count (descending), requests count as tie-breaker
        const viewsDiff = (b.viewsCount || 0) - (a.viewsCount || 0);
        if (viewsDiff !== 0) return viewsDiff;
        return (b.requestsCount || 0) - (a.requestsCount || 0);
      })
      .slice(0, 10)
      .map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        condition: item.condition,
        timeAgo: item.timeAgo || 'امروز',
        imageUrl: item.imageUrl,
        city: item.city || item.location,
        location: item.location,
        district: item.district,
        viewsCount: item.viewsCount || 1,
        requestsCount: item.requestsCount || 0,
        donorName: item.donorName,
      }));
  }, [publicCatalogItems]);

  // Featured Item dynamically derived from the newest item in user's city
  const heroSourceItem = homeCityItems.length > 0 ? homeCityItems[0] : firestoreItems[0];
  const featuredItem: HeroCardData = heroSourceItem ? {
    id: heroSourceItem.id,
    title: heroSourceItem.title,
    description: heroSourceItem.description,
    condition: heroSourceItem.condition,
    timeAgo: heroSourceItem.timeAgo || 'امروز',
    imageUrl: heroSourceItem.imageUrl,
    donorName: heroSourceItem.donorName,
    city: heroSourceItem.location || `${heroSourceItem.city} / ${heroSourceItem.district}`,
  } : {
    id: 'hero-fallback',
    title: 'دوچرخه در حد نو سایز ۲۶',
    description: 'کاملاً سالم و کم‌کارکرد، اهدای رایگان به دانش‌آموز یا فرد علاقه‌مند به ورزش.',
    condition: 'سالم',
    timeAgo: 'امروز',
    imageUrl: '/images/items/hero-bike.jpg',
    donorName: 'محمدرضا کاظمی',
    city: `${activeCity} / مرکز شهر`,
  };

  // Donation Feed Items matching the Figma design & expanded free items
  const [donationItems, setDonationItems] = useState<DonationFeedItem[]>([
    {
      id: 'feed-baby-clothes',
      title: 'لباس و سرهمی نوزادی',
      description: 'چند دست سرهمی و پاپوش کاملاً نو و سالم، جنس نخ پنبه ضد حساسیت.',
      condition: 'سالم',
      timeAgo: 'دیروز',
      imageUrl: '/images/items/baby-clothes-app.jpg',
      donorName: 'سارا رادمهر',
      location: 'تهران / شهرک غرب',
    },
    {
      id: 'feed-desk',
      title: 'میز مطالعه و تحریر چوبی تاشو',
      description: 'میز کار چوبی سبک با پایه‌های فلزی مقاوم، مناسب اتاق خواب و مطالعه.',
      condition: 'در حد نو',
      timeAgo: 'امروز',
      imageUrl: '/images/items/study-table.jpg',
      donorName: 'امیرحسین پارسا',
      location: 'تهران / سعادت‌آباد',
    },
    {
      id: 'feed-books',
      title: 'مجموعه کتاب‌های رمان و داستان‌های کلاسیک',
      description: '۱۲ جلد کتاب نفیس ادبیات فارسی و رمان‌های مطرح جهان با صحافی تمیز.',
      condition: 'سالم',
      timeAgo: '۲ روز پیش',
      imageUrl: '/images/items/books-app.jpg',
      donorName: 'دکتر بهرامی',
      location: 'تهران / پونک',
    },
    {
      id: 'feed-guitar',
      title: 'گیتار کلاسیک یاماها مدل C40',
      description: 'ساز تمیز همراه با کاور ضدآب، اهدای رایگان به هنرجوی مبتدی موسیقی.',
      condition: 'سالم',
      timeAgo: '۳ روز پیش',
      imageUrl: '/images/items/acoustic-guitar.jpg',
      donorName: 'نیما علیزاده',
      location: 'تهران / ستارخان',
    },
    {
      id: 'feed-plant',
      title: 'گلدان سانسوریا ابلق بزرگ همراه با پایه',
      description: 'گیاه آپارتمانی شاداب و تصفیه‌کننده هوا با خاک تقویت‌شده و گلدان سرامیکی.',
      condition: 'کاملاً نو',
      timeAgo: 'دیروز',
      imageUrl: '/images/items/sansevieria-plant.jpg',
      donorName: 'مهشید رضوی',
      location: 'تهران / صادقیه',
    },
  ]);

  // Categories list directly from centralized config
  const categories = CATEGORIES_CONFIG.map((c) => ({
    id: c.id,
    label: c.feedLabel,
  }));

  // Toggle Direction (RTL/LTR)
  const toggleDirection = () => {
    const nextDir = dir === 'rtl' ? 'ltr' : 'rtl';
    setDir(nextDir);
    document.documentElement.setAttribute('dir', nextDir);
    document.documentElement.setAttribute('lang', nextDir === 'rtl' ? 'fa' : 'en');
  };

  // Filtered donation items for Home Feed (search & category within user's city)
  const filteredDonations = React.useMemo(() => {
    return homeCityItems.filter((item) => {
      const matchesSearch =
        !searchQuery.trim() ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        activeCategory === 'all' || item.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [homeCityItems, searchQuery, activeCategory]);

  // Progressive pagination state for Home Feed
  const [feedDisplayCount, setFeedDisplayCount] = useState<number>(8);

  // Reset pagination count on search, category, or city change
  React.useEffect(() => {
    setFeedDisplayCount(8);
  }, [searchQuery, activeCategory, activeCity]);

  // Paginated Home Feed donations - strictly sourced from filteredDonations (user city, newest first)
  const paginatedDonations = React.useMemo(() => {
    return filteredDonations.slice(0, feedDisplayCount);
  }, [filteredDonations, feedDisplayCount]);

  const hasMoreDonations = feedDisplayCount < filteredDonations.length;

  const handleLoadMore = React.useCallback(() => {
    setFeedDisplayCount((prev) => Math.min(prev + 8, filteredDonations.length));
  }, [filteredDonations.length]);

  // Infinite scrolling sentinel ref
  const feedSentinelRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!feedSentinelRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreDonations) {
          handleLoadMore();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(feedSentinelRef.current);
    return () => observer.disconnect();
  }, [hasMoreDonations, handleLoadMore]);

  // Open item detail with internal view count tracking (Firestore atomic + optimistic local state)
  const handleOpenItemDetail = (item: ExploreItem) => {
    if (item.id) {
      incrementItemViews(item.id);
      setFirestoreItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, viewsCount: (it.viewsCount || 0) + 1 } : it))
      );
    }
    setSelectedDetailItem(item);
  };

  // Handle donation submission
  const handleAddNewItem = (newItem: {
    title: string;
    description: string;
    condition: string;
    location: string;
    category: string;
    imageUrl?: string;
  }) => {
    const created: DonationFeedItem = {
      id: `feed-${Date.now()}`,
      title: newItem.title,
      description: newItem.description,
      condition: newItem.condition,
      timeAgo: 'لحظاتی پیش',
      imageUrl:
        newItem.imageUrl ||
        (newItem.category === 'پوشیدنی'
          ? '/images/items/baby-clothes-app.jpg'
          : newItem.category === 'کتاب'
          ? '/images/items/books-app.jpg'
          : '/images/items/study-table.jpg'),
      donorName: 'شما (اهداکننده)',
      location: newItem.location,
    };
    setDonationItems([created, ...donationItems]);
    setRequestToast(`هدیه «${newItem.title}» ثبت شد.`);
    setTimeout(() => setRequestToast(null), 4000);
  };

  // Handle request for item
  const handleRequestItem = (item: DonationFeedItem) => {
    setRequestToast(`درخواست شما برای «${item.title}» ارسال شد.`);
    setTimeout(() => setRequestToast(null), 4000);
  };

  return (
    <div
      dir={dir}
      className={`min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col overflow-x-clip transition-colors duration-200 ${
        dir === 'rtl' ? 'font-persian' : 'font-latin'
      }`}
    >
      {/* Android-only Offline Network Notice */}
      {isAndroidOffline && (
        <div
          role="status"
          aria-live="polite"
          className="w-full bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs font-medium text-amber-900"
        >
          اتصال اینترنت برقرار نیست — نمایش اطلاعات ذخیره‌شده
        </div>
      )}

      {/* Floating Action / Feedback Toast */}
      {requestToast && (
        <div className="fixed top-5 inset-inline-end-6 z-50 animate-in fade-in slide-in-from-top-3 duration-300">
          <div className="bg-[#0F172A] text-white text-xs px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 max-w-sm border border-slate-700">
            <CheckCircle2 size={16} className="text-[#22C55E] shrink-0" />
            <span className="leading-relaxed">{requestToast}</span>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 1: THE FIGMA FREE-DONATION APP INTERFACE */}
      {/* ========================================================================= */}
      {viewMode === 'app' && (
        <>
          {/* SUCCESS PAGE REDIRECTION: DEDICATED CONFIRMATION VIEW */}
          {submittedSuccessItem ? (
            <main className="flex-1 w-full pb-24">
              <DonationSuccessPage
                item={submittedSuccessItem}
                onGoToProfile={() => {
                  setSubmittedSuccessItem(null);
                  setIsAddItemOpen(false);
                  setSelectedDetailItem(null);
                  setMobileTab('profile');
                }}
                onViewItemDetail={(item) => {
                  setSubmittedSuccessItem(null);
                  setIsAddItemOpen(false);
                  setSelectedDetailItem(item);
                }}
                onAddAnother={() => {
                  setSubmittedSuccessItem(null);
                  setIsAddItemOpen(true);
                }}
                onGoToExplore={() => {
                  setSubmittedSuccessItem(null);
                  setIsAddItemOpen(false);
                  setSelectedDetailItem(null);
                  setMobileTab('explore');
                }}
              />
            </main>
          ) : isAddItemOpen ? (
            <main className="flex-1 w-full pb-24">
              <AddItemFlow
                editingItem={editingItem}
                onClose={() => {
                  setIsAddItemOpen(false);
                  setEditingItem(null);
                }}
                onSuccess={(createdOrUpdatedItem) => {
                  const wasEdit = Boolean(editingItem);
                  setIsAddItemOpen(false);
                  setEditingItem(null);

                  if (wasEdit) {
                    setFirestoreItems((prev) =>
                      prev.map((it) => (it.id === createdOrUpdatedItem.id ? { ...it, ...createdOrUpdatedItem } : it))
                    );
                    setRequestToast(`تغییرات «${createdOrUpdatedItem.title}» ذخیره شد.`);
                    setTimeout(() => setRequestToast(null), 4000);
                    return;
                  }

                  // Instant redirect to dedicated Success Page for new items
                  setSubmittedSuccessItem(createdOrUpdatedItem);

                  // Update firestoreItems immediately so item is available everywhere
                  setFirestoreItems((prev) => {
                    const exists = prev.some((it) => it.id === createdOrUpdatedItem.id);
                    return exists ? prev : [createdOrUpdatedItem, ...prev];
                  });

                  // Update donation feed items
                  setDonationItems((prev) => [
                    {
                      id: createdOrUpdatedItem.id,
                      title: createdOrUpdatedItem.title,
                      description: createdOrUpdatedItem.description,
                      condition: createdOrUpdatedItem.condition,
                      timeAgo: createdOrUpdatedItem.timeAgo,
                      imageUrl: createdOrUpdatedItem.imageUrl,
                      donorName: createdOrUpdatedItem.donorName,
                      location: createdOrUpdatedItem.location,
                    },
                    ...prev,
                  ]);
                  EXPLORE_ITEMS.unshift(createdOrUpdatedItem);

                  // Instant sync with local user donated IDs to guarantee immediate profile visibility
                  setLocalDonatedIds((prev) => {
                    if (prev.includes(createdOrUpdatedItem.id)) return prev;
                    const updated = [createdOrUpdatedItem.id, ...prev];
                    try {
                      localStorage.setItem('maalto_my_donated_ids', JSON.stringify(updated));
                    } catch {}
                    return updated;
                  });

                  // Increment profile donated count in auth context and database
                  if (userProfile) {
                    updateUserProfileData({
                      donatedCount: (userProfile.donatedCount || 0) + 1,
                    }).catch(console.warn);
                  }

                  setRequestToast(`هدیه «${createdOrUpdatedItem.title}» ثبت شد!`);
                  setTimeout(() => setRequestToast(null), 5000);
                }}
                onViewItem={(item) => {
                  setIsAddItemOpen(false);
                  setEditingItem(null);
                  setSelectedDetailItem(item);
                }}
              />
            </main>
          ) : selectedDetailItem ? (
            <main className="flex-1 w-full pb-24">
              <ItemDetailPage
                item={selectedDetailItem}
                allItems={firestoreItems}
                onBack={() => setSelectedDetailItem(null)}
                onSelectRelatedItem={(item) => handleOpenItemDetail(item)}
                onRequestSubmitted={(item, message) => {
                  setRequestToast(`درخواست شما برای «${item.title}» ارسال شد.`);
                  setTimeout(() => setRequestToast(null), 4000);
                }}
              />
            </main>
          ) : (
            <>
              {/* TAB 1: HOME FEED */}
              {mobileTab === 'home' && (
                <main className="flex-1 w-full max-w-md mx-auto px-4 py-5 flex flex-col gap-4 pb-24 overflow-visible">
                  {/* Feed Header with welcome greeting, notification bell & login door icons */}
                  <FeedHeader
                    greeting={APP_CONFIG.greeting}
                    location={userLocationLabel}
                    onLocationClick={() => {
                      setIsAddItemOpen(false);
                      setSelectedDetailItem(null);
                      setMobileTab('explore');
                    }}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    categories={categories}
                    activeCategory={activeCategory}
                    onSelectCategory={setActiveCategory}
                    unreadCount={realUnreadNotifsCount}
                    isAuthenticated={isAuthenticated}
                    onNotificationClick={() => {
                      setIsAddItemOpen(false);
                      setSelectedDetailItem(null);
                      setMobileTab('messages');
                    }}
                    onLoginClick={() => setIsAuthModalOpen(true)}
                  />

                  {/* Golden Rule Notice for Free Donation */}
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs text-xs text-[#334155]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                      <span className="font-semibold text-[#0F172A]">{APP_CONFIG.goldenRuleNotice}</span>
                    </div>
                    {onNavigateToLanding ? (
                      <button
                        type="button"
                        onClick={onNavigateToLanding}
                        className="text-[11px] text-[#2563EB] hover:text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] px-2.5 py-0.5 rounded-full font-medium transition-colors cursor-pointer flex items-center gap-1"
                        title="مشاهده صفحه معرفی مالتو"
                      >
                        <span>معرفی مالتو</span>
                        <span aria-hidden="true">←</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded-full font-medium">
                        {APP_CONFIG.goldenRuleSub}
                      </span>
                    )}
                  </div>

                  {/* Most-Viewed Explore Items Swipeable Card Stack (All Cities) */}
                  {!isPopularStackDismissed && (
                    <section>
                      <HeroCardStack
                        items={mostViewedExploreItems}
                        onDismiss={() => setIsPopularStackDismissed(true)}
                        onSelectItem={(stackItem) => {
                          const targetItem = firestoreItems.find((it) => it.id === stackItem.id);
                          if (targetItem) {
                            handleOpenItemDetail(targetItem);
                          } else if (heroSourceItem) {
                            handleOpenItemDetail(heroSourceItem);
                          }
                        }}
                      />
                    </section>
                  )}

                  {/* Feed List Header */}
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-[#0F172A]">
                        جدیدترین‌های {activeCity}
                      </h2>
                      <span className="text-[11px] text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded-full font-medium">
                        شهر شما
                      </span>
                    </div>
                    <span className="text-xs text-[#64748B] font-num">
                      {toPersianDigits(filteredDonations.length)} مورد موجود
                    </span>
                  </div>

                  {/* Feed List Cards directly matching Figma */}
                  <div className="flex flex-col gap-3">
                    {isLoadingItems ? (
                      Array.from({ length: 3 }).map((_, idx) => (
                        <DonationFeedCardSkeleton key={idx} />
                      ))
                    ) : itemsError ? (
                      <ErrorState
                        title="خطا در دریافت آگهی‌ها"
                        message="ارتباط برقرار نشد. اینترنت خود را بررسی کنید و دوباره امتحان کنید."
                        onRetry={() => window.location.reload()}
                      />
                    ) : filteredDonations.length > 0 ? (
                      <>
                        {paginatedDonations.map((item) => (
                          <DonationFeedCard
                            key={item.id}
                            item={item}
                            onClick={() => {
                              handleOpenItemDetail(item);
                            }}
                          />
                        ))}
                        {hasMoreDonations && (
                          <div
                            ref={feedSentinelRef}
                            className="pt-2 pb-4 flex flex-col items-center justify-center gap-2"
                          >
                            <button
                              type="button"
                              onClick={handleLoadMore}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                            >
                              <span>آگهی‌های بیشتر در {activeCity}</span>
                              <span className="text-[11px] text-[#3B82F6] font-num">
                                ({toPersianDigits(filteredDonations.length - feedDisplayCount)} مورد دیگر)
                              </span>
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <EmptyState
                        title={`موردی در ${activeCity} پیدا نشد`}
                        description={
                          searchQuery
                            ? `هیچ هدیه‌ای برای «${searchQuery}» در ${activeCity} پیدا نشد.`
                            : `در شهر ${activeCity} در این دسته هدیه‌ای ثبت نشده است. می‌توانید در کاوش، هدایای شهرهای دیگر را ببینید.`
                        }
                        actionLabel="دیدن همه شهرها در کاوش"
                        onAction={() => {
                          setSearchQuery('');
                          setActiveCategory('all');
                          setMobileTab('explore');
                        }}
                      />
                    )}
                  </div>
                </main>
              )}

              {/* TAB 2: EXPLORE PAGE */}
              {mobileTab === 'explore' && (
                <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 flex flex-col gap-6 pb-24">
                  <ExplorePage
                    items={publicCatalogItems}
                    isLoading={isLoadingItems}
                    error={itemsError}
                    onSelectItem={(item) => {
                      handleOpenItemDetail(item);
                    }}
                    onRequestDonation={(item) => {
                      handleOpenItemDetail(item);
                    }}
                    onOpenDonateModal={() => setIsAddItemOpen(true)}
                  />
                </main>
              )}

              {/* TAB 3: MESSAGES & REQUESTS MANAGER (Firebase Realtime) */}
              {mobileTab === 'messages' && (
                <main className="flex-1 w-full max-w-md mx-auto px-4 py-6 flex flex-col gap-4 pb-24">
                  <RequestsManager onExploreClick={() => setMobileTab('explore')} />
                </main>
              )}

              {/* TAB 4: COMPLETE PRIVATE USER ACCOUNT CENTER */}
              {mobileTab === 'profile' && (
                <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 flex flex-col gap-4 pb-24 text-start">
                  <AccountCenter
                    subpage={profileSubpage}
                    onSubpageChange={setProfileSubpage}
                    allItems={firestoreItems}
                    myItems={myDonatedItems}
                    outgoingRequests={realOutgoingRequests}
                    onOpenItem={(item) => handleOpenItemDetail(item)}
                    onOpenItemById={(itemId) => {
                      const found = firestoreItems.find((it) => it.id === itemId);
                      if (found) {
                        handleOpenItemDetail(found);
                      } else {
                        setRequestToast('این آگهی در حال حاضر در دسترس نیست.');
                        setTimeout(() => setRequestToast(null), 3500);
                      }
                    }}
                    onEditItem={(itemDoc) => {
                      setEditingItem(itemDoc);
                      setIsAddItemOpen(true);
                    }}
                    onAddNewItem={() => {
                      setSubmittedSuccessItem(null);
                      setSelectedDetailItem(null);
                      setEditingItem(null);
                      setIsAddItemOpen(true);
                    }}
                    onExplore={() => setMobileTab('explore')}
                    onToast={(msg) => {
                      setRequestToast(msg);
                      setTimeout(() => setRequestToast(null), 4000);
                    }}
                    onItemMutated={(itemId, updates) => {
                      if (updates === 'deleted') {
                        setFirestoreItems((prev) => prev.filter((it) => it.id !== itemId));
                      } else {
                        setFirestoreItems((prev) =>
                          prev.map((it) => (it.id === itemId ? { ...it, ...updates } : it))
                        );
                      }
                    }}
                  />
                </main>
              )}
            </>
          )}

          {/* Fixed Bottom Navigation matching Figma */}
          <BottomNavigation
            activeTab={submittedSuccessItem ? 'donate' : isAddItemOpen ? 'donate' : mobileTab}
            onTabChange={(tab) => {
              setSubmittedSuccessItem(null);
              setSelectedDetailItem(null);
              if (tab === 'donate') {
                setIsAddItemOpen(true);
              } else {
                setIsAddItemOpen(false);
                setMobileTab(tab);
              }
            }}
            messageBadgeCount={realTotalBadgeCount}
            isFixed={true}
          />
        </>
      )}

      {/* ========================================================================= */}
      {/* VIEW 2: DESIGN SYSTEM TOKENS & COMPONENTS DOCUMENTATION */}
      {/* ========================================================================= */}
      {viewMode === 'tokens' && (
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 flex flex-col gap-8">
          <div className="p-6 bg-white rounded-3xl border border-[#E2E8F0] shadow-xs text-start">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2563EB] uppercase tracking-wider mb-2">
              <Sparkles size={16} />
              <span>مستندات سیستم طراحی مالتو • Maalto Design System</span>
            </div>
            <h1 className="text-2xl font-black text-[#0F172A] tracking-tight mb-2">
              سیستم طراحی پلتفرم اهدای رایگان کالا
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed max-w-3xl">
              طراحی اختصاصی با الهام از نسخه فیگما، تایپوگرافی فارسی وزیرمتن، رنگ شاخص آبی کبالت برقی (#2563EB)،
              پس‌زمینه آرام Slate (#F8FAFC) و کارت‌های تمیز بدون المان‌های تجاری، قیمت‌گذاری یا سبد خرید.
            </p>

            {/* Tokens Tab navigation */}
            <div className="mt-6 pt-4 border-t border-[#E2E8F0]">
              <Tabs
                activeId={activeTokensTab}
                onChange={setActiveTokensTab}
                variant="pills"
                items={[
                  { id: 'colors', label: '۱. پالت رنگی فیگما' },
                  { id: 'badges', label: '۲. نشان‌های وضعیت و پیلوها' },
                  { id: 'buttons', label: '۳. دکمه‌ها و فرم‌ها' },
                  { id: 'cards', label: '۴. ساختار کارت‌های هدیه' },
                  { id: 'feedback', label: '۵. بازخوردها و قوانین' },
                ]}
              />
            </div>
          </div>

          {/* Tokens: Colors */}
          {activeTokensTab === 'colors' && (
            <Card padding="lg" className="flex flex-col gap-6">
              <div className="text-start">
                <h3 className="text-base font-bold text-[#0F172A] mb-1">
                  پالت رنگی استخراج شده از فیگما
                </h3>
                <p className="text-xs text-[#64748B]">
                  رنگ‌های دقیق بر اساس سوییچ‌های طراحی و مدل رایگان مالتو
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {/* Electric Blue */}
                <div className="p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] flex flex-col gap-2.5 text-start">
                  <div className="w-full h-14 rounded-xl bg-[#2563EB] shadow-sm" />
                  <div>
                    <span className="text-xs font-bold text-[#0F172A] block">Electric Cobalt Blue</span>
                    <span className="text-[11px] font-mono text-[#64748B]">#2563EB • اصلی فیگما</span>
                    <span className="text-[10px] text-[#2563EB] block mt-0.5">پیلوهای فعال، دکمه اهدا</span>
                  </div>
                </div>

                {/* Charcoal Dark */}
                <div className="p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] flex flex-col gap-2.5 text-start">
                  <div className="w-full h-14 rounded-xl bg-[#0F172A]" />
                  <div>
                    <span className="text-xs font-bold text-[#0F172A] block">Deep Charcoal</span>
                    <span className="text-[11px] font-mono text-[#64748B]">#0F172A • متون اصلی</span>
                    <span className="text-[10px] text-[#64748B] block mt-0.5">کنتراست AAA فارسی</span>
                  </div>
                </div>

                {/* Slate Canvas */}
                <div className="p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] flex flex-col gap-2.5 text-start">
                  <div className="w-full h-14 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1]" />
                  <div>
                    <span className="text-xs font-bold text-[#0F172A] block">Slate Canvas</span>
                    <span className="text-[11px] font-mono text-[#64748B]">#F8FAFC • کنواس</span>
                    <span className="text-[10px] text-[#64748B] block mt-0.5">پس‌زمینه آرام اپلیکیشن</span>
                  </div>
                </div>

                {/* Crisp White Surface */}
                <div className="p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] flex flex-col gap-2.5 text-start">
                  <div className="w-full h-14 rounded-xl bg-white border border-[#E2E8F0]" />
                  <div>
                    <span className="text-xs font-bold text-[#0F172A] block">Crisp Surface</span>
                    <span className="text-[11px] font-mono text-[#64748B]">#FFFFFF • کارت‌ها</span>
                    <span className="text-[10px] text-[#64748B] block mt-0.5">کارت‌های لیست کالا</span>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Tokens: Badges & Pills */}
          {activeTokensTab === 'badges' && (
            <Card padding="lg" className="flex flex-col gap-6 text-start">
              <div>
                <h3 className="text-base font-bold text-[#0F172A] mb-1">
                  نشان وضعیت کالا و پیلوهای دسته‌بندی
                </h3>
                <p className="text-xs text-[#64748B]">
                  نشان «سالم» با ترنسپرنسی و حاشیه ظریف بر اساس کارت دوچرخه فیگما
                </p>
              </div>

              {/* Condition badges */}
              <div className="flex flex-wrap items-center gap-3">
                <ConditionBadge condition="سالم" />
                <ConditionBadge condition="کاملاً نو" />
                <ConditionBadge condition="در حد نو" />
                <ConditionBadge condition="نیازمند تعمیر" />
              </div>

              {/* Category pills from Figma */}
              <div className="border-t border-[#E2E8F0] pt-4">
                <span className="text-xs font-semibold text-[#64748B] block mb-2.5">
                  پیلوهای افقی دسته‌بندی (کاروسل فیگما):
                </span>
                <div className="flex flex-wrap gap-2">
                  <CategoryPill isActive>همه</CategoryPill>
                  <CategoryPill>کتاب</CategoryPill>
                  <CategoryPill>مبلمان</CategoryPill>
                  <CategoryPill>سرگرمی</CategoryPill>
                  <CategoryPill>پوشیدنی</CategoryPill>
                  <CategoryPill>ابزار</CategoryPill>
                  <CategoryPill>کودک</CategoryPill>
                </div>
              </div>
            </Card>
          )}

          {/* Tokens: Buttons & Forms */}
          {activeTokensTab === 'buttons' && (
            <Card padding="lg" className="flex flex-col gap-6 text-start">
              <div>
                <h3 className="text-base font-bold text-[#0F172A] mb-1">
                  دکمه‌ها و فیلدهای ورودی فرم اهدا
                </h3>
                <p className="text-xs text-[#64748B]">
                  بدون فیلدهای تجاری؛ متمرکز بر مشخصات کالا، موقعیت محلی و سلامت شیء
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button variant="primary">دکمه اصلی (کبالت فیگما)</Button>
                <Button variant="secondary">دکمه تیره (گرافیت)</Button>
                <Button variant="outline">خطی (Outline)</Button>
                <Button variant="subtle">ملایم (Subtle)</Button>
                <Button variant="ghost">شیشه‌ای (Ghost)</Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#E2E8F0] pt-4">
                <Input
                  label="عنوان وسیله اهدایی"
                  placeholder="مثلاً: دوچرخه کوهستان، کمد لباس..."
                  defaultValue="دوچرخه کوهستان سایز ۲۶"
                />
                <Input
                  label="محله و شهر تحویل"
                  placeholder="تهران / شهرک غرب"
                  defaultValue="تهران / شهرک غرب"
                />
              </div>

              <Textarea
                label="توضیحات و سلامت کالا"
                defaultValue="این وسیله کاملاً سالم است و رایگان به یکی از اعضای مالتو اهدا می‌شود."
                rows={3}
              />
            </Card>
          )}

          {/* Tokens: Cards Structure */}
          {activeTokensTab === 'cards' && (
            <Card padding="lg" className="flex flex-col gap-6 text-start">
              <div>
                <h3 className="text-base font-bold text-[#0F172A] mb-1">
                  ساختار کارت‌های هدیه مالتو
                </h3>
                <p className="text-xs text-[#64748B]">
                  کارت برجسته هدر (Hero Card) و کارت‌های لیست فید (Donation Feed Card)
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs font-semibold text-[#64748B] block mb-2">
                    ۱. کارت لیست فید (از تصویر فیگما):
                  </span>
                  <DonationFeedCard
                    item={donationItems[0]}
                    onClick={() => setSelectedItem(donationItems[0])}
                  />
                </div>

                <div>
                  <span className="text-xs font-semibold text-[#64748B] block mb-2">
                    ۲. حالت در حال بارگذاری (Skeleton):
                  </span>
                  <DonationFeedCardSkeleton />
                </div>
              </div>
            </Card>
          )}

          {/* Tokens: Feedback & Rules */}
          {activeTokensTab === 'feedback' && (
            <Card padding="lg" className="flex flex-col gap-4 text-start">
              <div>
                <h3 className="text-base font-bold text-[#0F172A] mb-1">
                  قوانین طلایی مالتو و وضعیت‌های بازخورد
                </h3>
                <p className="text-xs text-[#64748B]">
                  تأکید بر اهدای صددرصد رایگان و جلوگیری از هرگونه دادوستد مالی
                </p>
              </div>

              <Alert type="info" title="قانون طلایی مالتو">
                مالتو یک پلتفرم اهدای رایگان است. هرگونه پیشنهاد یا درخواست وجه نقد، هزینه کارشناسی یا پرداخت پول در ازای واگذاری کالا خلاف مقررات جامعه مالتو است.
              </Alert>

              <Alert type="success" title="هدیه شما با موفقیت ثبت شد">
                اطلاعات وسیله به فید محله ارسال شد و متقاضیان می‌توانند بدون واسطه پیام دهند.
              </Alert>
            </Card>
          )}
        </main>
      )}

      {/* Item Detail Modal */}
      <DonationDetailModal
        item={selectedItem}
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        onRequestDonation={handleRequestItem}
      />

      {/* Donate New Item Modal */}
      <DonateModal
        isOpen={isDonateModalOpen}
        onClose={() => setIsDonateModalOpen(false)}
        onSubmitItem={handleAddNewItem}
      />

      {/* Realtime Firebase Authentication & Identity Modal */}
      <AuthModal />
    </div>
  );
}

/**
 * Helper to determine if current browser URL corresponds to the landing page
 * Robust against subdirectories, trailing slashes, case-sensitivity, hash routing, and query parameters.
 */
export function checkIsLandingRoute(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const pathname = (window.location.pathname || '').toLowerCase();
    const hash = (window.location.hash || '').toLowerCase();
    const search = (window.location.search || '').toLowerCase();

    // 1. Normalized pathname checking (/landing, /landing/, /sub/landing, /landing.html)
    const cleanPath = pathname.replace(/\/+$/, '');
    const segments = cleanPath.split('/').filter(Boolean);

    if (
      segments.includes('landing') ||
      cleanPath === '/landing' ||
      cleanPath.endsWith('/landing') ||
      cleanPath.includes('/landing/') ||
      pathname.includes('landing')
    ) {
      return true;
    }

    // 2. Hash routing check (#/landing, #landing)
    if (hash.includes('landing')) {
      return true;
    }

    // 3. Search query check (?landing, ?view=landing, ?route=landing, ?page=landing)
    if (
      search.includes('landing') ||
      search.includes('view=landing') ||
      search.includes('route=landing') ||
      search.includes('page=landing')
    ) {
      return true;
    }
  } catch (err) {
    console.error('Error detecting landing route:', err);
  }
  return false;
}

/**
 * Helper to determine if current browser URL corresponds to the admin panel
 */
export function checkIsAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const pathname = (window.location.pathname || '').toLowerCase();
    const hash = (window.location.hash || '').toLowerCase();
    const search = (window.location.search || '').toLowerCase();

    const cleanPath = pathname.replace(/\/+$/, '');
    const segments = cleanPath.split('/').filter(Boolean);

    if (
      segments.includes('admin') ||
      cleanPath === '/admin' ||
      cleanPath.endsWith('/admin') ||
      cleanPath.includes('/admin/') ||
      pathname.includes('admin')
    ) {
      return true;
    }

    if (hash.includes('admin')) {
      return true;
    }

    if (
      search.includes('route=admin') ||
      search.includes('view=admin') ||
      search.includes('admin')
    ) {
      return true;
    }
  } catch (err) {
    console.error('Error detecting admin route:', err);
  }
  return false;
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<'admin' | 'landing' | 'app'>(() => {
    if (checkIsAdminRoute()) return 'admin';
    if (checkIsLandingRoute()) return 'landing';
    return 'app';
  });

  const [appRouteOptions, setAppRouteOptions] = useState<{
    tab?: BottomNavTab;
    section?: AccountSubpage;
    action?: 'donate';
    itemId?: string;
  }>(() => {
    if (typeof window !== 'undefined') {
      try {
        const search = new URLSearchParams(window.location.search);
        const action = search.get('action') as 'donate' | null;
        const tab = search.get('tab') as BottomNavTab | null;
        const section = search.get('section') as AccountSubpage | null;
        const itemId = search.get('item') || search.get('itemId') || undefined;
        return {
          tab: tab || undefined,
          section: section || undefined,
          action: action === 'donate' ? 'donate' : undefined,
          itemId,
        };
      } catch {}
    }
    return {};
  });

  const [showSplash, setShowSplash] = useState(() => {
    // On native Android, the OS displays the branded Launch SplashScreen directly
    if (isNativeAndroid()) {
      return false;
    }
    if (checkIsLandingRoute() || checkIsAdminRoute()) {
      return false;
    }
    return true;
  });

  const [showAndroidOnboarding, setShowAndroidOnboarding] = useState<boolean>(() => {
    return isNativeAndroid() && !hasCompletedAndroidOnboardingSync();
  });

  const [androidExitToast, setAndroidExitToast] = useState(false);
  const currentPathRef = React.useRef(currentPath);
  currentPathRef.current = currentPath;

  React.useEffect(() => {
    if (!isNativeAndroid()) return;

    let isMounted = true;
    let toastTimer: ReturnType<typeof setTimeout> | null = null;

    verifyAndroidOnboardingCompleted().then((completed) => {
      if (isMounted && completed) {
        setShowAndroidOnboarding(false);
      }
    });

    const unregisterRouteBack = registerAndroidBackHandler(() => {
      if (currentPathRef.current !== 'app') {
        setCurrentPath('app');
        return true;
      }
      return false;
    });

    const cleanupShell = initAndroidNativeShell(() => {
      if (!isMounted) return;
      setAndroidExitToast(true);
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        if (isMounted) setAndroidExitToast(false);
      }, 2000);
    });

    return () => {
      isMounted = false;
      if (toastTimer) clearTimeout(toastTimer);
      unregisterRouteBack();
      cleanupShell();
    };
  }, []);

  const handleCompleteAndroidOnboarding = () => {
    markAndroidOnboardingCompleted();
    setShowAndroidOnboarding(false);
  };

  React.useEffect(() => {
    const handleLocationChange = () => {
      if (checkIsAdminRoute()) {
        setCurrentPath('admin');
      } else if (checkIsLandingRoute()) {
        setCurrentPath('landing');
      } else {
        try {
          const searchParams = new URLSearchParams(window.location.search);
          const action = searchParams.get('action') as 'donate' | null;
          const tab = searchParams.get('tab') as BottomNavTab | null;
          const section = searchParams.get('section') as AccountSubpage | null;
          const itemId = searchParams.get('item') || searchParams.get('itemId') || undefined;
          setAppRouteOptions({
            tab: tab || undefined,
            section: section || undefined,
            action: action === 'donate' ? 'donate' : undefined,
            itemId,
          });
        } catch {}
        setCurrentPath('app');
      }
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const navigateTo = (
    path: string,
    options?: {
      tab?: BottomNavTab;
      action?: 'donate';
      itemId?: string;
    }
  ) => {
    if (typeof window !== 'undefined') {
      let fullPath = path;
      if (options?.action) {
        fullPath += (fullPath.includes('?') ? '&' : '?') + `action=${options.action}`;
      }
      if (options?.tab) {
        fullPath += (fullPath.includes('?') ? '&' : '?') + `tab=${options.tab}`;
      }
      if (options?.itemId) {
        fullPath += (fullPath.includes('?') ? '&' : '?') + `item=${options.itemId}`;
      }
      try {
        window.history.pushState({}, '', fullPath);
      } catch {
        if (path.includes('landing')) {
          window.location.hash = '#/landing';
        } else if (path.includes('admin')) {
          window.location.hash = '#/admin';
        } else {
          window.location.hash = '';
        }
      }
      if (options) {
        setAppRouteOptions(options);
      }
      if (path.includes('admin')) {
        setCurrentPath('admin');
      } else if (path.includes('landing')) {
        setCurrentPath('landing');
      } else {
        setCurrentPath('app');
      }
      window.scrollTo(0, 0);
    }
  };

  const handleSplashFinish = React.useCallback(() => {
    setShowSplash(false);
  }, []);

  const isAdminRoute = currentPath === 'admin';
  const isLandingRoute = currentPath === 'landing';

  return (
    <AuthProvider>
      {showAndroidOnboarding ? (
        <AndroidOnboarding onComplete={handleCompleteAndroidOnboarding} />
      ) : (
        <>
          {showSplash && currentPath === 'app' && (
            <SplashScreen onFinish={handleSplashFinish} />
          )}
          {isAdminRoute ? (
            <AdminPanel onNavigateHome={() => navigateTo('/')} />
          ) : isLandingRoute ? (
            <LandingPage
              onEnterApp={(opts) => {
                navigateTo('/', opts);
              }}
              onNavigateToAdmin={() => navigateTo('/admin')}
            />
          ) : (
            <MaaltoApp
              onNavigateToAdmin={() => navigateTo('/admin')}
              onNavigateToLanding={() => navigateTo('/landing')}
              initialTab={appRouteOptions.tab}
              initialSection={appRouteOptions.section}
              initialAction={appRouteOptions.action}
              initialItemId={appRouteOptions.itemId}
            />
          )}
        </>
      )}
      {androidExitToast && isNativeAndroid() && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[99999] px-4 py-2.5 rounded-2xl bg-[#0F172A]/95 text-white text-xs font-medium shadow-lg whitespace-nowrap pointer-events-none"
        >
          برای خروج از برنامه، دوباره دکمه بازگشت را بزنید
        </div>
      )}
    </AuthProvider>
  );
}
