/** Shapes returned by the Al-Mutimoon API (see backend controllers/controller.js). */

export interface Pagination {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next_page: boolean;
  has_prev_page: boolean;
}

export interface ApiResponse<T> {
  status_code: number;
  message: string;
  data: T;
  has_pagination: boolean;
  pagination_data?: Pagination;
}

export interface Paged<T> {
  items: T[];
  pagination: Pagination | null;
}

export interface PageQuery {
  page?: number;
  /** legacy page size param (still accepted by the backend) */
  per_page?: number;
  /** redesign contract page size param */
  limit?: number;
  [key: string]: string | number | boolean | undefined;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface OrderStats {
  total_orders: number;
  completed_orders: number;
  active_orders: number;
  cancelled_orders: number;
  meals_delivered: number;
  by_status: Partial<Record<OrderStatus, number>>;
}

export interface MediaRef {
  _id?: string;
  mediaId?: string | null;
  type?: 'image' | 'video' | 'document' | string;
  url: string;
}

export type Role = 'normal' | 'verified' | 'campaignOwner' | 'admin' | 'contentCreator';
export const ROLES: Role[] = ['normal', 'verified', 'campaignOwner', 'admin', 'contentCreator'];

export interface User {
  _id: string;
  name: string;
  email: string;
  phone_number?: string;
  address?: string;
  location?: { latitude?: number; longitude?: number; city?: string; country?: string };
  role: Role;
  trustMarks: number;
  provider: 'local' | 'google' | 'facebook';
  profilePicture?: MediaRef;
  ID_document?: MediaRef[];
  registeredMeetups?: string[];
  createdAt?: string;
  // ── redesign additions (API_CONTRACT §1/§3) ──
  email_verified?: boolean;
  referral_source?: ReferralSource | null;
  /** Arabic governorate name */
  governorate?: string;
  /** job title, e.g. "مسؤول توزيع ميداني" */
  title?: string;
  national_id?: string;
  account_status?: AccountStatus;
  impact_points?: number;
  organizer_note?: string;
  last_active_at?: string;
  /** GET /users/profile only */
  stats?: ProfileStats;
}

export type ReferralSource = 'facebook' | 'instagram' | 'friend' | 'other';
export type AccountStatus = 'active' | 'suspended' | 'blacklisted';

export interface ProfileStats {
  impact_points: number;
  beneficiaries: number;
  upcoming_count: number;
  upcoming_this_week: number;
  attended_count: number;
  volunteer_hours: number;
  rank: number | null;
}

export interface KitchenLocation {
  address?: string;
  city?: string;
  country?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface Kitchen {
  _id: string;
  email?: string;
  name_ar?: string;
  name_en?: string;
  description_ar?: string;
  description_en?: string;
  profilePicture?: MediaRef;
  coverImage?: MediaRef;
  phone_number?: string;
  manager_name?: string;
  location?: KitchenLocation;
  rating?: number;
  total_orders?: number;
  is_active?: boolean;
  approval_status?: ApprovalStatus;
  rejection_reason?: string;
  approved_at?: string;
  meals?: Meal[] | string[];
  createdAt?: string;
}

export interface Meal {
  _id: string;
  kitchen_id: string | Kitchen;
  name_ar?: string;
  name_en?: string;
  description_ar?: string;
  description_en?: string;
  price: number;
  prepartion_time?: number; // minutes (backend field name is misspelled)
  min_number_of_servings?: number;
  max_number_of_servings?: number;
  attachments?: MediaRef[];
  categories?: string[];
  is_available?: boolean;
  stock_quantity?: number | null;
  rating?: number;
  createdAt?: string;
}

export type OrderStatus = 'pending' | 'accepted' | 'preparing' | 'ready' | 'picked_up' | 'completed' | 'cancelled';

export interface OrderItem {
  _id?: string;
  meal_id: string | Meal;
  quantity: number;
  price: number;
  subtotal: number;
}

export interface Order {
  _id: string;
  volunteer_id: string | Pick<User, '_id' | 'name' | 'email' | 'phone_number'>;
  kitchen_id: string | Kitchen;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total_price: number;
  status: OrderStatus;
  special_instructions?: string;
  estimated_ready_time?: string;
  actual_pickup_time?: string;
  completed_at?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Meetup {
  _id: string;
  title_ar?: string;
  title_en?: string;
  description_ar?: string;
  description_en?: string;
  date: string;
  hijri_date?: string;
  location_ar?: string;
  location_en?: string;
  country_ar?: string;
  country_en?: string;
  city_ar?: string;
  city_en?: string;
  latitude?: number;
  longitude?: number;
  owner?: string | MeetupOwner | null;
  /** null = open meetup ("مفتوح بدون حد أقصى") */
  number_of_needed_attendees?: number | null;
  number_of_needed_funds?: number;
  number_of_attendees?: number;
  attachments?: MediaRef[];
  // ── redesign additions (API_CONTRACT §2) ──
  governorate?: string;
  /** نقطة التلاقي */
  meeting_point?: string;
  google_maps_url?: string;
  end_date?: string | null;
  target_meals?: number | null;
  beneficiaries_count?: number | null;
  status?: MeetupStatus;
  registration_open?: boolean;
  requires_approval?: boolean;
  attendance_taken?: boolean;
  /** computed by the API */
  state?: MeetupState;
  /** null = open meetup (no limit) */
  remaining_spots?: number | null;
  rating_avg?: number | null;
  reviews_count?: number;
  my_registration?: MyRegistration | null;
  /** true when the signed-in user organizes this meetup (owners cannot join their own meetup) */
  is_owner?: boolean;
  /** owner only: join requests waiting for approval */
  pending_count?: number;
  /** GET /users/me/meetups past list only */
  my_review?: Pick<Review, '_id' | 'rating' | 'comment' | 'status' | 'createdAt'> | null;
  createdAt?: string;
  updatedAt?: string;
}

export type MeetupStatus = 'scheduled' | 'completed' | 'cancelled';
export type MeetupState = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type AttendanceStatus = 'pending' | 'present' | 'absent';

export interface MeetupOwner {
  _id: string;
  name: string;
  phone_number?: string;
  profilePicture?: MediaRef;
  role?: Role;
}

export interface MyRegistration {
  status: RegistrationStatus;
  task?: string;
  attendance?: AttendanceStatus;
}

/** Query for GET /meetups (contract §2). */
export interface MeetupQuery extends PageQuery {
  governorate?: string;
  /** comma separated MeetupState list */
  state?: string;
  scope?: 'mine' | 'others';
  q?: string;
  sort?: 'newest' | 'oldest' | 'date_asc';
  from?: string;
  to?: string;
  /** legacy */
  when?: 'upcoming' | 'past' | '';
  city?: string;
}

export interface RegistrationUser {
  _id: string;
  name: string;
  phone_number?: string;
  /** AS BUILT: organizer lists send both phone and phone_number */
  phone?: string;
  email?: string;
  governorate?: string;
  impact_points?: number;
  profilePicture?: MediaRef;
}

export interface Registration {
  _id: string;
  meetup: string | Meetup;
  user: RegistrationUser | string;
  status: RegistrationStatus;
  task?: string;
  attendance: AttendanceStatus;
  points_awarded?: boolean;
  /** organizer's trust mark (commitment and good conduct) for a present volunteer */
  trust_mark?: boolean;
  /** the mark was already added to the volunteer's account (cannot be taken back) */
  trust_mark_awarded?: boolean;
  cancel_reason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MyMeetups {
  upcoming: Meetup[];
  past: Meetup[];
}

export type ReviewStatus = 'pending' | 'published' | 'rejected' | 'hidden';

export interface Review {
  _id: string;
  meetup?: string | Pick<Meetup, '_id' | 'title_ar' | 'title_en' | 'date'>;
  user?: { _id: string; name: string; profilePicture?: MediaRef } | string;
  rating: number;
  comment?: string;
  status: ReviewStatus;
  createdAt: string;
  updatedAt?: string;
}

export type FeedbackType = 'suggestion' | 'complaint' | 'problem';
export type FeedbackStatus = 'new' | 'in_progress' | 'resolved';

export interface Feedback {
  _id: string;
  user?: Pick<User, '_id' | 'name' | 'email' | 'phone_number' | 'profilePicture'> | string;
  type: FeedbackType;
  message: string;
  meetup?: Pick<Meetup, '_id' | 'title_ar' | 'title_en' | 'date'> | string | null;
  against_user?: Pick<User, '_id' | 'name'> | string | null;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt?: string;
}

export type ApplicantType = 'individual' | 'restaurant';
export type ApplicationStatus = 'pending' | 'interview_scheduled' | 'approved' | 'rejected';

export interface OrganizerApplication {
  _id: string;
  user?: Pick<User, '_id' | 'name' | 'email' | 'phone_number' | 'profilePicture'> | string;
  applicant_type: ApplicantType;
  name: string;
  phone: string;
  governorate: string;
  address?: string;
  status: ApplicationStatus;
  /** e.g. "GR-2048" */
  reference: string;
  interview?: { date?: string; meet_link?: string } | null;
  admin_note?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface OrganizerApplicationPayload {
  applicant_type: ApplicantType;
  name: string;
  phone: string;
  governorate: string;
  address?: string;
}

export type ApplicationAction =
  | { action: 'schedule'; interview: { date: string; meet_link: string } }
  | { action: 'approve' }
  | { action: 'reject'; admin_note?: string };

export interface OrganizerStats {
  completed_meetups: number;
  volunteers_count: number;
  active_meetups: number;
  meetups_this_week: number;
}

export interface OrganizerVolunteer {
  _id: string;
  name: string;
  phone_number?: string;
  email?: string;
  governorate?: string;
  account_status: AccountStatus;
  impact_points: number;
  completed_tasks: number;
  last_task?: string | null;
  organizer_note?: string;
  profilePicture?: MediaRef;
  last_attendance?: AttendanceStatus | string | null;
}

export interface OrganizerVolunteerQuery extends PageQuery {
  q?: string;
  governorate?: string;
  sort?: 'points' | 'participation';
  meetup?: string;
}

export interface LeaderboardEntry {
  _id: string;
  name: string;
  title?: string;
  profilePicture?: MediaRef;
  impact_points: number;
  rank: number;
  account_status?: AccountStatus;
}

export interface SiteSettings {
  volunteer_guide?: string;
  whatsapp_url?: string;
  support_email?: string;
  support_phone?: string;
}

export interface AppNotification {
  _id: string;
  user?: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationsPage extends Paged<AppNotification> {
  unread_count: number;
}

export interface Governorate {
  ar: string;
  en: string;
}

/** Contract §1 responses */
export interface RegisterResult {
  email: string;
  verification_required: boolean;
  resend_in: number;
}
export interface Session extends Tokens {
  user: User;
}

/** POST /meetups/:id/complete */
export type CompletedMeetup = Meetup & { points_awarded: number };

// ── Admin dashboard (§10) ──
export interface DeltaValue {
  value: number;
  delta_pct: number | null;
}

export interface AdminDashboard {
  cards: { volunteers: DeltaValue; completed_meetups: DeltaValue; organizers: DeltaValue; attendees: DeltaValue };
  new_volunteers_this_month: number;
  new_volunteers_delta_pct: number | null;
  distribution: { active: number; inactive: number; blacklisted: number };
  referral_sources: { source: ReferralSource | string; count: number; pct: number }[];
  recent_meetups: (Meetup & { owner_name?: string; attendees_count?: number })[];
}

export type GrowthPeriod = 'weekly' | 'monthly' | 'yearly';
export interface AdminGrowth {
  labels: string[];
  /** ISO dates matching labels (AS BUILT) */
  keys?: string[];
  values: number[];
  total: number;
  delta_pct: number | null;
}

export interface AdminVolunteer extends User {
  rank?: number;
  /** AS BUILT: activity bucket (active / inactive / blacklisted) */
  activity?: string;
}

export interface AdminVolunteerDetail extends AdminVolunteer {
  feedback_filed?: Feedback[];
  feedback_against?: Feedback[];
  registrations_count?: number;
  attended_count?: number;
  [key: string]: unknown;
}

export interface AdminOrganizer {
  _id: string;
  name: string;
  title?: string;
  phone_number?: string;
  email?: string;
  meetups_count: number;
  account_status: AccountStatus;
  profilePicture?: MediaRef;
}

export interface AdminMeetupCounts {
  all: number;
  completed: number;
  ongoing: number;
  upcoming: number;
  cancelled?: number;
}

export type AdminMeetupRow = Meetup & { owner_name?: string; attendees_count?: number; lat?: number | null; lng?: number | null };

export interface AdminMeetupsPage extends Paged<AdminMeetupRow> {
  counts: AdminMeetupCounts;
}

export interface Attendee {
  _id: string;
  name: string;
  email: string;
  phone_number?: string;
  role: Role;
  profilePicture?: MediaRef;
}

export interface Blog {
  _id: string;
  /** Populated author (null for articles created before authorship tracking). */
  author?: { _id: string; name?: string; profilePicture?: MediaRef | string | null } | string | null;
  title_ar?: string;
  title_en?: string;
  content_ar?: string;
  content_en?: string;
  excerpt_ar?: string;
  excerpt_en?: string;
  categories?: string[];
  thumbnail?: MediaRef;
  attachments?: MediaRef[];
  date?: string;
  hijri_date?: string;
  link?: string;
  createdAt?: string;
}

export interface Metadata {
  meals_delivered: number;
  volunteers_count: number;
  food_suppliers_count: number;
  meetups_count: number;
}

export interface UnregistrationFeedback {
  _id: string;
  feedback: string;
  createdAt: string;
  user?: Pick<User, '_id' | 'name' | 'email' | 'role' | 'phone_number'>;
  meetup?: Pick<Meetup, '_id' | 'title_ar' | 'title_en' | 'date' | 'city_en'>;
}

export interface AdminStats {
  users: { total: number; byRole: Partial<Record<Role, number>> };
  kitchens: { total: number; byApproval: Partial<Record<ApprovalStatus, number>> };
  meals: { total: number; available: number };
  meetups: { total: number; upcoming: number };
  blogs: { total: number };
  orders: { total: number; byStatus: Partial<Record<OrderStatus, number>> };
  metadata: Metadata;
}

export interface AuthProviders {
  local: boolean;
  google: boolean;
  facebook: boolean;
}
