import { HttpErrorResponse } from '@angular/common/http';

/** Error shape every component receives from the HTTP layer (see error.interceptor.ts). */
export interface AppError {
  status: number;
  message: string;      // Arabic, safe to show
  serverMessage: string; // original backend message (English)
  code?: string;
}

/** Backend messages (English) → Arabic. Matched by "starts with", case-insensitive. */
const MESSAGE_MAP: [string, string][] = [
  ['Invalid email or password', 'البريد الإلكتروني أو كلمة المرور غير صحيحة'],
  ['Email already in use', 'هذا البريد الإلكتروني مسجل بالفعل'],
  ['Kitchen with this email already exists', 'يوجد مطبخ مسجل بهذا البريد الإلكتروني'],
  ['This account uses', 'هذا الحساب مسجل عبر جوجل/فيسبوك، استخدم نفس طريقة الدخول'],
  ['Kitchen account is deactivated', 'تم إيقاف حساب المطبخ، يرجى التواصل مع الإدارة'],
  ['Reset link is invalid or has expired', 'رابط إعادة التعيين غير صالح أو انتهت صلاحيته'],
  ['Password must', 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حرف كبير وحرف صغير ورقم'],
  ['Invalid password format', 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حرف كبير وحرف صغير ورقم'],
  ['User already registered for this meetup', 'أنت مسجل بالفعل في هذا التجمع'],
  ['Meetup is full or you are already registered', 'التجمع مكتمل أو أنك مسجل بالفعل'],
  ['This meetup is already full', 'اكتمل عدد المتطوعين في هذا التجمع'],
  ['Cannot register for past meetups', 'لا يمكن التسجيل في تجمع انتهى موعده'],
  ['User is not registered for this meetup', 'أنت غير مسجل في هذا التجمع'],
  ['You can only manage your own meetups', 'يمكنك إدارة التجمعات الخاصة بك فقط'],
  ['Kitchen not found or not accepting orders', 'هذا المطبخ لا يستقبل طلبات حالياً'],
  ['All meals in an order must come from the same kitchen', 'يجب أن تكون كل الوجبات من نفس المطبخ'],
  ['Cannot cancel order with status', 'لا يمكن إلغاء الطلب في هذه المرحلة'],
  ['Cannot change order from', 'لا يمكن تغيير حالة الطلب بهذا الشكل'],
  ['You can confirm delivery only after picking up', 'يمكنك تأكيد التوزيع بعد استلام الطلب فقط'],
  ['Only normal users can receive trust marks', 'علامات الثقة تُمنح للمتطوعين الجدد فقط'],
  ['Invalid phone number format', 'رقم الهاتف غير صحيح'],
  ['File too large', 'حجم الملف كبير جداً'],
  ['File type not allowed', 'نوع الملف غير مسموح'],
  ['Too many', 'محاولات كثيرة، حاول مرة أخرى بعد قليل'],
  ['Meetup not found', 'التجمع غير موجود'],
  ['Meal not found', 'الوجبة غير موجودة'],
  ['Kitchen not found', 'المطبخ غير موجود'],
  ['Order not found', 'الطلب غير موجود'],
  ['Blog not found', 'المقال غير موجود'],
  ['User not found', 'المستخدم غير موجود'],
];

const STATUS_MAP: Record<number, string> = {
  0: 'تعذر الاتصال بالخادم، تحقق من الإنترنت',
  400: 'يوجد خطأ في البيانات المدخلة',
  401: 'يجب تسجيل الدخول أولاً',
  403: 'ليس لديك صلاحية للقيام بذلك',
  404: 'البيانات غير موجودة',
  409: 'هذه البيانات موجودة بالفعل',
  413: 'حجم الملف كبير جداً',
  415: 'نوع الملف غير مسموح',
  429: 'محاولات كثيرة، حاول مرة أخرى بعد قليل',
  500: 'حدث خطأ في الخادم، حاول لاحقاً',
  503: 'الخدمة غير متاحة حالياً',
};

export function translateServerMessage(message: string | undefined | null): string | null {
  if (!message) return null;
  const lower = message.toLowerCase();
  const hit = MESSAGE_MAP.find(([en]) => lower.startsWith(en.toLowerCase()));
  return hit ? hit[1] : null;
}

export function toAppError(error: unknown): AppError {
  if (error && typeof error === 'object' && 'serverMessage' in error) return error as AppError;
  if (error instanceof HttpErrorResponse) {
    const body = error.error;
    const serverMessage = typeof body === 'string' ? body : body?.message ?? '';
    const status = navigator.onLine ? error.status : 0;
    return {
      status,
      serverMessage,
      code: body?.code,
      message: translateServerMessage(serverMessage) ?? STATUS_MAP[status] ?? 'حدث خطأ غير متوقع، حاول مرة أخرى',
    };
  }
  return { status: -1, serverMessage: String(error), message: 'حدث خطأ غير متوقع، حاول مرة أخرى' };
}
