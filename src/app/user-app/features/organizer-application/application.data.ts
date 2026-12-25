import { ApplicantType } from '../../../libs/models/api.models';
import { RadioCardOption } from '../../../libs/ui/design';

/** Figma join-conditions / home-article-*: the six organizer conditions. */
export const ORGANIZER_CONDITIONS = [
  'إكمال البيانات الشخصية',
  'رفع صورة بطاقة الهوية أو أي إثبات شخصية (للتوثيق فقط)',
  'حضور فعالية واحدة على الأقل كمتطوع قبل أن يصبح منظم تجمعات',
  'تحديد خطة واضحة للتجمع (المكان، الموعد، عدد الحضور المتوقع)',
  'تقديم مرجع أو توصية (من متطوع قديم أو من إدارة المنصة)',
  'قبول المراجعة والتقييم بعد كل تجمع لضمان الاستمرارية',
] as const;

/** "نوع المنظم" segmented cards. */
export const APPLICANT_TYPES: RadioCardOption<ApplicantType>[] = [
  { value: 'individual', label: 'فرد', description: 'منظم مستقل' },
  { value: 'restaurant', label: 'مطعم', description: 'مطعم أو جهة' },
];

/** Static assets of the flow (copied from the Figma export). */
export const APPLICATION_ASSETS = {
  spark: 'assets/design/home/spark.svg',
  clock: 'assets/design/home/clock.svg',
  mail: 'assets/design/home/mail.svg',
} as const;
