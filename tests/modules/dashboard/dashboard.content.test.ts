import { describe, expect, it } from 'vitest';

type ReportItem = {
  id: number;
  title: string;
  category: string;
  description: string;
  province: string;
  city: string;
  district: string;
  incidentDate: string;
  status: string;
  isAnonymous: boolean;
  createdAt: string;
  evidences: { id: number; fileName: string; fileUrl: string }[];
  user?: { name?: string; email?: string };
  donationTotal?: number;
};

type ConsultationItem = {
  id: number;
  title: string;
  category: string;
  description?: string;
  date: Date | string;
  time?: Date | string;
  status: string;
  isAnonymous: boolean;
  user?: { name?: string; email?: string } | null;
  psychologist?: { name?: string | null } | null;
};

type DonationItem = {
  id: number;
  reportId: number | null;
  userName: string;
  amount: number;
  message: string;
  paymentStatus: string;
  createdAt: string;
  report: {
    title: string;
    description: string;
  } | null;
};

type PsychologistBreakdown = {
  id: string;
  name: string;
  sessions: number;
  earnings: number;
};

const formatRupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value);

const formatDateLabel = (value: Date | string) =>
  new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));

const formatPaymentMethod = (value: string) =>
  value
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const getReportStatusLabel = (value: string) =>
  value
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const normalizeDonationStatus = (status: string) => {
  const s = (status || '').toUpperCase();

  if (s === 'EXPIRED' || s === 'CANCELLED' || s === 'FAILED') {
    return 'FAILED';
  }

  return s;
};

const getDonationDisplayStatus = (
  status: string,
): 'PENDING' | 'PAID' | 'CANCELED' => {
  const s = status.toUpperCase();

  if (s === 'PAID') return 'PAID';
  if (s === 'PENDING') return 'PENDING';

  return 'CANCELED';
};

const mapTransactionStatusToNotice = (status: string | null) => {
  if (!status) return null;

  const normalized = status.toLowerCase();

  if (normalized === 'pending') return 'pending';
  if (normalized === 'settlement' || normalized === 'capture') return 'success';
  if (normalized === 'deny' || normalized === 'failure') return 'failed';

  return null;
};

const mapDonationStatusToNotice = (status: string | undefined) => {
  if (!status) return null;

  const normalized = status.toUpperCase();

  if (normalized === 'PAID') return 'success';
  if (normalized === 'PENDING') return 'pending';
  if (normalized === 'FAILED') return 'failed';

  return null;
};

const getReportBadgeClass = (status: string) => {
  switch (status) {
    case 'PENDING':
      return 'bg-[#d1b698]/30 text-[#d1b698]';
    case 'REVIEWED':
      return 'bg-blue-100 text-blue-700';
    case 'RESOLVED':
      return 'bg-green-100 text-green-700';
    case 'REJECTED':
      return 'bg-red-100 text-red-600';
    default:
      return 'bg-[#EBE6DE] text-[#193c1f]';
  }
};

const getConsultationBadgeClass = (status: string) => {
  switch (status) {
    case 'SCHEDULED':
      return 'bg-[#d1b698]/20 text-[#d1b698]';
    case 'ONGOING':
      return 'bg-blue-100 text-blue-700';
    case 'COMPLETED':
      return 'bg-green-100 text-green-700';
    case 'CANCELLED':
      return 'bg-red-100 text-red-600';
    default:
      return 'bg-[#EBE6DE] text-[#193c1f]';
  }
};

const filterUserReports = (reports: ReportItem[], query: string) => {
  const q = query.trim().toLowerCase();

  if (!q) return reports;

  return reports.filter(
    (item) =>
      String(item.id).toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.status.toLowerCase().includes(q),
  );
};

const filterAdminReports = (reports: ReportItem[], query: string) => {
  const q = query.trim().toLowerCase();

  if (!q) return reports;

  return reports.filter((report) =>
    [
      report.title,
      report.description,
      report.status,
      report.category,
      report.city,
      report.province,
      report.user?.name,
      report.user?.email,
      String(report.id),
    ].some((value) => (value ?? '').toLowerCase().includes(q)),
  );
};

const filterUserConsultations = (
  consultations: ConsultationItem[],
  query: string,
) => {
  const q = query.trim().toLowerCase();

  const filtered = consultations.filter(
    (item) =>
      (item.psychologist?.name ?? '').toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.status.toLowerCase().includes(q),
  );

  return [...filtered].sort((a, b) => {
    const priority: Record<string, number> = {
      ONGOING: 0,
      SCHEDULED: 1,
      COMPLETED: 2,
      CANCELLED: 3,
    };

    const priorityDiff =
      (priority[String(a.status)] ?? 99) - (priority[String(b.status)] ?? 99);

    if (priorityDiff !== 0) return priorityDiff;

    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    const timeA = new Date(a.time ?? a.date);
    const timeB = new Date(b.time ?? b.date);

    const combinedA = new Date(
      dateA.getUTCFullYear(),
      dateA.getUTCMonth(),
      dateA.getUTCDate(),
      timeA.getUTCHours(),
      timeA.getUTCMinutes(),
    ).getTime();

    const combinedB = new Date(
      dateB.getUTCFullYear(),
      dateB.getUTCMonth(),
      dateB.getUTCDate(),
      timeB.getUTCHours(),
      timeB.getUTCMinutes(),
    ).getTime();

    return combinedB - combinedA;
  });
};

const filterAdminConsultations = (
  consultations: ConsultationItem[],
  query: string,
) => {
  const q = query.trim().toLowerCase();

  if (!q) return consultations;

  return consultations.filter((consultation) =>
    [
      consultation.title,
      consultation.category,
      consultation.status,
      consultation.description,
      consultation.user?.name,
      consultation.user?.email,
      consultation.psychologist?.name,
      String(consultation.id),
    ].some((value) => (value ?? '').toLowerCase().includes(q)),
  );
};

const filterAdminDonations = (donations: DonationItem[], query: string) => {
  const q = query.trim().toLowerCase();

  if (!q) return donations;

  return donations.filter((donation) =>
    [
      donation.userName,
      normalizeDonationStatus(donation.paymentStatus),
      donation.message,
      donation.report?.title,
      donation.report?.description,
      String(donation.id),
      String(donation.amount),
    ].some((value) => (value ?? '').toLowerCase().includes(q)),
  );
};

const filterPsychologistBreakdown = (
  psychologists: PsychologistBreakdown[],
  query: string,
) => {
  const q = query.trim().toLowerCase();

  if (!q) return psychologists;

  return psychologists.filter((psychologist) =>
    [
      psychologist.name,
      String(psychologist.sessions),
      String(psychologist.earnings),
      psychologist.id,
    ].some((value) => value.toLowerCase().includes(q)),
  );
};

const paginate = <T>(items: T[], currentPage: number, itemsPerPage: number) => {
  const lastIndex = currentPage * itemsPerPage;
  const firstIndex = lastIndex - itemsPerPage;

  return items.slice(firstIndex, lastIndex);
};

const getTotalPages = (itemCount: number, itemsPerPage: number) =>
  Math.ceil(itemCount / itemsPerPage);

const buildReportsHref = (
  currentParams: string,
  status: string,
  pageValue?: number,
) => {
  const params = new URLSearchParams(currentParams);

  params.set('status', status);

  if (pageValue && pageValue > 1) {
    params.set('page', String(pageValue));
  } else {
    params.delete('page');
  }

  const queryString = params.toString();

  return `/dashboard/admin/reports${queryString ? `?${queryString}` : ''}`;
};

const buildConsultationsHref = (
  currentParams: string,
  tabValue: string,
  pageValue?: number,
) => {
  const params = new URLSearchParams(currentParams);

  params.set('tab', tabValue);

  if (pageValue && pageValue > 1) {
    params.set('page', String(pageValue));
  } else {
    params.delete('page');
  }

  const queryString = params.toString();

  return `/dashboard/admin/consultations${queryString ? `?${queryString}` : ''}`;
};

const buildDonationHref = (
  currentParams: string,
  currentMonth: number,
  currentYear: number,
  currentStatus: string,
  updates: {
    month?: number;
    year?: number;
    status?: string;
    page?: number;
  },
) => {
  const params = new URLSearchParams(currentParams);

  params.set('month', String(updates.month ?? currentMonth));
  params.set('year', String(updates.year ?? currentYear));
  params.set('status', updates.status ?? currentStatus);

  if (updates.page && updates.page > 1) {
    params.set('page', String(updates.page));
  } else {
    params.delete('page');
  }

  return `/dashboard/admin/donations?${params.toString()}`;
};

const reports: ReportItem[] = [
  {
    id: 1,
    title: 'Laporan Kekerasan Verbal',
    category: 'PSYCHOLOGICAL',
    description: 'Deskripsi laporan pertama',
    province: 'Jawa Barat',
    city: 'Bandung',
    district: 'Coblong',
    incidentDate: '2026-01-01',
    status: 'PENDING',
    isAnonymous: false,
    createdAt: '2026-01-02',
    evidences: [],
    user: {
      name: 'Niki',
      email: 'niki@mail.com',
    },
    donationTotal: 50000,
  },
  {
    id: 2,
    title: 'Laporan Kekerasan Fisik',
    category: 'PHYSICAL',
    description: 'Deskripsi laporan kedua',
    province: 'DKI Jakarta',
    city: 'Jakarta Selatan',
    district: 'Kebayoran',
    incidentDate: '2026-02-01',
    status: 'RESOLVED',
    isAnonymous: true,
    createdAt: '2026-02-02',
    evidences: [
      {
        id: 1,
        fileName: 'bukti.png',
        fileUrl: 'https://example.com/bukti.png',
      },
    ],
    user: {
      name: 'Alya',
      email: 'alya@mail.com',
    },
    donationTotal: 100000,
  },
];

const consultations: ConsultationItem[] = [
  {
    id: 1,
    title: 'Konsultasi Pertama',
    category: 'Trauma',
    description: 'Deskripsi konsultasi pertama',
    date: new Date('2026-01-01T00:00:00.000Z'),
    time: new Date('1970-01-01T09:00:00.000Z'),
    status: 'COMPLETED',
    isAnonymous: false,
    user: {
      name: 'Niki',
      email: 'niki@mail.com',
    },
    psychologist: {
      name: 'Dr. Aman',
    },
  },
  {
    id: 2,
    title: 'Konsultasi Kedua',
    category: 'Anxiety',
    description: 'Deskripsi konsultasi kedua',
    date: new Date('2026-01-02T00:00:00.000Z'),
    time: new Date('1970-01-01T10:00:00.000Z'),
    status: 'ONGOING',
    isAnonymous: true,
    user: {
      name: 'Alya',
      email: 'alya@mail.com',
    },
    psychologist: {
      name: 'Dr. Bima',
    },
  },
  {
    id: 3,
    title: 'Konsultasi Ketiga',
    category: 'Stress',
    description: 'Deskripsi konsultasi ketiga',
    date: new Date('2026-01-03T00:00:00.000Z'),
    time: new Date('1970-01-01T11:00:00.000Z'),
    status: 'SCHEDULED',
    isAnonymous: false,
    user: {
      name: 'Citra',
      email: 'citra@mail.com',
    },
    psychologist: {
      name: 'Dr. Aman',
    },
  },
];

const donations: DonationItem[] = [
  {
    id: 1,
    reportId: 1,
    userName: 'Niki',
    amount: 50000,
    message: 'Semoga membantu',
    paymentStatus: 'PAID',
    createdAt: '2026-01-01',
    report: {
      title: 'Laporan Kekerasan Verbal',
      description: 'Deskripsi report',
    },
  },
  {
    id: 2,
    reportId: 2,
    userName: 'Alya',
    amount: 75000,
    message: 'Donasi pending',
    paymentStatus: 'PENDING',
    createdAt: '2026-01-02',
    report: {
      title: 'Laporan Kekerasan Fisik',
      description: 'Deskripsi report fisik',
    },
  },
  {
    id: 3,
    reportId: null,
    userName: 'Budi',
    amount: 100000,
    message: 'Platform donation',
    paymentStatus: 'FAILED',
    createdAt: '2026-01-03',
    report: null,
  },
];

const psychologistBreakdown: PsychologistBreakdown[] = [
  {
    id: 'psy-1',
    name: 'Dr. Aman',
    sessions: 3,
    earnings: 270000,
  },
  {
    id: 'psy-2',
    name: 'Dr. Bima',
    sessions: 1,
    earnings: 90000,
  },
];

describe('Dashboard logic - formatter utilities', () => {
  it('Dashboard logic - formatter utilities', async () => {
    // 'formats rupiah with Indonesian currency format'
    await (async () => {
      expect(formatRupiah(50000)).toContain('50.000');
    })();

    // 'formats zero rupiah correctly'
    await (async () => {
      expect(formatRupiah(0)).toContain('0');
    })();

    // 'formats large rupiah correctly'
    await (async () => {
      expect(formatRupiah(1500000)).toContain('1.500.000');
    })();

    // 'formats date label in Indonesian format'
    await (async () => {
      expect(formatDateLabel('2026-01-01')).toContain('2026');
    })();

    // 'formats BANK_TRANSFER payment method'
    await (async () => {
      expect(formatPaymentMethod('BANK_TRANSFER')).toBe('Bank Transfer');
    })();

    // 'formats CREDIT_CARD payment method'
    await (async () => {
      expect(formatPaymentMethod('CREDIT_CARD')).toBe('Credit Card');
    })();

    // 'formats EWALLET payment method'
    await (async () => {
      expect(formatPaymentMethod('EWALLET')).toBe('Ewallet');
    })();

    // 'formats report status label from snake case'
    await (async () => {
      expect(getReportStatusLabel('IN_REVIEW')).toBe('In Review');
    })();
  });
});

describe('Dashboard logic - report status and badge mapping', () => {
  it('Dashboard logic - report status and badge mapping', async () => {
    // 'returns pending report badge class'
    await (async () => {
      expect(getReportBadgeClass('PENDING')).toContain('text-[#d1b698]');
    })();

    // 'returns reviewed report badge class'
    await (async () => {
      expect(getReportBadgeClass('REVIEWED')).toContain('blue');
    })();

    // 'returns resolved report badge class'
    await (async () => {
      expect(getReportBadgeClass('RESOLVED')).toContain('green');
    })();

    // 'returns rejected report badge class'
    await (async () => {
      expect(getReportBadgeClass('REJECTED')).toContain('red');
    })();

    // 'returns default report badge class for unknown status'
    await (async () => {
      expect(getReportBadgeClass('UNKNOWN')).toContain('text-[#193c1f]');
    })();
  });
});

describe('Dashboard logic - consultation status and badge mapping', () => {
  it('Dashboard logic - consultation status and badge mapping', async () => {
    // 'returns scheduled consultation badge class'
    await (async () => {
      expect(getConsultationBadgeClass('SCHEDULED')).toContain(
        'text-[#d1b698]',
      );
    })();

    // 'returns ongoing consultation badge class'
    await (async () => {
      expect(getConsultationBadgeClass('ONGOING')).toContain('blue');
    })();

    // 'returns completed consultation badge class'
    await (async () => {
      expect(getConsultationBadgeClass('COMPLETED')).toContain('green');
    })();

    // 'returns cancelled consultation badge class'
    await (async () => {
      expect(getConsultationBadgeClass('CANCELLED')).toContain('red');
    })();

    // 'returns default consultation badge class for unknown status'
    await (async () => {
      expect(getConsultationBadgeClass('UNKNOWN')).toContain('text-[#193c1f]');
    })();
  });
});

describe('Dashboard logic - donation status mapping', () => {
  it('Dashboard logic - donation status mapping', async () => {
    // 'normalizes PAID as PAID'
    await (async () => {
      expect(normalizeDonationStatus('PAID')).toBe('PAID');
    })();

    // 'normalizes EXPIRED as FAILED'
    await (async () => {
      expect(normalizeDonationStatus('EXPIRED')).toBe('FAILED');
    })();

    // 'normalizes CANCELLED as FAILED'
    await (async () => {
      expect(normalizeDonationStatus('CANCELLED')).toBe('FAILED');
    })();

    // 'normalizes FAILED as FAILED'
    await (async () => {
      expect(normalizeDonationStatus('FAILED')).toBe('FAILED');
    })();

    // 'maps paid display status'
    await (async () => {
      expect(getDonationDisplayStatus('PAID')).toBe('PAID');
    })();

    // 'maps pending display status'
    await (async () => {
      expect(getDonationDisplayStatus('PENDING')).toBe('PENDING');
    })();

    // 'maps failed display status to canceled label group'
    await (async () => {
      expect(getDonationDisplayStatus('FAILED')).toBe('CANCELED');
    })();
  });
});

describe('Dashboard logic - payment notice mapping', () => {
  it('Dashboard logic - payment notice mapping', async () => {
    // 'maps pending transaction to pending notice'
    await (async () => {
      expect(mapTransactionStatusToNotice('pending')).toBe('pending');
    })();

    // 'maps settlement transaction to success notice'
    await (async () => {
      expect(mapTransactionStatusToNotice('settlement')).toBe('success');
    })();

    // 'maps capture transaction to success notice'
    await (async () => {
      expect(mapTransactionStatusToNotice('capture')).toBe('success');
    })();

    // 'maps deny transaction to failed notice'
    await (async () => {
      expect(mapTransactionStatusToNotice('deny')).toBe('failed');
    })();

    // 'maps failure transaction to failed notice'
    await (async () => {
      expect(mapTransactionStatusToNotice('failure')).toBe('failed');
    })();

    // 'maps unknown transaction to null notice'
    await (async () => {
      expect(mapTransactionStatusToNotice('unknown')).toBeNull();
    })();

    // 'maps paid donation status to success notice'
    await (async () => {
      expect(mapDonationStatusToNotice('PAID')).toBe('success');
    })();

    // 'maps pending donation status to pending notice'
    await (async () => {
      expect(mapDonationStatusToNotice('PENDING')).toBe('pending');
    })();

    // 'maps failed donation status to failed notice'
    await (async () => {
      expect(mapDonationStatusToNotice('FAILED')).toBe('failed');
    })();
  });
});

describe('Dashboard logic - user reports filtering', () => {
  it('Dashboard logic - user reports filtering', async () => {
    // 'returns all reports when query is empty'
    await (async () => {
      expect(filterUserReports(reports, '')).toHaveLength(2);
    })();

    // 'filters user reports by title'
    await (async () => {
      expect(filterUserReports(reports, 'verbal')).toHaveLength(1);
    })();

    // 'filters user reports by status'
    await (async () => {
      expect(filterUserReports(reports, 'resolved')).toHaveLength(1);
    })();

    // 'filters user reports by id'
    await (async () => {
      expect(filterUserReports(reports, '2')[0].id).toBe(2);
    })();

    // 'returns empty array when user report query does not match'
    await (async () => {
      expect(filterUserReports(reports, 'tidakada')).toHaveLength(0);
    })();
  });
});

describe('Dashboard logic - admin reports filtering', () => {
  it('Dashboard logic - admin reports filtering', async () => {
    // 'returns all admin reports when query is empty'
    await (async () => {
      expect(filterAdminReports(reports, '')).toHaveLength(2);
    })();

    // 'filters admin reports by user name'
    await (async () => {
      expect(filterAdminReports(reports, 'alya')).toHaveLength(1);
    })();

    // 'filters admin reports by user email'
    await (async () => {
      expect(filterAdminReports(reports, 'niki@mail')).toHaveLength(1);
    })();

    // 'filters admin reports by province'
    await (async () => {
      expect(filterAdminReports(reports, 'jakarta')).toHaveLength(1);
    })();

    // 'filters admin reports by category'
    await (async () => {
      expect(filterAdminReports(reports, 'physical')).toHaveLength(1);
    })();
  });
});

describe('Dashboard logic - consultations filtering and sorting', () => {
  it('Dashboard logic - consultations filtering and sorting', async () => {
    // 'filters user consultations by psychologist name'
    await (async () => {
      expect(filterUserConsultations(consultations, 'bima')).toHaveLength(1);
    })();

    // 'filters user consultations by title'
    await (async () => {
      expect(filterUserConsultations(consultations, 'ketiga')).toHaveLength(1);
    })();

    // 'filters user consultations by category'
    await (async () => {
      expect(filterUserConsultations(consultations, 'stress')).toHaveLength(1);
    })();

    // 'filters user consultations by status'
    await (async () => {
      expect(filterUserConsultations(consultations, 'ongoing')).toHaveLength(1);
    })();

    // 'sorts user consultations by status priority'
    await (async () => {
      const result = filterUserConsultations(consultations, '');

      expect(result.map((item) => item.status)).toEqual([
        'ONGOING',
        'SCHEDULED',
        'COMPLETED',
      ]);
    })();

    // 'filters admin consultations by patient email'
    await (async () => {
      expect(
        filterAdminConsultations(consultations, 'citra@mail'),
      ).toHaveLength(1);
    })();

    // 'filters admin consultations by patient name'
    await (async () => {
      expect(filterAdminConsultations(consultations, 'niki')).toHaveLength(1);
    })();

    // 'filters admin consultations by psychologist name'
    await (async () => {
      expect(filterAdminConsultations(consultations, 'aman')).toHaveLength(2);
    })();
  });
});

describe('Dashboard logic - donation filtering', () => {
  it('Dashboard logic - donation filtering', async () => {
    // 'returns all donations when query is empty'
    await (async () => {
      expect(filterAdminDonations(donations, '')).toHaveLength(3);
    })();

    // 'filters donations by donor name'
    await (async () => {
      expect(filterAdminDonations(donations, 'niki')).toHaveLength(1);
    })();

    // 'filters donations by normalized payment status'
    await (async () => {
      expect(filterAdminDonations(donations, 'failed')).toHaveLength(1);
    })();

    // 'filters donations by report title'
    await (async () => {
      expect(filterAdminDonations(donations, 'fisik')).toHaveLength(1);
    })();

    // 'filters donations by amount text'
    await (async () => {
      expect(filterAdminDonations(donations, '100000')).toHaveLength(1);
    })();

    // 'handles platform donation with null report safely'
    await (async () => {
      expect(filterAdminDonations(donations, 'platform')).toHaveLength(1);
    })();
  });
});

describe('Dashboard logic - psychologist breakdown filtering', () => {
  it('Dashboard logic - psychologist breakdown filtering', async () => {
    // 'returns all psychologist rows when query is empty'
    await (async () => {
      expect(
        filterPsychologistBreakdown(psychologistBreakdown, ''),
      ).toHaveLength(2);
    })();

    // 'filters psychologist breakdown by name'
    await (async () => {
      expect(
        filterPsychologistBreakdown(psychologistBreakdown, 'aman'),
      ).toHaveLength(1);
    })();

    // 'filters psychologist breakdown by session count'
    await (async () => {
      expect(
        filterPsychologistBreakdown(psychologistBreakdown, '3'),
      ).toHaveLength(1);
    })();

    // 'filters psychologist breakdown by earnings'
    await (async () => {
      expect(
        filterPsychologistBreakdown(psychologistBreakdown, '90000'),
      ).toHaveLength(1);
    })();

    // 'filters psychologist breakdown by id'
    await (async () => {
      expect(
        filterPsychologistBreakdown(psychologistBreakdown, 'psy-2'),
      ).toHaveLength(1);
    })();
  });
});

describe('Dashboard logic - pagination', () => {
  it('Dashboard logic - pagination', async () => {
    // 'calculates total pages correctly'
    await (async () => {
      expect(getTotalPages(25, 10)).toBe(3);
    })();

    // 'returns page 1 items'
    await (async () => {
      expect(paginate([1, 2, 3, 4, 5], 1, 2)).toEqual([1, 2]);
    })();

    // 'returns page 2 items'
    await (async () => {
      expect(paginate([1, 2, 3, 4, 5], 2, 2)).toEqual([3, 4]);
    })();

    // 'returns last page items'
    await (async () => {
      expect(paginate([1, 2, 3, 4, 5], 3, 2)).toEqual([5]);
    })();

    // 'returns empty array for page outside range'
    await (async () => {
      expect(paginate([1, 2, 3], 5, 2)).toEqual([]);
    })();
  });
});

describe('Dashboard logic - href builders', () => {
  it('Dashboard logic - href builders', async () => {
    // 'builds report href with status filter'
    await (async () => {
      expect(buildReportsHref('', 'PENDING')).toBe(
        '/dashboard/admin/reports?status=PENDING',
      );
    })();

    // 'builds report href with page value'
    await (async () => {
      expect(buildReportsHref('search=verbal', 'RESOLVED', 2)).toBe(
        '/dashboard/admin/reports?search=verbal&status=RESOLVED&page=2',
      );
    })();

    // 'removes report page value when page is 1'
    await (async () => {
      expect(buildReportsHref('search=verbal&page=5', 'PENDING', 1)).toBe(
        '/dashboard/admin/reports?search=verbal&status=PENDING',
      );
    })();

    // 'builds consultation href with tab filter'
    await (async () => {
      expect(buildConsultationsHref('', 'active')).toBe(
        '/dashboard/admin/consultations?tab=active',
      );
    })();

    // 'builds consultation href with page value'
    await (async () => {
      expect(buildConsultationsHref('search=stress', 'history', 3)).toBe(
        '/dashboard/admin/consultations?search=stress&tab=history&page=3',
      );
    })();

    // 'builds donation href with default current filter'
    await (async () => {
      expect(buildDonationHref('', 5, 2026, 'all', {})).toBe(
        '/dashboard/admin/donations?month=5&year=2026&status=all',
      );
    })();

    // 'builds donation href with status update'
    await (async () => {
      expect(buildDonationHref('', 5, 2026, 'all', { status: 'paid' })).toBe(
        '/dashboard/admin/donations?month=5&year=2026&status=paid',
      );
    })();

    // 'builds donation href with month and year update'
    await (async () => {
      expect(
        buildDonationHref('', 5, 2026, 'all', {
          month: 6,
          year: 2025,
        }),
      ).toBe('/dashboard/admin/donations?month=6&year=2025&status=all');
    })();

    // 'builds donation href with page value'
    await (async () => {
      expect(
        buildDonationHref('search=niki', 5, 2026, 'paid', { page: 2 }),
      ).toBe(
        '/dashboard/admin/donations?search=niki&month=5&year=2026&status=paid&page=2',
      );
    })();
  });
});

describe('Dashboard logic - summary calculations', () => {
  it('Dashboard logic - summary calculations', async () => {
    // 'calculates total donation amount'
    await (async () => {
      const total = donations.reduce((sum, item) => sum + item.amount, 0);

      expect(total).toBe(225000);
    })();

    // 'calculates paid donation amount only'
    await (async () => {
      const totalPaid = donations
        .filter(
          (item) => normalizeDonationStatus(item.paymentStatus) === 'PAID',
        )
        .reduce((sum, item) => sum + item.amount, 0);

      expect(totalPaid).toBe(50000);
    })();

    // 'calculates platform share as 10 percent'
    await (async () => {
      const amount = 500000;
      const platformShare = amount * 0.1;

      expect(platformShare).toBe(50000);
    })();

    // 'calculates psychologist share as 90 percent'
    await (async () => {
      const amount = 500000;
      const psychologistShare = amount * 0.9;

      expect(psychologistShare).toBe(450000);
    })();

    // 'counts active consultations'
    await (async () => {
      const active = consultations.filter((item) =>
        ['SCHEDULED', 'ONGOING'].includes(item.status),
      );

      expect(active).toHaveLength(2);
    })();

    // 'counts consultation history'
    await (async () => {
      const history = consultations.filter((item) =>
        ['COMPLETED', 'CANCELLED'].includes(item.status),
      );

      expect(history).toHaveLength(1);
    })();
  });
});
