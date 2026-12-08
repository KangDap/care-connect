import { canViewPublicReports } from '@/lib/auth/public-reports-access';
import { describe, expect, it } from 'vitest';

describe('canViewPublicReports', () => {
  it('allows admins and psychologists', () => {
    expect(canViewPublicReports('ADMIN')).toBe(true);
    expect(canViewPublicReports('PSYCHOLOGIST')).toBe(true);
  });

  it('blocks regular users and guests', () => {
    expect(canViewPublicReports('USER')).toBe(false);
    expect(canViewPublicReports(undefined)).toBe(false);
    expect(canViewPublicReports(null)).toBe(false);
    expect(canViewPublicReports('')).toBe(false);
  });
});
