import {
  GiveawayItemDoc,
  ItemRequestDoc,
  EnvironmentalLogDoc,
  ImpactConfigDoc,
  ImpactGoals,
  UserProfile,
  UserPrivateDoc,
} from '../types/backend.ts';

export const DEFAULT_IMPACT_CONFIG: ImpactConfigDoc = {
  id: 'global',
  categoryEconomicAverages: {
    kids: 650000,
    clothing: 420000,
    books: 280000,
    entertainment: 1200000,
    home: 1500000,
    tools: 950000,
    plants: 300000,
    other: 400000,
  },
  categoryLabels: {
    kids: 'کودک و نوزاد',
    clothing: 'پوشیدنی و لباس',
    books: 'کتاب و آموزش',
    entertainment: 'سرگرمی و ورزش',
    home: 'لوازم خانه و مطالعه',
    tools: 'ابزار و فنی',
    plants: 'گل و گیاه',
    other: 'سایر اقلام',
  },
  defaultBookWeightKg: 0.45,
  defaultPaperBundleWeightKg: 2.0,
  communityTotalItemsTransferred: 0,
  communityTotalPaperKg: 0,
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_IMPACT_GOALS: ImpactGoals = {
  monthlyBooksTarget: 5,
  annualBooksTarget: 40,
  monthlyPaperKgTarget: 5,
  annualPaperKgTarget: 50,
  monthlyEconomicTargetToman: 2000000,
  annualEconomicTargetToman: 20000000,
};

export interface ProfileCompletionResult {
  percentage: number;
  completedSteps: number;
  totalSteps: number;
  checks: {
    id: string;
    label: string;
    completed: boolean;
  }[];
}

export function calculateProfileCompletion(
  profile: UserProfile | null,
  privateDoc?: UserPrivateDoc | null
): ProfileCompletionResult {
  const phone = privateDoc?.phoneNumber || profile?.phoneNumber || '';
  const phoneVerified = Boolean(privateDoc?.phoneVerified || profile?.phoneVerified);
  const district = profile?.district || '';
  const hasDistrict = Boolean(
    district && district.trim() && district !== 'انتخاب‌نشده' && district !== 'نامشخص'
  );
  const hasBio = Boolean(
    profile?.bio &&
      profile.bio.trim().length >= 10 &&
      profile.bio.trim() !== 'عضو جامعه اهدای رایگان مالتو' &&
      profile.bio.trim() !== 'عضو جامعه اهدای ۱۰۰٪ رایگان مالتو'
  );
  const hasAvatar = Boolean(profile?.avatarUrl && profile.avatarUrl.trim().length > 0);
  const hasName = Boolean(profile?.displayName && profile.displayName.trim().length >= 3);

  const checks = [
    { id: 'name', label: 'نام و نام خانوادگی', completed: hasName },
    { id: 'avatar', label: 'عکس پروفایل', completed: hasAvatar },
    { id: 'phone', label: 'تایید شماره موبایل', completed: Boolean(phone) && phoneVerified },
    { id: 'location', label: 'انتخاب شهر و محله', completed: Boolean(profile?.city) && hasDistrict },
    { id: 'bio', label: 'معرفی کوتاه', completed: hasBio },
  ];

  const completedSteps = checks.filter((c) => c.completed).length;
  const totalSteps = checks.length;
  const percentage = Math.round((completedSteps / totalSteps) * 100);

  return {
    percentage,
    completedSteps,
    totalSteps,
    checks,
  };
}

export interface MonthlyHistoryEntry {
  monthKey: string; // YYYY-MM
  monthLabel: string;
  donatedItems: number;
  receivedItems: number;
  booksDonated: number;
  paperRecycledKg: number;
  economicValueToman: number;
}

export interface YearlyHistoryEntry {
  yearKey: string;
  yearLabel: string;
  donatedItems: number;
  receivedItems: number;
  booksDonated: number;
  paperRecycledKg: number;
  economicValueToman: number;
}

export interface MilestoneBadge {
  id: string;
  title: string;
  description: string;
  achieved: boolean;
  progressText: string;
}

export interface ComputedUserImpact {
  // Economic impact (estimated from centrally configured category averages)
  donatedValueToman: number;
  receivedValueToman: number;
  totalEconomicContributionToman: number;
  donatedTransferredCount: number;
  receivedTransferredCount: number;
  totalTransferredCount: number;
  isEconomicEstimated: true;

  // Environmental impact (completed book donations + verified paper recycling logs)
  reusedBooksCount: number;
  reusedBooksKg: number;
  reusedBooksVerifiedKg: number;
  reusedBooksEstimatedKg: number;

  paperRecyclingContributionsCount: number;
  recycledPaperKg: number;
  recycledPaperVerifiedKg: number;
  recycledPaperEstimatedKg: number;

  totalPaperAndBooksKg: number;
  verifiedTotalKg: number;
  estimatedTotalKg: number;

  // Pending environmental verifications (shown separately, never added to completed goals)
  pendingLogsCount: number;
  pendingPaperKg: number;

  // Current month & year totals (only completed & verified)
  currentMonthBooks: number;
  currentYearBooks: number;
  currentMonthPaperKg: number;
  currentYearPaperKg: number;
  currentMonthEconomicToman: number;
  currentYearEconomicToman: number;

  // Histories & milestones
  monthlyHistory: MonthlyHistoryEntry[];
  yearlyHistory: YearlyHistoryEntry[];
  milestones: MilestoneBadge[];
}

function toMonthKey(dateStr?: string): string {
  if (!dateStr) return new Date().toISOString().slice(0, 7);
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return new Date().toISOString().slice(0, 7);
  return d.toISOString().slice(0, 7);
}

function toYearKey(dateStr?: string): string {
  return toMonthKey(dateStr).slice(0, 4);
}

function formatPersianMonthLabel(monthKey: string): string {
  try {
    const [y, m] = monthKey.split('-').map(Number);
    const d = new Date(y, (m || 1) - 1, 15);
    return d.toLocaleDateString('fa-IR', { year: 'numeric', month: 'long' });
  } catch {
    return monthKey;
  }
}

function formatPersianYearLabel(yearKey: string): string {
  try {
    const d = new Date(Number(yearKey), 5, 15);
    return d.toLocaleDateString('fa-IR', { year: 'numeric' });
  } catch {
    return yearKey;
  }
}

export function calculateUserImpact(params: {
  userId: string;
  userItems: GiveawayItemDoc[];
  outgoingRequests: ItemRequestDoc[];
  allItemsMap?: Map<string, GiveawayItemDoc>;
  environmentalLogs: EnvironmentalLogDoc[];
  config?: ImpactConfigDoc | null;
}): ComputedUserImpact {
  const { userId, userItems, outgoingRequests, allItemsMap, environmentalLogs } = params;
  const config = params.config || DEFAULT_IMPACT_CONFIG;
  const avgMap = config.categoryEconomicAverages || DEFAULT_IMPACT_CONFIG.categoryEconomicAverages;
  const defaultBookKg = config.defaultBookWeightKg || 0.45;
  const defaultPaperKg = config.defaultPaperBundleWeightKg || 2.0;

  const now = new Date();
  const currentMonthKey = now.toISOString().slice(0, 7);
  const currentYearKey = now.toISOString().slice(0, 4);

  // Deduplicate items so no item is double-counted
  const countedDonatedItemIds = new Set<string>();
  const countedReceivedItemIds = new Set<string>();
  const countedBookItemIds = new Set<string>();

  let donatedValueToman = 0;
  let receivedValueToman = 0;
  let donatedTransferredCount = 0;
  let receivedTransferredCount = 0;

  let reusedBooksCount = 0;
  let reusedBooksVerifiedKg = 0;
  let reusedBooksEstimatedKg = 0;

  let paperRecyclingContributionsCount = 0;
  let recycledPaperVerifiedKg = 0;
  let recycledPaperEstimatedKg = 0;

  let pendingLogsCount = 0;
  let pendingPaperKg = 0;

  let currentMonthBooks = 0;
  let currentYearBooks = 0;
  let currentMonthPaperKg = 0;
  let currentYearPaperKg = 0;
  let currentMonthEconomicToman = 0;
  let currentYearEconomicToman = 0;

  const monthlyMap = new Map<string, MonthlyHistoryEntry>();
  const yearlyMap = new Map<string, YearlyHistoryEntry>();

  const ensureMonthly = (dateStr?: string): MonthlyHistoryEntry => {
    const mk = toMonthKey(dateStr);
    let entry = monthlyMap.get(mk);
    if (!entry) {
      entry = {
        monthKey: mk,
        monthLabel: formatPersianMonthLabel(mk),
        donatedItems: 0,
        receivedItems: 0,
        booksDonated: 0,
        paperRecycledKg: 0,
        economicValueToman: 0,
      };
      monthlyMap.set(mk, entry);
    }
    return entry;
  };

  const ensureYearly = (dateStr?: string): YearlyHistoryEntry => {
    const yk = toYearKey(dateStr);
    let entry = yearlyMap.get(yk);
    if (!entry) {
      entry = {
        yearKey: yk,
        yearLabel: formatPersianYearLabel(yk),
        donatedItems: 0,
        receivedItems: 0,
        booksDonated: 0,
        paperRecycledKg: 0,
        economicValueToman: 0,
      };
      yearlyMap.set(yk, entry);
    }
    return entry;
  };

  // 1. Completed Donations (only items actually transferred: status === 'given')
  for (const item of userItems) {
    if (item.status !== 'given') continue;
    if (!item.id || countedDonatedItemIds.has(item.id)) continue;
    countedDonatedItemIds.add(item.id);

    const eventDate = item.updatedAt || item.createdAt;
    const mk = toMonthKey(eventDate);
    const yk = toYearKey(eventDate);

    const avgValue = avgMap[item.category] ?? avgMap.other ?? 400000;
    donatedValueToman += avgValue;
    donatedTransferredCount += 1;

    if (mk === currentMonthKey) currentMonthEconomicToman += avgValue;
    if (yk === currentYearKey) currentYearEconomicToman += avgValue;

    const mEntry = ensureMonthly(eventDate);
    const yEntry = ensureYearly(eventDate);
    mEntry.donatedItems += 1;
    mEntry.economicValueToman += avgValue;
    yEntry.donatedItems += 1;
    yEntry.economicValueToman += avgValue;

    // Separate reused books vs paper recycling listings
    if (item.category === 'books' && !item.isPaperRecycling) {
      countedBookItemIds.add(item.id);
      const count = item.bookCount && item.bookCount > 0 ? item.bookCount : 1;
      reusedBooksCount += count;

      const hasExplicitWeight = typeof item.estimatedWeightKg === 'number' && item.estimatedWeightKg > 0;
      const kg = hasExplicitWeight ? item.estimatedWeightKg! : count * defaultBookKg;

      if (hasExplicitWeight) {
        reusedBooksVerifiedKg += kg;
      } else {
        reusedBooksEstimatedKg += kg;
      }

      if (mk === currentMonthKey) currentMonthBooks += count;
      if (yk === currentYearKey) currentYearBooks += count;
      mEntry.booksDonated += count;
      yEntry.booksDonated += count;
    } else if (item.isPaperRecycling) {
      const hasExplicitWeight = typeof item.estimatedWeightKg === 'number' && item.estimatedWeightKg > 0;
      const kg = hasExplicitWeight ? item.estimatedWeightKg! : defaultPaperKg;
      paperRecyclingContributionsCount += 1;
      if (hasExplicitWeight) {
        recycledPaperVerifiedKg += kg;
      } else {
        recycledPaperEstimatedKg += kg;
      }
      if (mk === currentMonthKey) currentMonthPaperKg += kg;
      if (yk === currentYearKey) currentYearPaperKg += kg;
      mEntry.paperRecycledKg += kg;
      yEntry.paperRecycledKg += kg;
    }
  }

  // 2. Completed / Accepted Received Items (deduplicated per itemId, excluding items where user is donor)
  for (const req of outgoingRequests) {
    if (req.requesterId !== userId) continue;
    if (req.status !== 'completed') continue;
    if (!req.itemId || countedReceivedItemIds.has(req.itemId) || countedDonatedItemIds.has(req.itemId)) {
      continue;
    }
    countedReceivedItemIds.add(req.itemId);

    const linkedItem = allItemsMap?.get(req.itemId);
    const category = req.itemCategory || linkedItem?.category || 'other';
    const avgValue = avgMap[category] ?? avgMap.other ?? 400000;
    const eventDate = req.completedAt || req.updatedAt || req.createdAt;
    const mk = toMonthKey(eventDate);
    const yk = toYearKey(eventDate);

    receivedValueToman += avgValue;
    receivedTransferredCount += 1;

    if (mk === currentMonthKey) currentMonthEconomicToman += avgValue;
    if (yk === currentYearKey) currentYearEconomicToman += avgValue;

    const mEntry = ensureMonthly(eventDate);
    const yEntry = ensureYearly(eventDate);
    mEntry.receivedItems += 1;
    mEntry.economicValueToman += avgValue;
    yEntry.receivedItems += 1;
    yEntry.economicValueToman += avgValue;
  }

  // 3. Dedicated Environmental Contribution Logs (only 'verified' logs count toward completed totals)
  for (const log of environmentalLogs) {
    if (log.userId !== userId) continue;

    if (log.status === 'pending_verification') {
      pendingLogsCount += 1;
      pendingPaperKg +=
        typeof log.actualWeightKg === 'number' && log.actualWeightKg > 0
          ? log.actualWeightKg
          : log.estimatedWeightKg || 0;
      continue;
    }

    if (log.status !== 'verified') continue;
    // Prevent double-counting if log references an already-counted item
    if (log.relatedItemId && countedBookItemIds.has(log.relatedItemId)) {
      continue;
    }

    const eventDate = log.contributionDate || log.verifiedAt || log.createdAt;
    const mk = toMonthKey(eventDate);
    const yk = toYearKey(eventDate);
    const mEntry = ensureMonthly(eventDate);
    const yEntry = ensureYearly(eventDate);

    const hasActualWeight = typeof log.actualWeightKg === 'number' && log.actualWeightKg > 0;
    const kg = hasActualWeight
      ? log.actualWeightKg!
      : log.estimatedWeightKg > 0
      ? log.estimatedWeightKg
      : log.type === 'book_donation'
      ? Math.max(1, log.booksCount || 1) * defaultBookKg
      : defaultPaperKg;

    if (log.type === 'book_donation') {
      const books = Math.max(1, log.booksCount || 1);
      reusedBooksCount += books;
      if (hasActualWeight || !log.isWeightEstimated) {
        reusedBooksVerifiedKg += kg;
      } else {
        reusedBooksEstimatedKg += kg;
      }
      if (mk === currentMonthKey) currentMonthBooks += books;
      if (yk === currentYearKey) currentYearBooks += books;
      mEntry.booksDonated += books;
      yEntry.booksDonated += books;
    } else {
      paperRecyclingContributionsCount += 1;
      if (hasActualWeight || !log.isWeightEstimated) {
        recycledPaperVerifiedKg += kg;
      } else {
        recycledPaperEstimatedKg += kg;
      }
      if (mk === currentMonthKey) currentMonthPaperKg += kg;
      if (yk === currentYearKey) currentYearPaperKg += kg;
      mEntry.paperRecycledKg += kg;
      yEntry.paperRecycledKg += kg;
    }
  }

  const reusedBooksKg = Number((reusedBooksVerifiedKg + reusedBooksEstimatedKg).toFixed(2));
  const recycledPaperKg = Number((recycledPaperVerifiedKg + recycledPaperEstimatedKg).toFixed(2));
  const totalPaperAndBooksKg = Number((reusedBooksKg + recycledPaperKg).toFixed(2));
  const verifiedTotalKg = Number((reusedBooksVerifiedKg + recycledPaperVerifiedKg).toFixed(2));
  const estimatedTotalKg = Number((reusedBooksEstimatedKg + recycledPaperEstimatedKg).toFixed(2));
  const totalTransferredCount = donatedTransferredCount + receivedTransferredCount;
  const totalEconomicContributionToman = donatedValueToman + receivedValueToman;

  const monthlyHistory = Array.from(monthlyMap.values()).sort((a, b) =>
    b.monthKey.localeCompare(a.monthKey)
  );
  const yearlyHistory = Array.from(yearlyMap.values()).sort((a, b) =>
    b.yearKey.localeCompare(a.yearKey)
  );

  const milestones: MilestoneBadge[] = [
    {
      id: 'first_gift',
      title: 'اولین بخشش ماندگار',
      description: 'اولین هدیه را به دست کسی رساندید',
      achieved: donatedTransferredCount >= 1,
      progressText: `${Math.min(donatedTransferredCount, 1)} از ۱`,
    },
    {
      id: 'active_donor_5',
      title: 'اهداکننده تاثیرگذار',
      description: '۵ هدیه را در مالتو رد و بدل کردید',
      achieved: totalTransferredCount >= 5,
      progressText: `${Math.min(totalTransferredCount, 5)} از ۵`,
    },
    {
      id: 'book_guardian_10',
      title: 'حامی کتاب و دانش',
      description: '۱۰ جلد کتاب را دوباره به چرخه مطالعه برگرداندید',
      achieved: reusedBooksCount >= 10,
      progressText: `${Math.min(reusedBooksCount, 10)} از ۱۰`,
    },
    {
      id: 'green_paper_10kg',
      title: 'دوستدار درخت و کاغذ',
      description: '۱۰ کیلوگرم کتاب و کاغذ را به بازیافت یا استفاده مجدد رساندید',
      achieved: totalPaperAndBooksKg >= 10,
      progressText: `${Math.min(Number(totalPaperAndBooksKg.toFixed(1)), 10)} از ۱۰ ک‌گ`,
    },
  ];

  return {
    donatedValueToman,
    receivedValueToman,
    totalEconomicContributionToman,
    donatedTransferredCount,
    receivedTransferredCount,
    totalTransferredCount,
    isEconomicEstimated: true,
    reusedBooksCount,
    reusedBooksKg,
    reusedBooksVerifiedKg: Number(reusedBooksVerifiedKg.toFixed(2)),
    reusedBooksEstimatedKg: Number(reusedBooksEstimatedKg.toFixed(2)),
    paperRecyclingContributionsCount,
    recycledPaperKg,
    recycledPaperVerifiedKg: Number(recycledPaperVerifiedKg.toFixed(2)),
    recycledPaperEstimatedKg: Number(recycledPaperEstimatedKg.toFixed(2)),
    totalPaperAndBooksKg,
    verifiedTotalKg,
    estimatedTotalKg,
    pendingLogsCount,
    pendingPaperKg: Number(pendingPaperKg.toFixed(2)),
    currentMonthBooks,
    currentYearBooks,
    currentMonthPaperKg: Number(currentMonthPaperKg.toFixed(2)),
    currentYearPaperKg: Number(currentYearPaperKg.toFixed(2)),
    currentMonthEconomicToman,
    currentYearEconomicToman,
    monthlyHistory,
    yearlyHistory,
    milestones,
  };
}

export function formatToman(amount: number): string {
  const rounded = Math.round(amount || 0);
  const formatted = rounded.toLocaleString('fa-IR');
  return `${formatted} تومان`;
}

export function computeGoalProgress(current: number, target: number) {
  const safeTarget = Math.max(0, target || 0);
  const safeCurrent = Math.max(0, current || 0);
  if (safeTarget <= 0) {
    return { percentage: 0, remaining: 0, isComplete: false };
  }
  const percentage = Math.min(100, Math.round((safeCurrent / safeTarget) * 100));
  const remaining = Math.max(0, Number((safeTarget - safeCurrent).toFixed(2)));
  return {
    percentage,
    remaining,
    isComplete: safeCurrent >= safeTarget,
  };
}
