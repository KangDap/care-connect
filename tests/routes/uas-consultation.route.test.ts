import { POST } from '@/app/api/consultation/route';
import { ConsultationService } from '@/modules/consultation/consultation.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  headers: vi.fn(),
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

function makeForm(
  description = 'Saya merasa anxiety saat akan melaksanakan ujian akhir semester.',
) {
  const form = new FormData();

  form.set('title', 'Konsultasi Kecemasan');
  form.set('nature', 'ANXIETY');
  form.set('description', description);
  form.set('date', '2026-12-10');
  form.set('time', '09:00');
  form.set('isAnonymous', 'false');

  return form;
}

function makeRequest(form: FormData) {
  return new Request('http://localhost:3000/api/consultation', {
    method: 'POST',
    body: form,
  });
}

function loginAs(id: string, role: string) {
  mocks.getSession.mockResolvedValue({
    user: { id, role },
  });
}

describe('Alur utama: POST /api/consultation', () => {
  let createSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.restoreAllMocks();
    mocks.getSession.mockReset();
    mocks.headers.mockResolvedValue(new Headers());

    createSpy = vi
      .spyOn(ConsultationService, 'createConsultation')
      .mockResolvedValue({
        id: 1,
        status: 'SCHEDULED',
      } as never);
  });

  // 1. BERHASIL
  it('berhasil: user berhasil membuat konsultasi', async () => {
    loginAs('user-1', 'USER');

    const response = await POST(makeRequest(makeForm()));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      success: true,
      data: {
        id: 1,
        status: 'SCHEDULED',
      },
    });

    expect(createSpy).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        title: 'Konsultasi Kecemasan',
        nature: 'ANXIETY',
      }),
    );
  });

  // 2. INVALID #1
  it('invalid input: deskripsi terlalu pendek', async () => {
    loginAs('user-1', 'USER');

    const response = await POST(makeRequest(makeForm('Pendek')));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe('Data konsultasi tidak valid');
    expect(createSpy).not.toHaveBeenCalled();
  });

  // 3. INVALID
  it('invalid input: judul kurang dari 5 karakter', async () => {
    loginAs('user-1', 'USER');

    const form = makeForm();
    form.set('title', 'Abc');

    const response = await POST(makeRequest(form));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe('Data konsultasi tidak valid');
    expect(createSpy).not.toHaveBeenCalled();
  });

  // 4. TANPA AKSES
  it('tanpa hak akses: user belum login', async () => {
    mocks.getSession.mockResolvedValue(null);

    const response = await POST(makeRequest(makeForm()));
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe('Authentication required');
    expect(createSpy).not.toHaveBeenCalled();
  });

  // 5. TANPA AKSES
  it('tanpa hak akses: psikolog tidak boleh membuat konsultasi', async () => {
    loginAs('psy-1', 'PSYCHOLOGIST');

    const response = await POST(makeRequest(makeForm()));
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error).toBe('Psychologists cannot create consultations');
    expect(createSpy).not.toHaveBeenCalled();
  });
});
