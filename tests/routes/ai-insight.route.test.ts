import { POST as classifyPOST } from '@/app/api/dashboard/admin/ai/classify/route';
import { GET as statisticsGET } from '@/app/api/dashboard/admin/ai/statistics/route';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// ai.client.ts membaca AI_SERVICE_API_KEY saat import, jadi harus di-set sebelum import.
vi.hoisted(() => {
  process.env.AI_SERVICE_API_KEY = 'test-ai-key';
});

const mocks = vi.hoisted(() => ({
  headers: vi.fn(),
  getSession: vi.fn(),
  getReportsByIds: vi.fn(),
  getConsultationsByIds: vi.fn(),
  getRecentReports: vi.fn(),
  getReportsByStartDate: vi.fn(),
  getConsultationsByStartDate: vi.fn(),
}));

vi.mock('next/headers', () => ({
  headers: mocks.headers,
}));

vi.mock('next/server', () => ({
  NextRequest: Request,
  NextResponse: {
    json: (data: unknown, init?: ResponseInit) =>
      new Response(JSON.stringify(data), {
        status: init?.status ?? 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  },
}));

vi.mock('@/lib/auth/auth', () => ({
  auth: {
    api: {
      getSession: mocks.getSession,
    },
  },
}));

// Only the database layer is mocked, so route + AIService + Zod schema run for real.
vi.mock('@/modules/ai/ai.repositories', () => ({
  AIRepository: {
    getReportsByIds: mocks.getReportsByIds,
    getConsultationsByIds: mocks.getConsultationsByIds,
    getRecentReports: mocks.getRecentReports,
    getReportsByStartDate: mocks.getReportsByStartDate,
    getConsultationsByStartDate: mocks.getConsultationsByStartDate,
  },
}));

const BASE = 'http://localhost:3000/api/dashboard/admin/ai';
const NOW = new Date('2026-11-30T00:00:00.000Z');
const DAY_MS = 24 * 60 * 60 * 1000;

const sessionAs = (role: 'ADMIN' | 'USER' | 'PSYCHOLOGIST') => {
  mocks.getSession.mockResolvedValue({
    user: { id: `${role.toLowerCase()}-1`, role, email: `${role}@mail.com` },
  });
};

const statisticsRequest = (query = '') =>
  new Request(`${BASE}/statistics${query}`, { method: 'GET' });

const classifyRequest = (body?: unknown) =>
  new Request(`${BASE}/classify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const consultations = [
  {
    id: 10,
    title: 'Sulit tidur',
    description: 'Cemas menjelang ujian',
    category: 'ANXIETY',
    date: new Date('2026-11-20'),
  },
  {
    id: 11,
    title: 'Overthinking',
    description: 'Cemas terus-menerus',
    category: 'ANXIETY',
    date: new Date('2026-11-21'),
  },
  {
    id: 12,
    title: 'Kehilangan motivasi',
    description: 'Merasa sedih',
    category: 'DEPRESSION',
    date: new Date('2026-11-22'),
  },
];

const reports = [
  {
    id: 1,
    title: 'Perundungan di kelas',
    description: 'Dihina teman',
    category: 'PSYCHOLOGICAL',
    createdAt: new Date('2026-11-25'),
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.headers.mockResolvedValue(new Headers());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe(
  'GET /api/dashboard/admin/ai/statistics (AI Insight)',
  { tags: ['backend'] },
  () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(NOW);
    });

    it('GET /api/dashboard/admin/ai/statistics (AI Insight)', async () => {
      // 'returns 401 when not logged in'
      await (async () => {
        mocks.getSession.mockResolvedValue(null);

        const res = await statisticsGET(statisticsRequest() as never);

        expect(res.status).toBe(401);
        expect(await res.json()).toEqual({ error: 'Authentication required' });
        expect(mocks.getReportsByStartDate).not.toHaveBeenCalled();
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      await (async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
      })();
      // 'returns 403 for role %s' (setiap baris data)
      for (const [rowIndex, row] of (
        ['USER', 'PSYCHOLOGIST'] as const
      ).entries()) {
        if (rowIndex > 0) {
          await (async () => {
            vi.useRealTimers();
            vi.unstubAllGlobals();
          })();
          vi.clearAllMocks();
          await (async () => {
            vi.clearAllMocks();
            mocks.headers.mockResolvedValue(new Headers());
          })();
          await (async () => {
            vi.useFakeTimers({ toFake: ['Date'] });
            vi.setSystemTime(NOW);
          })();
        }
        await (async (role) => {
          sessionAs(role);

          const res = await statisticsGET(statisticsRequest() as never);

          expect(res.status).toBe(403);
          expect(await res.json()).toEqual({ error: 'Admin role required' });
          expect(mocks.getConsultationsByStartDate).not.toHaveBeenCalled();
        })(...(Array.isArray(row) ? row : [row]));
      }

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      await (async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
      })();
      // 'uses period=1m and sampleSize=10 by default'
      await (async () => {
        sessionAs('ADMIN');
        mocks.getReportsByStartDate.mockResolvedValue(reports);
        mocks.getConsultationsByStartDate.mockResolvedValue(consultations);

        const res = await statisticsGET(statisticsRequest() as never);
        const body = await res.json();

        expect(res.status).toBe(200);
        expect(body.success).toBe(true);
        expect(body.data.period).toBe('1m');

        const expectedStart = new Date(NOW.getTime() - 30 * DAY_MS);
        expect(body.data.startDate).toBe(expectedStart.toISOString());
        expect(mocks.getReportsByStartDate).toHaveBeenCalledWith(expectedStart);
        expect(mocks.getConsultationsByStartDate).toHaveBeenCalledWith(
          expectedStart,
        );
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      await (async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
      })();
      // 'returns consultation insight with dominant category and recommendation'
      await (async () => {
        sessionAs('ADMIN');
        mocks.getReportsByStartDate.mockResolvedValue(reports);
        mocks.getConsultationsByStartDate.mockResolvedValue(consultations);

        const res = await statisticsGET(
          statisticsRequest('?period=3m') as never,
        );
        const { data } = await res.json();

        expect(data.consultations.totalCount).toBe(3);
        expect(data.consultations.dominantCategory).toEqual({
          category: 'ANXIETY',
          count: 2,
          percentage: 66.7,
          attentionRequired: true,
        });
        expect(data.consultations.categoryBreakdown).toEqual([
          { category: 'ANXIETY', count: 2, percentage: 66.7 },
          { category: 'DEPRESSION', count: 1, percentage: 33.3 },
        ]);
        expect(data.consultations.insights.priorityCategories).toEqual([
          'ANXIETY',
          'DEPRESSION',
        ]);
        expect(data.consultations.insights.recommendation).toContain('ANXIETY');
        expect(data.reports.totalCount).toBe(1);
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      await (async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
      })();
      // 'calculates startDate for period=%s (%i days back)' (setiap baris data)
      for (const [rowIndex, row] of [
        ['1w', 7],
        ['1m', 30],
        ['3m', 90],
        ['6m', 180],
        ['1y', 365],
      ].entries()) {
        if (rowIndex > 0) {
          await (async () => {
            vi.useRealTimers();
            vi.unstubAllGlobals();
          })();
          vi.clearAllMocks();
          await (async () => {
            vi.clearAllMocks();
            mocks.headers.mockResolvedValue(new Headers());
          })();
          await (async () => {
            vi.useFakeTimers({ toFake: ['Date'] });
            vi.setSystemTime(NOW);
          })();
        }
        await (async (period, days) => {
          sessionAs('ADMIN');
          mocks.getReportsByStartDate.mockResolvedValue([]);
          mocks.getConsultationsByStartDate.mockResolvedValue([]);

          const res = await statisticsGET(
            statisticsRequest(`?period=${period}`) as never,
          );
          const { data } = await res.json();

          expect(data.startDate).toBe(
            new Date(NOW.getTime() - days * DAY_MS).toISOString(),
          );
        })(...(Array.isArray(row) ? row : [row]));
      }

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      await (async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
      })();
      // 'fetches all data (no start date) for period=all'
      await (async () => {
        sessionAs('ADMIN');
        mocks.getReportsByStartDate.mockResolvedValue([]);
        mocks.getConsultationsByStartDate.mockResolvedValue([]);

        const res = await statisticsGET(
          statisticsRequest('?period=all') as never,
        );
        const { data } = await res.json();

        expect(data.startDate).toBeNull();
        expect(mocks.getReportsByStartDate).toHaveBeenCalledWith(null);
        expect(mocks.getConsultationsByStartDate).toHaveBeenCalledWith(null);
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      await (async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
      })();
      // 'respects sampleSize when building the stratified sample'
      await (async () => {
        sessionAs('ADMIN');
        mocks.getReportsByStartDate.mockResolvedValue([]);
        mocks.getConsultationsByStartDate.mockResolvedValue(consultations);

        const res = await statisticsGET(
          statisticsRequest('?sampleSize=1') as never,
        );
        const { data } = await res.json();

        expect(data.consultations.sampleSize).toBe(1);
        expect(data.consultations.stratifiedSample).toHaveLength(1);
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      await (async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
      })();
      // 'returns an empty-state insight when there is no data'
      await (async () => {
        sessionAs('ADMIN');
        mocks.getReportsByStartDate.mockResolvedValue([]);
        mocks.getConsultationsByStartDate.mockResolvedValue([]);

        const res = await statisticsGET(statisticsRequest() as never);
        const { data } = await res.json();

        expect(res.status).toBe(200);
        expect(data.consultations).toMatchObject({
          totalCount: 0,
          dominantCategory: null,
          categoryBreakdown: [],
          stratifiedSample: [],
        });
        expect(data.consultations.insights.summary).toBe(
          'Tidak ada data konsultasi pada periode ini.',
        );
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      await (async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
      })();
      // 'returns 500 when the database query fails'
      await (async () => {
        sessionAs('ADMIN');
        mocks.getReportsByStartDate.mockRejectedValue(new Error('DB down'));
        mocks.getConsultationsByStartDate.mockResolvedValue([]);

        const res = await statisticsGET(statisticsRequest() as never);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'DB down' });
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      await (async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
      })();
      // 'KNOWN ISSUE: returns 500 instead of 400 for %s' (setiap baris data)
      for (const [rowIndex, row] of [
        ['period tidak dikenal', '?period=2w'],
        ['sampleSize bukan angka', '?sampleSize=abc'],
        ['sampleSize di atas 100', '?sampleSize=500'],
        ['sampleSize 0', '?sampleSize=0'],
      ].entries()) {
        if (rowIndex > 0) {
          await (async () => {
            vi.useRealTimers();
            vi.unstubAllGlobals();
          })();
          vi.clearAllMocks();
          await (async () => {
            vi.clearAllMocks();
            mocks.headers.mockResolvedValue(new Headers());
          })();
          await (async () => {
            vi.useFakeTimers({ toFake: ['Date'] });
            vi.setSystemTime(NOW);
          })();
        }
        await (async (_label, query) => {
          sessionAs('ADMIN');
          mocks.getReportsByStartDate.mockResolvedValue([]);
          mocks.getConsultationsByStartDate.mockResolvedValue([]);

          const res = await statisticsGET(statisticsRequest(query) as never);

          expect(res.status).toBe(500);
          expect(mocks.getReportsByStartDate).not.toHaveBeenCalled();
        })(...(Array.isArray(row) ? row : [row]));
      }
    });
  },
);

describe(
  'POST /api/dashboard/admin/ai/classify (AI Insight)',
  { tags: ['backend'] },
  () => {
    const aiResult = {
      status: 'ok',
      results: [{ predicted_category: 'PSYCHOLOGICAL', confidence: 0.91 }],
    };

    const stubFetchOk = () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue(aiResult),
      });
      vi.stubGlobal('fetch', fetchMock);
      return fetchMock;
    };

    const sentBody = (fetchMock: ReturnType<typeof vi.fn>) =>
      JSON.parse(fetchMock.mock.calls[0][1].body as string);

    it('POST /api/dashboard/admin/ai/classify (AI Insight)', async () => {
      // 'returns 401 when not logged in'
      await (async () => {
        mocks.getSession.mockResolvedValue(null);
        const fetchMock = stubFetchOk();

        const res = await classifyPOST(classifyRequest({ text: 'x' }) as never);

        expect(res.status).toBe(401);
        expect(fetchMock).not.toHaveBeenCalled();
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      // 'returns 403 when user is not admin'
      await (async () => {
        sessionAs('USER');
        const fetchMock = stubFetchOk();

        const res = await classifyPOST(classifyRequest({ text: 'x' }) as never);

        expect(res.status).toBe(403);
        expect(await res.json()).toEqual({ error: 'Admin role required' });
        expect(fetchMock).not.toHaveBeenCalled();
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      // 'classifies free text and forwards it to the AI service'
      await (async () => {
        sessionAs('ADMIN');
        const fetchMock = stubFetchOk();

        const res = await classifyPOST(
          classifyRequest({
            text: 'Saya sering dihina teman sekelas',
          }) as never,
        );

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ success: true, data: aiResult });
        expect(fetchMock.mock.calls[0][0]).toMatch(
          /\/dashboard\/admin\/ai\/classify$/,
        );
        expect(fetchMock.mock.calls[0][1].headers).toMatchObject({
          'X-AI-Service-Key': 'test-ai-key',
        });
        expect(sentBody(fetchMock).items).toEqual([
          { text: 'Saya sering dihina teman sekelas' },
        ]);
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      // 'loads consultations by id and sends their title/description'
      await (async () => {
        sessionAs('ADMIN');
        const fetchMock = stubFetchOk();
        mocks.getConsultationsByIds.mockResolvedValue(
          consultations.slice(0, 1),
        );

        const res = await classifyPOST(
          classifyRequest({ consultationIds: [10] }) as never,
        );

        expect(res.status).toBe(200);
        expect(mocks.getConsultationsByIds).toHaveBeenCalledWith([10]);
        expect(sentBody(fetchMock).items).toEqual([
          {
            id: 10,
            title: 'Sulit tidur',
            description: 'Cemas menjelang ujian',
          },
        ]);
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      // 'falls back to the 10 most recent reports when the body is empty'
      await (async () => {
        sessionAs('ADMIN');
        const fetchMock = stubFetchOk();
        mocks.getRecentReports.mockResolvedValue(reports);

        const res = await classifyPOST(classifyRequest() as never);

        expect(res.status).toBe(200);
        expect(mocks.getRecentReports).toHaveBeenCalledWith(10);
        expect(sentBody(fetchMock).items).toHaveLength(1);
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      // 'treats invalid JSON as an empty body instead of crashing'
      await (async () => {
        sessionAs('ADMIN');
        stubFetchOk();
        mocks.getRecentReports.mockResolvedValue([]);

        const req = new Request(`${BASE}/classify`, {
          method: 'POST',
          body: '{ bukan json',
        });
        const res = await classifyPOST(req as never);

        expect(res.status).toBe(200);
        expect(mocks.getRecentReports).toHaveBeenCalledWith(10);
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      // 'returns 502 when the AI service responds with an error'
      await (async () => {
        sessionAs('ADMIN');
        vi.stubGlobal(
          'fetch',
          vi.fn().mockResolvedValue({
            ok: false,
            status: 500,
            text: vi.fn().mockResolvedValue(
              JSON.stringify({
                detail: 'Classifier model pipeline is not available',
              }),
            ),
          }),
        );

        const res = await classifyPOST(classifyRequest({ text: 'x' }) as never);

        expect(res.status).toBe(502);
        expect(await res.json()).toEqual({
          error: 'AI service returned HTTP 500',
        });
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      // 'returns 503 when the AI server is not running'
      await (async () => {
        sessionAs('ADMIN');
        vi.stubGlobal(
          'fetch',
          vi.fn().mockRejectedValue(new TypeError('fetch failed')),
        );

        const res = await classifyPOST(classifyRequest({ text: 'x' }) as never);

        expect(res.status).toBe(503);
        expect(await res.json()).toEqual({
          error: 'AI service is unavailable',
        });
      })();

      // --- isolasi seperti test terpisah ---
      await (async () => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
      })();
      vi.clearAllMocks();
      await (async () => {
        vi.clearAllMocks();
        mocks.headers.mockResolvedValue(new Headers());
      })();
      // 'KNOWN ISSUE: returns 500 instead of 400 when text is not a string'
      await (async () => {
        sessionAs('ADMIN');
        const fetchMock = stubFetchOk();

        const res = await classifyPOST(classifyRequest({ text: 123 }) as never);

        expect(res.status).toBe(500);
        expect(fetchMock).not.toHaveBeenCalled();
      })();
    });
  },
);
