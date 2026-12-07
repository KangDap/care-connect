import { ApiError } from '@/lib/error';
import { ConsultationSchema } from '@/modules/consultation/consultation.schema';
import { describe, expect, it } from 'vitest';

const makeValidConsultationFormData = (
  overrides: Record<string, string | Blob> = {},
) => {
  const formData = new FormData();
  formData.set('title', 'Butuh Konsultasi');
  formData.set('nature', 'ANXIETY');
  formData.set(
    'description',
    'Saya membutuhkan konsultasi terkait kecemasan yang sedang dialami.',
  );
  formData.set('date', '2026-06-01');
  formData.set('time', '13:00');
  formData.set('isAnonymous', 'true');
  formData.set(
    'document',
    new File(['catatan'], 'catatan.pdf', { type: 'application/pdf' }),
  );

  Object.entries(overrides).forEach(([key, value]) => formData.set(key, value));
  return formData;
};

describe('ConsultationSchema.validateScheduleQuery', () => {
  it('ConsultationSchema.validateScheduleQuery', async () => {
    // 'accepts date query in YYYY-MM-DD format'
    await (async () => {
      expect(
        ConsultationSchema.validateScheduleQuery({ date: '2026-06-01' }),
      ).toEqual({
        date: '2026-06-01',
      });
    })();

    // 'rejects missing date query'
    await (async () => {
      expect(() => ConsultationSchema.validateScheduleQuery({})).toThrow(
        ApiError,
      );
    })();

    // 'rejects invalid date format %s' (setiap baris data)
    for (const [rowIndex, row] of [
      '01-06-2026',
      '2026/06/01',
      '2026-6-1',
      'abc',
    ].entries()) {
      void rowIndex;
      await (async (date) => {
        expect(() =>
          ConsultationSchema.validateScheduleQuery({ date }),
        ).toThrow(/Format query tidak valid/);
      })(...(Array.isArray(row) ? row : [row]));
    }
  });
});

describe('ConsultationSchema.validateCreateConsultation', () => {
  it('ConsultationSchema.validateCreateConsultation', async () => {
    // 'validates complete consultation form data'
    await (async () => {
      const result = ConsultationSchema.validateCreateConsultation(
        makeValidConsultationFormData(),
      );

      expect(result.title).toBe('Butuh Konsultasi');
      expect(result.nature).toBe('ANXIETY');
      expect(result.description).toContain('kecemasan');
      expect(result.date).toBe('2026-06-01');
      expect(result.time).toBe('13:00');
      expect(result.isAnonymous).toBe(true);
      expect(result.document).toBeInstanceOf(File);
    })();

    // 'sets isAnonymous false when checkbox value is absent'
    await (async () => {
      const formData = makeValidConsultationFormData();
      formData.delete('isAnonymous');

      const result = ConsultationSchema.validateCreateConsultation(formData);

      expect(result.isAnonymous).toBe(false);
    })();

    // 'accepts null document when no file is attached'
    await (async () => {
      const formData = makeValidConsultationFormData();
      formData.delete('document');

      const result = ConsultationSchema.validateCreateConsultation(formData);

      expect(result.document).toBeNull();
    })();

    // 'rejects title shorter than 5 characters'
    await (async () => {
      expect(() =>
        ConsultationSchema.validateCreateConsultation(
          makeValidConsultationFormData({ title: 'Help' }),
        ),
      ).toThrow(/Data konsultasi tidak valid/);
    })();

    // 'rejects empty nature'
    await (async () => {
      expect(() =>
        ConsultationSchema.validateCreateConsultation(
          makeValidConsultationFormData({ nature: '' }),
        ),
      ).toThrow(ApiError);
    })();

    // 'rejects description shorter than 10 characters'
    await (async () => {
      expect(() =>
        ConsultationSchema.validateCreateConsultation(
          makeValidConsultationFormData({ description: 'pendek' }),
        ),
      ).toThrow(/Data konsultasi tidak valid/);
    })();

    // 'rejects invalid consultation date format %s' (setiap baris data)
    for (const [rowIndex, row] of [
      '2026/06/01',
      '01-06-2026',
      'abc',
    ].entries()) {
      void rowIndex;
      await (async (date) => {
        expect(() =>
          ConsultationSchema.validateCreateConsultation(
            makeValidConsultationFormData({ date }),
          ),
        ).toThrow(/Data konsultasi tidak valid/);
      })(...(Array.isArray(row) ? row : [row]));
    }

    // 'rejects invalid consultation time format %s' (setiap baris data)
    for (const [rowIndex, row] of ['7:00', '07.00', '0700', 'abc'].entries()) {
      void rowIndex;
      await (async (time) => {
        expect(() =>
          ConsultationSchema.validateCreateConsultation(
            makeValidConsultationFormData({ time }),
          ),
        ).toThrow(/Data konsultasi tidak valid/);
      })(...(Array.isArray(row) ? row : [row]));
    }

    // 'rejects document larger than 10MB'
    await (async () => {
      const largeFile = new File(
        [new Uint8Array(10 * 1024 * 1024 + 1)],
        'besar.pdf',
        {
          type: 'application/pdf',
        },
      );

      expect(() =>
        ConsultationSchema.validateCreateConsultation(
          makeValidConsultationFormData({ document: largeFile }),
        ),
      ).toThrow(/Data konsultasi tidak valid/);
    })();
  });
});

describe('ConsultationSchema.validateSaveSchedule', () => {
  it('ConsultationSchema.validateSaveSchedule', async () => {
    // 'validates multiple schedule slots'
    await (async () => {
      const result = ConsultationSchema.validateSaveSchedule({
        userId: 'psychologist-1',
        slots: [
          { dayOfWeek: 1, startTime: '09:00', endTime: '12:00' },
          { dayOfWeek: 3, startTime: '13:00', endTime: '15:00' },
        ],
      });

      expect(result.slots).toHaveLength(2);
      expect(result.slots[0].dayOfWeek).toBe(1);
    })();

    // 'rejects empty userId'
    await (async () => {
      expect(() =>
        ConsultationSchema.validateSaveSchedule({
          userId: '',
          slots: [{ dayOfWeek: 1, startTime: '09:00', endTime: '12:00' }],
        }),
      ).toThrow(/Data jadwal tidak valid/);
    })();

    // 'rejects dayOfWeek outside 1-7: %s' (setiap baris data)
    for (const [rowIndex, row] of [0, 8].entries()) {
      void rowIndex;
      await (async (dayOfWeek) => {
        expect(() =>
          ConsultationSchema.validateSaveSchedule({
            userId: 'psychologist-1',
            slots: [{ dayOfWeek, startTime: '09:00', endTime: '12:00' }],
          }),
        ).toThrow(/Data jadwal tidak valid/);
      })(...(Array.isArray(row) ? row : [row]));
    }

    // 'rejects invalid startTime format %s' (setiap baris data)
    for (const [rowIndex, row] of ['9:00', '09.00', 'abc'].entries()) {
      void rowIndex;
      await (async (startTime) => {
        expect(() =>
          ConsultationSchema.validateSaveSchedule({
            userId: 'psychologist-1',
            slots: [{ dayOfWeek: 1, startTime, endTime: '12:00' }],
          }),
        ).toThrow(/Data jadwal tidak valid/);
      })(...(Array.isArray(row) ? row : [row]));
    }
  });
});
