'use server';

import { requireUser } from '@luminol/auth';
import { localizeHref } from '@luminol/localization';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getPortalRequestLocale } from '../../lib/request-locale';
import {
  studentEnquiryInput,
  getStudentRequestSubject,
  studentEnquiryId,
  studentEnquiryRetryQuery,
} from '../../lib/student-enquiry';
import { saveStudentEnquiry } from '../../lib/student-enquiry.server';

export async function submitStudentEnquiry(formData: FormData) {
  const user = await requireUser();
  const locale = await getPortalRequestLocale();
  const parsed = studentEnquiryInput.safeParse({
    slug: formData.get('slug'),
    operationId: formData.get('operationId'),
    consent: formData.get('consent') === 'yes',
  });
  const base = localizeHref(locale, '/requests');
  if (
    !parsed.success ||
    !user.roles.some(({ role }) => role.key === 'student') ||
    !getStudentRequestSubject(parsed.data.slug, locale)
  )
    redirect(base + '?result=invalid');
  let result;
  try {
    result = await saveStudentEnquiry(user, parsed.data, locale);
  } catch {
    result = 'unavailable';
  }
  revalidatePath('/requests');
  redirect(
    base +
      '?' +
      studentEnquiryRetryQuery(parsed.data, result) +
      (result === 'saved'
        ? '&receipt=' + studentEnquiryId(user.id, parsed.data)
        : ''),
  );
}
