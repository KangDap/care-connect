import type { ReportModel } from '@/generated/prisma/models/Report';
import { ApiError, Errors } from '@/lib/error';
import { uploadFile } from '@/lib/storage';

import {
  addReportEvidences,
  createReport as createReportRepository,
} from './report.repositories';
import { ReportSchema } from './report.schema';
import type { CreateReportInput, ReportEvidenceInput } from './report.type';

export class ReportService {
  static validateCreateReport(formData: FormData): CreateReportInput {
    return ReportSchema.validateCreateReport(formData);
  }

  static async createReport(
    userId: string,
    validatedData: CreateReportInput,
  ): Promise<ReportModel> {
    try {
      const {
        title,
        category,
        incidentDate,
        incidentTime,
        province,
        city,
        district,
        address,
        description,
        isAnonymous,
        evidence,
      } = validatedData;

      const uploadedEvidences: ReportEvidenceInput[] = [];
      if (evidence && evidence.length > 0) {
        for (const file of evidence) {
          const fileUrl = await uploadFile('reports-evidence', file);
          uploadedEvidences.push({
            fileName: file.name,
            fileUrl,
            mimeType: file.type,
            fileSize: file.size,
          });
        }
      }

      const report = await createReportRepository({
        userId,
        title,
        category,
        incidentDate,
        incidentTime: incidentTime ?? null,
        province,
        city,
        district,
        address: address || undefined,
        description,
        isAnonymous,
        status: 'PENDING',
        isPublic: true,
      });

      if (uploadedEvidences.length > 0) {
        await addReportEvidences(report.id, uploadedEvidences);
      }

      return report;
    } catch (error) {
      console.error('REPORT CREATE SERVICE ERROR:', error);
      if (error instanceof ApiError) {
        throw error;
      }
      throw Errors.unprocessable('Failed to create report');
    }
  }
}
