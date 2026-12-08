/**
 * Public Reports is only for staff. Regular users (role USER) and guests do
 * not see the menu, and the pages redirect them away.
 */
export const PUBLIC_REPORTS_ROLES = ['ADMIN', 'PSYCHOLOGIST'];

export const canViewPublicReports = (role: string | null | undefined) =>
  !!role && PUBLIC_REPORTS_ROLES.includes(role);
