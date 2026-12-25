import { User } from '../../../../libs/models/api.models';

/** Share of the profile fields the organizer has filled (drives "من فضلك أكمل ملفك الشخصي 70%"). */
export function profileCompletion(u: User | null | undefined): number {
  if (!u) return 0;
  const checks = [
    !!u.name,
    !!u.email,
    !!u.phone_number,
    !!u.title,
    !!u.governorate,
    !!u.address,
    !!u.national_id,
    !!u.profilePicture?.url,
    (u.ID_document?.length ?? 0) > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
