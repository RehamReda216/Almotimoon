import { ApprovalStatus, OrderStatus, Role } from '../models/api.models';

export const ROLE_LABELS: Record<Role, string> = {
  normal: 'متطوع',
  verified: 'متطوع موثّق',
  campaignOwner: 'منظم حملات',
  contentCreator: 'صانع محتوى',
  admin: 'مدير المنصة',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'بانتظار موافقة المطبخ',
  accepted: 'تم قبول الطلب',
  preparing: 'جاري التحضير',
  ready: 'جاهز للاستلام',
  picked_up: 'تم الاستلام',
  completed: 'تم التوزيع',
  cancelled: 'ملغي',
};

/** Button labels for the kitchen when moving an order to a status. */
export const KITCHEN_ACTION_LABELS: Record<Exclude<OrderStatus, 'pending'>, string> = {
  accepted: 'قبول الطلب',
  preparing: 'بدء التحضير',
  ready: 'الطلب جاهز',
  picked_up: 'تم استلام المتطوع',
  completed: 'تم التوزيع',
  cancelled: 'رفض / إلغاء',
};

/** Tailwind classes per order status badge. */
export const ORDER_STATUS_CLASSES: Record<OrderStatus, string> = {
  pending: 'bg-secondary-200 text-secondary-800',
  accepted: 'bg-primary-100 text-primary-800',
  preparing: 'bg-primary-200 text-primary-800',
  ready: 'bg-primary-500 text-white',
  picked_up: 'bg-primary-700 text-white',
  completed: 'bg-primary-800 text-white',
  cancelled: 'bg-red-100 text-red-700',
};

export const APPROVAL_LABELS: Record<ApprovalStatus, string> = {
  pending: 'قيد المراجعة',
  approved: 'مفعّل',
  rejected: 'مرفوض',
};

export const APPROVAL_CLASSES: Record<ApprovalStatus, string> = {
  pending: 'bg-secondary-200 text-secondary-800',
  approved: 'bg-primary-100 text-primary-800',
  rejected: 'bg-red-100 text-red-700',
};

/** Volunteers become "verified" after this many trust marks (backend MINIMUM_TRUST_SCORE). */
export const TRUST_MARKS_TO_VERIFY = 4;
