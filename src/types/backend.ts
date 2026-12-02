export interface PrivacySettings {
  showCityPublicly: boolean;
  showDistrictOnItems: boolean;
  allowDirectRequestMessages: boolean;
  hidePhoneFromAllUsers: boolean; // Always true by policy, persisted explicitly
}

export interface NotificationSettings {
  newRequests: boolean;
  requestUpdates: boolean;
  supportReplies: boolean;
  reportUpdates: boolean;
  impactMilestones: boolean;
}

export interface ImpactGoals {
  monthlyBooksTarget: number;
  annualBooksTarget: number;
  monthlyPaperKgTarget: number;
  annualPaperKgTarget: number;
  monthlyEconomicTargetToman?: number;
  annualEconomicTargetToman?: number;
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  city: string;
  district: string;
  bio?: string;
  address?: string;
  phoneNumber?: string;
  phoneVerified?: boolean;
  phoneVerifiedAt?: string;
  isVerified?: boolean;
  accountPassword?: string;
  lastLoginAt?: string;
  itemsCount?: number;
  donatedCount: number;
  receivedCount: number;
  privacySettings?: PrivacySettings;
  notificationSettings?: NotificationSettings;
  impactGoals?: ImpactGoals;
  isBlocked?: boolean;
  blockedAt?: string;
  blockedReason?: string;
  isDeleted?: boolean;
  deletedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface UserPrivateDoc {
  uid: string;
  phoneNumber: string;
  phoneVerified: boolean;
  phoneVerifiedAt?: string;
  email?: string;
  address?: string;
  privacySettings: PrivacySettings;
  notificationSettings: NotificationSettings;
  impactGoals: ImpactGoals;
  updatedAt: string;
}

export interface DailyVisitPoint {
  date: string; // YYYY-MM-DD or Jalali string
  dayLabel: string; // e.g. "شنبه ۲۳"
  visits: number;
}

export interface SiteAnalyticsDoc {
  id: string;
  totalVisits: number;
  todayVisits: number;
  monthVisits: number;
  lastVisitDate: string;
  lastVisitMonth: string;
  dailyVisits: DailyVisitPoint[];
  updatedAt: string;
}

export interface OnlineSessionDoc {
  id: string;
  lastActive: string;
  date: string;
  userId?: string;
  city?: string;
}

export type ItemCondition = 'سالم' | 'کاملاً نو' | 'در حد نو' | 'نیازمند تعمیر';
export type DeliveryMethod = 'pickup' | 'courier' | 'any';
export type ItemStatus =
  | 'available'
  | 'pending'
  | 'reserved'
  | 'given'
  | 'inactive'
  | 'expired'
  | 'rejected';

export interface GiveawayItemDoc {
  id: string;
  title: string;
  description: string;
  category: string;
  categoryLabel: string;
  condition: ItemCondition;
  city: string;
  district: string;
  location: string;
  pickupAddress?: string;
  deliveryMethod: DeliveryMethod;
  deliveryLabel: string;
  urgentPickup?: boolean;
  imageUrl: string;
  images?: string[];
  donorId: string;
  donorName: string;
  donorBadge?: string;
  donorJoined?: string;
  donorDonatedCount?: number;
  donorResponseTime?: string;
  donorRating?: string;
  viewsCount: number;
  requestsCount: number;
  status: ItemStatus;
  bookCount?: number;
  estimatedWeightKg?: number;
  isPaperRecycling?: boolean;
  rejectionReason?: string;
  expiresAt?: string;
  deactivatedAt?: string;
  specs?: { label: string; value: string }[];
  createdAt: string;
  updatedAt?: string;
}

export type RequestStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'rejected'
  | 'cancelled'
  | 'completed';

export interface ItemRequestDoc {
  id: string;
  itemId: string;
  itemTitle: string;
  itemImageUrl?: string;
  itemCategory?: string;
  itemCity?: string;
  itemDistrict?: string;
  requesterId: string;
  requesterName: string;
  donorId: string;
  donorName: string;
  message: string;
  pickupOption?: DeliveryMethod;
  status: RequestStatus;
  createdAt: string;
  updatedAt?: string;
  completedAt?: string;
}

export type NotificationType =
  | 'new_request'
  | 'request_accepted'
  | 'request_declined'
  | 'request_completed'
  | 'item_comment'
  | 'support_reply'
  | 'report_update'
  | 'impact_verified';

export interface NotificationDoc {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  itemId?: string;
  requestId?: string;
  read: boolean;
  createdAt: string;
}

export interface SavedItemDoc {
  id: string; // `${userId}_${itemId}`
  userId: string;
  itemId: string;
  itemTitle: string;
  itemImageUrl: string;
  itemCategory: string;
  itemCategoryLabel?: string;
  itemCondition?: string;
  itemCity: string;
  itemDistrict: string;
  itemStatus?: ItemStatus;
  donorName: string;
  savedAt: string;
}

export interface RecentlyViewedDoc {
  id: string; // `${userId}_${itemId}`
  userId: string;
  itemId: string;
  itemTitle: string;
  itemImageUrl: string;
  itemCategory: string;
  itemCategoryLabel?: string;
  itemCity: string;
  itemDistrict: string;
  itemStatus?: ItemStatus;
  donorName: string;
  viewedAt: string;
  viewCount: number;
}

export type ReportCategory =
  | 'payment_demand'
  | 'fake_listing'
  | 'unavailable_item'
  | 'inappropriate_content'
  | 'user_behavior'
  | 'other';

export type ReportStatus = 'submitted' | 'under_review' | 'resolved' | 'dismissed';

export interface UserReportDoc {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'item' | 'user';
  targetId: string;
  targetTitle: string;
  targetOwnerName?: string;
  category: ReportCategory;
  categoryLabel: string;
  reason: string;
  details?: string;
  status: ReportStatus;
  adminResponse?: string;
  resolutionSummary?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export type SupportCategory =
  | 'account'
  | 'listing'
  | 'request_delivery'
  | 'impact_stats'
  | 'safety_report'
  | 'suggestion'
  | 'other';

export type SupportTicketStatus =
  | 'open'
  | 'in_progress'
  | 'waiting_user'
  | 'resolved'
  | 'closed';

export interface SupportMessageDoc {
  id: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicketDoc {
  id: string;
  userId: string;
  userName: string;
  category: SupportCategory;
  categoryLabel: string;
  subject: string;
  description: string;
  relatedItemId?: string;
  relatedItemTitle?: string;
  status: SupportTicketStatus;
  messages: SupportMessageDoc[];
  adminResolution?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type EnvironmentalLogType = 'book_donation' | 'paper_recycling';
export type EnvironmentalLogStatus = 'pending_verification' | 'verified' | 'rejected';

export interface EnvironmentalLogDoc {
  id: string;
  userId: string;
  userName: string;
  type: EnvironmentalLogType;
  title: string;
  description?: string;
  relatedItemId?: string;
  booksCount: number;
  actualWeightKg?: number;
  estimatedWeightKg: number;
  isWeightEstimated: boolean;
  status: EnvironmentalLogStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  contributionDate: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ImpactConfigDoc {
  id: string; // 'global'
  categoryEconomicAverages: Record<string, number>; // Toman per transferred item
  categoryLabels?: Record<string, string>;
  defaultBookWeightKg: number;
  defaultPaperBundleWeightKg: number;
  communityTotalItemsTransferred?: number;
  communityTotalPaperKg?: number;
  updatedBy?: string;
  updatedAt: string;
}

export interface CategoryDoc {
  id: string;
  label: string;
  icon: string;
  sortOrder: number;
  itemCount?: number;
}

export interface LocationDoc {
  id: string;
  cityName: string;
  districts: string[];
}
