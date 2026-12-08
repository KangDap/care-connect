import { GET as distributionDetailGET } from '@/app/api/dashboard/admin/donations/distributions/[id]/route';
import { GET as groupDetailGET } from '@/app/api/dashboard/admin/donations/distributions/groups/[groupId]/route';
import { GET as groupsGET } from '@/app/api/dashboard/admin/donations/distributions/groups/route';
import { GET as historyGET } from '@/app/api/dashboard/admin/donations/distributions/history/route';
import { POST as createPOST } from '@/app/api/dashboard/admin/donations/distributions/route';
import { GET as summaryGET } from '@/app/api/dashboard/admin/donations/distributions/summary/route';
import { GET as payoutGET } from '@/app/api/dashboard/admin/donations/payout-summary/route';
import { DonationDistributionService } from '@/modules/donation-distribution/donation-distribution.service';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  headers: vi.fn(),
  getSession: vi.fn(),
  userFindUnique: vi.fn(),
  repo: {
    getPlatformDonationsSum: vi.fn(),
    getReportDonationsSum: vi.fn(),
    getPlatformDistributionsSum: vi.fn(),
    getReportDistributionsSum: vi.fn(),
    getReportFinances: vi.fn(),
    findReportById: vi.fn(),
    getReportsWithActivity: vi.fn(),
    createDistributionRecord: vi.fn(),
    findDistributions: vi.fn(),
    findDistributionById: vi.fn(),
    getTargetDistributions: vi.fn(),
    getTargetDonations: vi.fn(),
    getPsychologistsList: vi.fn(),
    getCompletedConsultationsInPeriod: vi.fn(),
    getPlatformDonationsInPeriod: vi.fn(),
    getCompletedConsultationsTotalInPeriod: vi.fn(),
  },
}));

vi.mock('next/headers', () => ({
  headers: mocks.headers,
}));

vi.mock('@/lib/auth/auth', () => ({
  auth: {
    api: {
      getSession: mocks.getSession,
    },
  },
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: mocks.userFindUnique,
    },
  },
}));

// Only the database layer is mocked, so route + service + Zod schema run for real.
vi.mock(
  '@/modules/donation-distribution/donation-distribution.repositories',
  () => mocks.repo,
);

const BASE = 'http://localhost:3000/api/dashboard/admin/donations';
const repo = mocks.repo;

const sessionAs = (role: 'ADMIN' | 'USER' | 'PSYCHOLOGIST') => {
  mocks.getSession.mockResolvedValue({
    user: { id: `${role.toLowerCase()}-1`, role },
  });
};

const postRequest = (body: unknown) =>
  new Request(`${BASE}/distributions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const getRequest = (path: string) => new Request(`${BASE}${path}`);

const dbRecord = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  targetType: 'REPORT',
  reportId: 5,
  amount: 500000,
  recipient: 'Korban X',
  notes: null,
  distributedAt: new Date('2026-11-01T10:00:00.000Z'),
  createdById: 'admin-1',
  createdAt: new Date('2026-11-01T10:05:00.000Z'),
  report: { id: 5, title: 'Laporan A', category: 'PHYSICAL' },
  createdBy: { id: 'admin-1', name: 'Admin', email: 'admin@mail.com' },
  ...overrides,
});

const validReportInput = {
  targetType: 'REPORT',
  reportId: 5,
  amount: 500000,
  recipient: 'Korban X',
};

const validPlatformInput = {
  targetType: 'PLATFORM',
  amount: 250000,
  recipient: 'Server Provider',
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
  mocks.headers.mockResolvedValue(new Headers());
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

const endpoints: [string, () => Promise<Response>][] = [
  ['GET /distributions/summary', () => summaryGET()],
  [
    'GET /distributions/groups',
    () => groupsGET(getRequest('/distributions/groups')),
  ],
  [
    'GET /distributions/groups/[groupId]',
    () =>
      groupDetailGET(getRequest('/distributions/groups/platform'), {
        params: Promise.resolve({ groupId: 'platform' }),
      }),
  ],
  [
    'GET /distributions/history',
    () => historyGET(getRequest('/distributions/history')),
  ],
  ['POST /distributions', () => createPOST(postRequest(validReportInput))],
  [
    'GET /distributions/[id]',
    () =>
      distributionDetailGET(getRequest('/distributions/1'), {
        params: Promise.resolve({ id: '1' }),
      }),
  ],
  ['GET /payout-summary', () => payoutGET(getRequest('/payout-summary'))],
];

describe('Donation distribution access control', { tags: ['backend'] }, () => {
  it('Donation distribution access control', async () => {
    // '%s returns 401 when not logged in' (setiap baris data)
    for (const [rowIndex, row] of endpoints.entries()) {
      if (rowIndex > 0) {
        await (async () => {
          vi.restoreAllMocks();
        })();
        vi.clearAllMocks();
        await (async () => {
          vi.clearAllMocks();
          vi.restoreAllMocks();
          mocks.headers.mockResolvedValue(new Headers());
          vi.spyOn(console, 'error').mockImplementation(() => {});
        })();
      }
      await (async (_name, call) => {
        mocks.getSession.mockResolvedValue(null);

        const res = await call();
        const body = await res.json();

        expect(res.status).toBe(401);
        expect(body.error.code).toBe('UNAUTHORIZED');
      })(...(Array.isArray(row) ? row : [row]));
    }

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    // '%s returns 403 for USER role' (setiap baris data)
    for (const [rowIndex, row] of endpoints.entries()) {
      if (rowIndex > 0) {
        await (async () => {
          vi.restoreAllMocks();
        })();
        vi.clearAllMocks();
        await (async () => {
          vi.clearAllMocks();
          vi.restoreAllMocks();
          mocks.headers.mockResolvedValue(new Headers());
          vi.spyOn(console, 'error').mockImplementation(() => {});
        })();
      }
      await (async (_name, call) => {
        sessionAs('USER');

        const res = await call();
        const body = await res.json();

        expect(res.status).toBe(403);
        expect(body.error).toMatchObject({
          code: 'FORBIDDEN',
          message: 'Access denied. Admin role required.',
        });
      })(...(Array.isArray(row) ? row : [row]));
    }

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    // '%s returns 403 for PSYCHOLOGIST role' (setiap baris data)
    for (const [rowIndex, row] of endpoints.entries()) {
      if (rowIndex > 0) {
        await (async () => {
          vi.restoreAllMocks();
        })();
        vi.clearAllMocks();
        await (async () => {
          vi.clearAllMocks();
          vi.restoreAllMocks();
          mocks.headers.mockResolvedValue(new Headers());
          vi.spyOn(console, 'error').mockImplementation(() => {});
        })();
      }
      await (async (_name, call) => {
        sessionAs('PSYCHOLOGIST');

        const res = await call();

        expect(res.status).toBe(403);
      })(...(Array.isArray(row) ? row : [row]));
    }

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    // 'falls back to the database role when the session has no role'
    await (async () => {
      mocks.getSession.mockResolvedValue({ user: { id: 'user-9' } });
      mocks.userFindUnique.mockResolvedValue({ role: 'USER' });

      const res = await summaryGET();

      expect(res.status).toBe(403);
      expect(mocks.userFindUnique).toHaveBeenCalledWith({
        where: { id: 'user-9' },
        select: { role: true },
      });
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    // 'never writes a distribution when a non-admin calls POST'
    await (async () => {
      sessionAs('USER');

      await createPOST(postRequest(validReportInput));

      expect(repo.findReportById).not.toHaveBeenCalled();
      expect(repo.createDistributionRecord).not.toHaveBeenCalled();
    })();
  });
});

describe(
  'POST /distributions – input validation',
  { tags: ['backend'] },
  () => {
    beforeEach(() => sessionAs('ADMIN'));

    it('POST /distributions – input validation', async () => {
      // 'returns 400 for %s' (setiap baris data)
      for (const [rowIndex, row] of [
        [
          'empty recipient',
          { ...validPlatformInput, recipient: '' },
          'recipient is required',
        ],
        [
          'recipient longer than 255 characters',
          { ...validPlatformInput, recipient: 'a'.repeat(256) },
          'recipient is too long',
        ],
        [
          'unknown targetType',
          { ...validPlatformInput, targetType: 'OTHER' },
          'targetType must be PLATFORM or REPORT',
        ],
        [
          'REPORT without reportId',
          { targetType: 'REPORT', amount: 100000, recipient: 'Korban A' },
          'reportId is required when targetType is REPORT',
        ],
        [
          'zero amount',
          { ...validPlatformInput, amount: 0 },
          'amount must be a positive number',
        ],
        [
          'negative amount',
          { ...validPlatformInput, amount: -50000 },
          'amount must be a positive number',
        ],
        [
          'amount above Rp 1.000.000.000',
          { ...validPlatformInput, amount: 1_000_000_001 },
          'amount is too large',
        ],
      ].entries()) {
        if (rowIndex > 0) {
          await (async () => {
            vi.restoreAllMocks();
          })();
          vi.clearAllMocks();
          await (async () => {
            vi.clearAllMocks();
            vi.restoreAllMocks();
            mocks.headers.mockResolvedValue(new Headers());
            vi.spyOn(console, 'error').mockImplementation(() => {});
          })();
          await (async () => sessionAs('ADMIN'))();
        }
        await (async (_label, payload, expectedMessage) => {
          const res = await createPOST(postRequest(payload));
          const body = await res.json();

          expect(res.status).toBe(400);
          expect(body.success).toBe(false);
          expect(body.error.code).toBe('BAD_REQUEST');
          expect(body.error.message).toContain(expectedMessage);
          expect(repo.createDistributionRecord).not.toHaveBeenCalled();
        })(...(Array.isArray(row) ? row : [row]));
      }

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.restoreAllMocks();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
        vi.spyOn(console, 'error').mockImplementation(() => {});
      })();
      await (async () => sessionAs('ADMIN'))();
      // 'returns 400 when amount is not a number'
      await (async () => {
        const res = await createPOST(
          postRequest({ ...validPlatformInput, amount: 'lima ratus ribu' }),
        );

        expect(res.status).toBe(400);
        expect(repo.createDistributionRecord).not.toHaveBeenCalled();
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.restoreAllMocks();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
        vi.spyOn(console, 'error').mockImplementation(() => {});
      })();
      await (async () => sessionAs('ADMIN'))();
      // 'accepts amount sent as a numeric string'
      await (async () => {
        repo.getPlatformDonationsSum.mockResolvedValue({ amount: 1_000_000 });
        repo.getPlatformDistributionsSum.mockResolvedValue({ amount: 0 });
        repo.createDistributionRecord.mockResolvedValue(
          dbRecord({ targetType: 'PLATFORM', reportId: null, amount: 250000 }),
        );

        const res = await createPOST(
          postRequest({ ...validPlatformInput, amount: '250000' }),
        );

        expect(res.status).toBe(200);
        expect(repo.createDistributionRecord).toHaveBeenCalledWith(
          expect.objectContaining({ amount: 250000 }),
        );
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.restoreAllMocks();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
        vi.spyOn(console, 'error').mockImplementation(() => {});
      })();
      await (async () => sessionAs('ADMIN'))();
      // 'KNOWN ISSUE: returns 500 instead of 400 for a malformed JSON body'
      await (async () => {
        const res = await createPOST(postRequest('{ bukan json'));
        const body = await res.json();

        expect(res.status).toBe(500);
        expect(body.error.code).toBe('INTERNAL_SERVER_ERROR');
        expect(repo.createDistributionRecord).not.toHaveBeenCalled();
      })();
    });
  },
);

describe('POST /distributions – balance rules', { tags: ['backend'] }, () => {
  beforeEach(() => sessionAs('ADMIN'));

  it('POST /distributions – balance rules', async () => {
    // 'creates a REPORT distribution and records the admin who made it'
    await (async () => {
      repo.findReportById.mockResolvedValue({ id: 5 });
      repo.getReportFinances.mockResolvedValue({ remainingBalance: 1_000_000 });
      repo.createDistributionRecord.mockResolvedValue(dbRecord());

      const res = await createPOST(postRequest(validReportInput));
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(repo.createDistributionRecord).toHaveBeenCalledWith(
        expect.objectContaining({
          ...validReportInput,
          createdById: 'admin-1',
        }),
      );
      expect(body.data).toMatchObject({
        id: 1,
        amount: 500000,
        createdById: 'admin-1',
        distributedAt: '2026-11-01T10:00:00.000Z',
      });
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'allows distributing exactly the remaining report balance'
    await (async () => {
      repo.findReportById.mockResolvedValue({ id: 5 });
      repo.getReportFinances.mockResolvedValue({ remainingBalance: 500000 });
      repo.createDistributionRecord.mockResolvedValue(dbRecord());

      const res = await createPOST(postRequest(validReportInput));

      expect(res.status).toBe(200);
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 404 when the report does not exist'
    await (async () => {
      repo.findReportById.mockResolvedValue(null);

      const res = await createPOST(postRequest(validReportInput));
      const body = await res.json();

      expect(res.status).toBe(404);
      expect(body.error.message).toBe('Report not found');
      expect(repo.createDistributionRecord).not.toHaveBeenCalled();
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 422 when the report has no donation balance'
    await (async () => {
      repo.findReportById.mockResolvedValue({ id: 5 });
      repo.getReportFinances.mockResolvedValue({ remainingBalance: 0 });

      const res = await createPOST(postRequest(validReportInput));
      const body = await res.json();

      expect(res.status).toBe(422);
      expect(body.error.code).toBe('UNPROCESSABLE_ENTITY');
      expect(body.error.details).toEqual({
        remainingBalance: 0,
        requestedAmount: 500000,
      });
      expect(repo.createDistributionRecord).not.toHaveBeenCalled();
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 422 when the amount exceeds the report balance'
    await (async () => {
      repo.findReportById.mockResolvedValue({ id: 5 });
      repo.getReportFinances.mockResolvedValue({ remainingBalance: 499999 });

      const res = await createPOST(postRequest(validReportInput));
      const body = await res.json();

      expect(res.status).toBe(422);
      expect(body.error.message).toContain('Dana donasi tidak mencukupi');
      expect(body.error.details).toEqual({
        remainingBalance: 499999,
        requestedAmount: 500000,
      });
      expect(repo.createDistributionRecord).not.toHaveBeenCalled();
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 422 when the platform balance is fully used'
    await (async () => {
      repo.getPlatformDonationsSum.mockResolvedValue({ amount: 1_000_000 });
      repo.getPlatformDistributionsSum.mockResolvedValue({ amount: 1_000_000 });

      const res = await createPOST(postRequest(validPlatformInput));
      const body = await res.json();

      expect(res.status).toBe(422);
      expect(body.error.details).toMatchObject({ remainingBalance: 0 });
      expect(repo.createDistributionRecord).not.toHaveBeenCalled();
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 422 when the amount exceeds the platform balance'
    await (async () => {
      repo.getPlatformDonationsSum.mockResolvedValue({ amount: 300000 });
      repo.getPlatformDistributionsSum.mockResolvedValue({ amount: 100000 });

      const res = await createPOST(postRequest(validPlatformInput));
      const body = await res.json();

      expect(res.status).toBe(422);
      expect(body.error.message).toContain('Dana platform tidak mencukupi');
      expect(body.error.details).toEqual({
        remainingBalance: 200000,
        requestedAmount: 250000,
      });
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 500 with a safe message when saving to the database fails'
    await (async () => {
      repo.getPlatformDonationsSum.mockResolvedValue({ amount: 1_000_000 });
      repo.getPlatformDistributionsSum.mockResolvedValue({ amount: 0 });
      repo.createDistributionRecord.mockRejectedValue(new Error('DB timeout'));

      const res = await createPOST(postRequest(validPlatformInput));
      const body = await res.json();

      expect(res.status).toBe(500);
      expect(body.error.message).toBe(
        'Failed to create donation distribution record',
      );
      expect(JSON.stringify(body)).not.toContain('DB timeout');
    })();
  });
});

describe('GET /distributions/[id]', { tags: ['backend'] }, () => {
  beforeEach(() => sessionAs('ADMIN'));

  const callWithId = (id: string) =>
    distributionDetailGET(getRequest(`/distributions/${id}`), {
      params: Promise.resolve({ id }),
    });

  it('GET /distributions/[id]', async () => {
    // 'returns the record with amount as number and ISO dates'
    await (async () => {
      repo.findDistributionById.mockResolvedValue(dbRecord());

      const res = await callWithId('1');
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(repo.findDistributionById).toHaveBeenCalledWith(1);
      expect(body.data).toMatchObject({
        id: 1,
        amount: 500000,
        recipient: 'Korban X',
        distributedAt: '2026-11-01T10:00:00.000Z',
        createdAt: '2026-11-01T10:05:00.000Z',
        report: { id: 5, title: 'Laporan A', category: 'PHYSICAL' },
      });
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 400 for invalid id "%s"' (setiap baris data)
    for (const [rowIndex, row] of ['abc', '0', '-5'].entries()) {
      if (rowIndex > 0) {
        await (async () => {
          vi.restoreAllMocks();
        })();
        vi.clearAllMocks();
        await (async () => {
          vi.clearAllMocks();
          vi.restoreAllMocks();
          mocks.headers.mockResolvedValue(new Headers());
          vi.spyOn(console, 'error').mockImplementation(() => {});
        })();
        await (async () => sessionAs('ADMIN'))();
      }
      await (async (id) => {
        const res = await callWithId(id);
        const body = await res.json();

        expect(res.status).toBe(400);
        expect(body.error.message).toBe('Invalid distribution ID');
        expect(repo.findDistributionById).not.toHaveBeenCalled();
      })(...(Array.isArray(row) ? row : [row]));
    }

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 404 when the record does not exist'
    await (async () => {
      repo.findDistributionById.mockResolvedValue(null);

      const res = await callWithId('999');
      const body = await res.json();

      expect(res.status).toBe(404);
      expect(body.error.message).toBe('Distribution record not found');
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 500 when the database query fails'
    await (async () => {
      repo.findDistributionById.mockRejectedValue(new Error('DB down'));

      const res = await callWithId('1');
      const body = await res.json();

      expect(res.status).toBe(500);
      expect(body.error.message).toBe('Failed to retrieve distribution record');
    })();
  });
});

describe('GET /distributions/history', { tags: ['backend'] }, () => {
  beforeEach(() => sessionAs('ADMIN'));

  it('GET /distributions/history', async () => {
    // 'uses default filters and returns pagination info'
    await (async () => {
      repo.findDistributions.mockResolvedValue({
        records: [dbRecord()],
        totalCount: 25,
        page: 1,
        limit: 10,
      });

      const res = await historyGET(getRequest('/distributions/history'));
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(repo.findDistributions).toHaveBeenCalledWith({
        targetType: 'ALL',
        page: 1,
        limit: 10,
      });
      expect(body.data).toMatchObject({
        totalCount: 25,
        page: 1,
        limit: 10,
        totalPages: 3,
      });
      expect(body.data.distributions[0]).toMatchObject({
        amount: 500000,
        distributedAt: '2026-11-01T10:00:00.000Z',
      });
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'passes all filters to the repository'
    await (async () => {
      repo.findDistributions.mockResolvedValue({
        records: [],
        totalCount: 0,
        page: 2,
        limit: 5,
      });

      await historyGET(
        getRequest(
          '/distributions/history?targetType=REPORT&reportId=5&search=korban&startDate=2026-11-01&endDate=2026-11-30&page=2&limit=5',
        ),
      );

      expect(repo.findDistributions).toHaveBeenCalledWith({
        targetType: 'REPORT',
        reportId: 5,
        search: 'korban',
        startDate: '2026-11-01',
        endDate: '2026-11-30',
        page: 2,
        limit: 5,
      });
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns totalPages 0 when there is no history'
    await (async () => {
      repo.findDistributions.mockResolvedValue({
        records: [],
        totalCount: 0,
        page: 1,
        limit: 10,
      });

      const res = await historyGET(getRequest('/distributions/history'));
      const body = await res.json();

      expect(body.data).toMatchObject({ distributions: [], totalPages: 0 });
    })();

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 400 for %s' (setiap baris data)
    for (const [rowIndex, row] of [
      ['limit above 100', '?limit=101'],
      ['page 0', '?page=0'],
      ['unknown targetType', '?targetType=DONASI'],
      ['negative reportId', '?reportId=-1'],
      ['non-numeric page', '?page=abc'],
    ].entries()) {
      if (rowIndex > 0) {
        await (async () => {
          vi.restoreAllMocks();
        })();
        vi.clearAllMocks();
        await (async () => {
          vi.clearAllMocks();
          vi.restoreAllMocks();
          mocks.headers.mockResolvedValue(new Headers());
          vi.spyOn(console, 'error').mockImplementation(() => {});
        })();
        await (async () => sessionAs('ADMIN'))();
      }
      await (async (_label, query) => {
        const res = await historyGET(
          getRequest(`/distributions/history${query}`),
        );
        const body = await res.json();

        expect(res.status).toBe(400);
        expect(body.error.message).toContain('Invalid query parameters');
        expect(repo.findDistributions).not.toHaveBeenCalled();
      })(...(Array.isArray(row) ? row : [row]));
    }

    // --- isolasi seperti test terpisah ---
    await (async () => {
      vi.restoreAllMocks();
    })();
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
      vi.restoreAllMocks();
      mocks.headers.mockResolvedValue(new Headers());
      vi.spyOn(console, 'error').mockImplementation(() => {});
    })();
    await (async () => sessionAs('ADMIN'))();
    // 'returns 500 when the database query fails'
    await (async () => {
      repo.findDistributions.mockRejectedValue(new Error('DB down'));

      const res = await historyGET(getRequest('/distributions/history'));
      const body = await res.json();

      expect(res.status).toBe(500);
      expect(body.error.message).toBe(
        'Failed to retrieve distribution history',
      );
    })();
  });
});

describe(
  'GET /distributions/groups – query validation',
  { tags: ['backend'] },
  () => {
    beforeEach(() => sessionAs('ADMIN'));

    it('returns 400 for an unknown targetType', async () => {
      const res = await groupsGET(
        getRequest('/distributions/groups?targetType=DONASI'),
      );

      expect(res.status).toBe(400);
      expect(repo.getReportsWithActivity).not.toHaveBeenCalled();
    });
  },
);

describe(
  'GET /payout-summary – months parameter',
  { tags: ['backend'] },
  () => {
    beforeEach(() => sessionAs('ADMIN'));

    it('GET /payout-summary – months parameter', async () => {
      // '%s -> %i months' (setiap baris data)
      for (const [rowIndex, row] of [
        ['no parameter', '', 6],
        ['months=3', '?months=3', 3],
        ['months above 24 is capped', '?months=100', 24],
        ['negative months becomes 1', '?months=-3', 1],
        ['non-numeric months falls back to 6', '?months=abc', 6],
        ['months=0 falls back to 6', '?months=0', 6],
      ].entries()) {
        if (rowIndex > 0) {
          await (async () => {
            vi.restoreAllMocks();
          })();
          vi.clearAllMocks();
          await (async () => {
            vi.clearAllMocks();
            vi.restoreAllMocks();
            mocks.headers.mockResolvedValue(new Headers());
            vi.spyOn(console, 'error').mockImplementation(() => {});
          })();
          await (async () => sessionAs('ADMIN'))();
        }
        await (async (_label, query, expected) => {
          const spy = vi
            .spyOn(DonationDistributionService, 'getPsychologistPayoutSummary')
            .mockResolvedValue({} as never);

          const res = await payoutGET(getRequest(`/payout-summary${query}`));

          expect(res.status).toBe(200);
          expect(spy).toHaveBeenCalledWith(expected);
        })(...(Array.isArray(row) ? row : [row]));
      }
    });
  },
);
