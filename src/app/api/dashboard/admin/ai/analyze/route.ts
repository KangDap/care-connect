import { auth } from '@/lib/auth/auth';
import { ApiError, Errors } from '@/lib/error';
import { callAIService } from '@/modules/ai/ai.client';
import { AIRepository } from '@/modules/ai/ai.repositories';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

interface AnalyzeResponse {
  status: string;
  processed_count: number;
  transaction_count: number;
  frequent_itemsets_count: number;
  rules_count: number;
  duration_ms: number;
  api_payload: Record<string, unknown>;
  warnings?: string[];
}

export async function POST() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user) {
      throw Errors.unauthorized('Authentication required');
    }

    if (session.user.role !== 'ADMIN') {
      throw Errors.forbidden('Admin role required to access AI analysis');
    }

    const reports = await AIRepository.getReportsForAnalysis(500);
    const analysisResult = await callAIService<AnalyzeResponse>(
      '/dashboard/admin/ai/analyze',
      {
        reports: reports.map((report) => ({
          report_id: report.id,
          title: report.title.slice(0, 5_000),
          description: report.description.slice(0, 20_000),
          category: report.category,
        })),
        text_columns: ['title', 'description'],
      },
      60_000,
    );

    console.log(
      `[AI Analyze] Success: report_count=${reports.length}, processed=${analysisResult.processed_count}, ` +
        `transactions=${analysisResult.transaction_count}, ` +
        `duration=${analysisResult.duration_ms.toFixed(2)}ms`,
    );

    return NextResponse.json({
      success: true,
      data: analysisResult,
    });
  } catch (error) {
    if (error instanceof ApiError) {
      console.warn(`[AI Analyze] API Error: ${error.message}`);
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    const errorMessage =
      error instanceof Error ? error.message : 'Internal server error';
    console.error('[AI Analyze] Error:', errorMessage);

    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
