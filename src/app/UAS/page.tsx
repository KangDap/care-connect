'use client';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';

interface Report {
  id: number;
  title: string;
  category: string;
  province: string;
  city: string;
  createdAt: string;
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));

const ReportList = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const fetchReports = async () => {
      try {
        setIsLoading(true);
        setError('');

        const response = await fetch('/api/publicreports', {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Gagal memuat laporan');

        const data = await response.json();
        setReports(data.data || []);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Gagal memuat laporan:', err);
        setReports([]);
        setError('Gagal memuat laporan. Silakan coba lagi.');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    fetchReports();

    return () => controller.abort();
  }, []);

  if (isLoading) {
    return (
      <Card className="rounded-3xl py-16 text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-[#193c1f]" />
        <p className="mt-4 text-xs font-black uppercase tracking-widest text-[#8ea087]">
          Memuat Laporan ...
        </p>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="rounded-3xl border-dashed py-16 text-center">
        <p role="alert" className="font-bold text-red-600">
          {error}
        </p>
        <Button
          type="button"
          variant="outline"
          className="mx-auto mt-4"
          onClick={() => window.location.reload()}
        >
          Muat Ulang
        </Button>
      </Card>
    );
  }

  if (reports.length === 0) {
    return (
      <Card className="rounded-3xl border-dashed py-16 text-center">
        <p className="font-bold">Tidak ada laporan yang ditemukan.</p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {reports.map((report) => (
        <Link
          key={report.id}
          href={`/publicreports/${report.id}`}
          className="group block"
        >
          <Card className="h-full rounded-3xl p-6 transition-all duration-300 hover:border-[#193c1f] hover:shadow-xl">
            <p className="text-[11px] font-black uppercase tracking-widest text-[#8ea087]">
              {report.category} - {formatDate(report.createdAt)}
            </p>
            <h3 className="mt-2 text-lg font-black leading-tight">
              {report.title}
            </h3>
            <p className="mt-2 text-sm font-medium text-[#8ea087]">
              {report.city}, {report.province}
            </p>
          </Card>
        </Link>
      ))}
    </div>
  );
};

export default function UAS() {
  return (
    <div className="min-h-screen bg-[#f7f3ed] font-sans text-[#193c1f]">
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 md:py-12">
        <ReportList />
      </main>
    </div>
  );
}
