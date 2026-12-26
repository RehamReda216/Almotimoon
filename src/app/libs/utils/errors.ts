import { HttpErrorResponse } from '@angular/common/http';

/** Error shape every component receives from the HTTP layer (see error.interceptor.ts). */
export interface AppError {
  status: number;
  message: string;      // Arabic, safe to show
  serverMessage: string; // original backend message (English)
  /** Machine code from `data.code` (AS BUILT contract), e.g. INVALID_CODE, EMAIL_NOT_VERIFIED. */
  code?: ApiErrorCode | string;
  /** Extra fields sent with the code: attempts_left, resend_in, email. */
  data?: { code?: string; attempts_left?: number; resend_in?: number; email?: string; [key: string]: unknown };
}

export type ApiErrorCode =
  | 'INVALID_CODE'
  | 'CODE_EXPIRED'
  | 'TOO_MANY_ATTEMPTS'
  | 'RESEND_COOLDOWN'
  | 'INVALID_RESET_TOKEN'
  | 'EMAIL_NOT_VERIFIED'
  | 'ACCOUNT_SUSPENDED';

/** Arabic messages for `data.code`. */
export const ERROR_CODE_MESSAGES: Record<ApiErrorCode, (d: AppError['data']) => string> = {
  INVALID_CODE: d =>
    d?.attempts_left !== undefined ? `رمز التحقق غير صحيح، متبقي ${d.attempts_left} محاولات` : 'رمز التحقق غير صحيح',
  CODE_EXPIRED: () => 'انتهت صلاحية رمز التحقق، اطلب رمزًا جديدًا',
  TOO_MANY_ATTEMPTS: () => 'محاولات كثيرة، اطلب رمزًا جديدًا',
  RESEND_COOLDOWN: d => (d?.resend_in ? `يمكنك إعادة الإرسال بعد ${d.resend_in} ثانية` : 'انتظر قليلًا قبل إعادة الإرسال'),
  INVALID_RESET_TOKEN: () => 'رابط إعادة التعيين غير صالح أو انتهت صلاحيته، ابدأ من جديد',
  EMAIL_NOT_VERIFIED: () => 'يجب تأكيد بريدك الإلكتروني أولاً، أرسلنا لك رمزًا جديدًا',
  ACCOUNT_SUSPENDED: () => 'تم إيقاف هذا الحساب، يرجى التواصل مع الإدارة',
};

/** Backend messages (English) → Arabic. Matched by "starts with", case-insensitive. */
const MESSAGE_MAP: [string, string][] = [
  ['Invalid email or password', 'البريد الإلكتروني أو كلمة المرور غير صحيحة'],
  ['Email already in use', 'هذا البريد الإلكتروني مسجل بالفعل'],
  ['Kitchen with this email already exists', 'يوجد مطبخ مسجل بهذا البريد الإلكتروني'],
  ['This account uses', 'هذا الحساب مسجل عبر جوجل/فيسبوك، استخدم نفس طريقة الدخول'],
  ['Kitchen account is deactivated', 'تم إيقاف حساب المطبخ، يرجى التواصل مع الإدارة'],
  ['Reset link is invalid or has expired', 'رابط إعادة التعيين غير صالح أو انتهت صلاحيته'],
  ['Password must', 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على رقم ورمز خاص'],
  ['Invalid password format', 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على رقم ورمز خاص'],
  ['User already registered for this meetup', 'أنت مسجل بالفعل في هذا التجمع'],
  ['Only verified volunteers can order meals', 'طلب الوجبات متاح للمتطوعين الموثّقين فقط. احصل على 4 علامات ثقة من التجمعات لتصبح موثّقًا'],
  ['You cannot join a meetup you organize', 'أنت منظم هذا التجمع، لا يمكنك التسجيل فيه كمتطوع'],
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
    const data = body && typeof body === 'object' && body.data && typeof body.data === 'object' ? body.data : undefined;
    const code: string | undefined = data?.code ?? body?.code;
    const byCode = code && code in ERROR_CODE_MESSAGES ? ERROR_CODE_MESSAGES[code as ApiErrorCode](data) : null;
    return {
      status,
      serverMessage,
      code,
      data,
      message: byCode ?? translateServerMessage(serverMessage) ?? STATUS_MAP[status] ?? 'حدث خطأ غير متوقع، حاول مرة أخرى',
    };
  }
  return { status: -1, serverMessage: String(error), message: 'حدث خطأ غير متوقع، حاول مرة أخرى' };
}
