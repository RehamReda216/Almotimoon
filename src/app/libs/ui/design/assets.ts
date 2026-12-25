/** Shared design assets copied from the Figma export (hash mapping in figma-exports/FOUNDATION.md). */
export const DS_ASSETS = {
  logo: 'assets/design/brand/logo.png', // MOTIMOON logo (image 8f96f752fc…), trimmed to its content
  heartLogo: 'assets/design/brand/heart-logo.svg', // round heart mark used with the text logo on tablet/mobile
  social: {
    facebook: 'assets/design/social/facebook.png',
    whatsapp: 'assets/design/social/whatsapp.png',
    twitter: 'assets/design/social/twitter.png',
  },
  stats: {
    meals: 'assets/design/stats/meals.png', // الوجبات المشاركة
    partners: 'assets/design/stats/partners.png', // الشركاء المباركون
    delivery: 'assets/design/stats/delivery.png', // ملائكة التوصيل
  },
  illustrations: {
    heartHands: 'assets/design/illustrations/heart-hands.svg', // auth screens (login / signup / OTP)
    charityBox: 'assets/design/illustrations/charity-box.png', // 3D box with heart (next meetup card, empty states)
    volunteerHands: 'assets/design/illustrations/volunteer-hands.png', // 3D hands with hearts
  },
  placeholders: {
    avatar: 'assets/design/placeholders/avatar-sample.jpg',
    avatar2: 'assets/design/placeholders/avatar-sample-2.jpg',
    meetup1: 'assets/design/placeholders/meetup-1.jpg',
    meetup2: 'assets/design/placeholders/meetup-2.jpg',
    meetup3: 'assets/design/placeholders/meetup-3.jpg',
    meetup4: 'assets/design/placeholders/meetup-4.jpg',
  },
} as const;

/** Default image when a meetup has no cover. */
export const MEETUP_FALLBACK_IMAGE = DS_ASSETS.placeholders.meetup2;

/** Main site navigation (header + footer). */
export const SITE_NAV = [
  { label: 'الرئيسية', path: '/home', exact: true },
  { label: 'التجمعات', path: '/meetups', exact: false },
  { label: 'الوجبات', path: '/meals', exact: false },
  { label: 'المدونة', path: '/blogs', exact: false },
] as const;

export const SITE_SLOGAN = 'خدمة بسيطة ..... اجر عظيم';
export const QURAN_VERSE = 'وَيُطْعِمُونَ الطَّعَامَ عَلَىٰ حُبِّهِ مِسْكِينًا وَيَتِيمًا وَأَسِيرًا';
