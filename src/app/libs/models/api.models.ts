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
  per_page?: number;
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
  owner?: string | Pick<User, '_id' | 'name' | 'profilePicture' | 'role'>;
  number_of_needed_attendees?: number;
  number_of_needed_funds?: number;
  number_of_attendees?: number;
  attachments?: MediaRef[];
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
