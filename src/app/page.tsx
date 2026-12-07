import { ArticleCard } from '@/components/article/article-card';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import Carousel from '@/components/carousel';
import { PublicHeader } from '@/components/public-header';
import {
  ArticleStatus,
  PaymentStatus,
  ReportStatus,
} from '@/generated/prisma/enums';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import type { ArticleListItem } from '@/types/article';
import { headers } from 'next/headers';
import Link from 'next/link';
import React from 'react';

const paymentEnabled = process.env.NEXT_PUBLIC_PAYMENT_ENABLED === 'true';

export const dynamic = 'force-dynamic';

type LandingPageData = {
  totalReports: number;
  totalConsultations: number;
  totalDonationAmount: number;
  recentArticles: ArticleListItem[];
};

const toIso = (value: Date | null) => (value ? value.toISOString() : null);

async function getLandingSession() {
  try {
    return await auth.api.getSession({ headers: await headers() });
  } catch (e) {
    const err = e as { message?: string; digest?: string };
    if (
      err?.message?.includes('Dynamic server usage') ||
      err?.digest === 'DYNAMIC_SERVER_USAGE'
    ) {
      throw e;
    }
    console.error('Failed to get session:', e);
    return null;
  }
}

async function getLandingPageData(): Promise<LandingPageData> {
  try {
    const [totalReports, totalConsultations, paidDonations, articles] =
      await Promise.all([
        prisma.report.count({ where: { status: ReportStatus.RESOLVED } }),
        prisma.consultation.count(),
        paymentEnabled
          ? prisma.donation.aggregate({
              _sum: { amount: true },
              where: { paymentStatus: PaymentStatus.PAID },
            })
          : Promise.resolve(null),
        prisma.article.findMany({
          take: 3,
          where: { status: ArticleStatus.PUBLISHED },
          orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
          select: {
            id: true,
            title: true,
            summary: true,
            categoryId: true,
            imageUrl: true,
            status: true,
            publishedAt: true,
            createdAt: true,
            updatedAt: true,
            category: true,
          },
        }),
      ]);

    // Same shape as the Article API response (dates as ISO strings).
    const recentArticles: ArticleListItem[] = articles.map((article) => ({
      ...article,
      publishedAt: toIso(article.publishedAt),
      createdAt: article.createdAt.toISOString(),
      updatedAt: article.updatedAt.toISOString(),
      category: {
        ...article.category,
        createdAt: article.category.createdAt.toISOString(),
        updatedAt: article.category.updatedAt.toISOString(),
      },
    }));

    return {
      totalReports,
      totalConsultations,
      totalDonationAmount: Number(paidDonations?._sum.amount || 0),
      recentArticles,
    };
  } catch (error) {
    console.error('Failed to fetch landing page data:', error);
    return {
      totalReports: 0,
      totalConsultations: 0,
      totalDonationAmount: 0,
      recentArticles: [],
    };
  }
}

export default async function LandingPage() {
  const session = await getLandingSession();
  const isLoggedIn = !!session?.user;
  const userRole = (session?.user as { role?: string })?.role;
  const {
    totalReports,
    totalConsultations,
    totalDonationAmount,
    recentArticles,
  } = await getLandingPageData();

  const formattedDonations = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(totalDonationAmount);

  return (
    <div className="font-sans antialiased bg-[#f7f3ed] text-[#193c1f] min-h-screen">
      <PublicHeader />

      {/* Hero Section */}
      <section className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-8 px-4 py-12 sm:px-6 md:py-16 lg:px-12 lg:py-20 xl:flex-row xl:gap-10 xl:py-24">
        <div className="w-full xl:w-1/2 flex flex-col items-center text-center xl:items-start xl:text-left">
          <h1 className="mb-6 bg-gradient-to-r from-[#193c1f] to-[#d1b698] bg-clip-text text-4xl font-black leading-[1.08] text-transparent sm:text-5xl md:text-6xl lg:mb-8 lg:text-7xl xl:text-[88px]">
            You are <span className="text-[#d1b698]">not alone</span>
          </h1>
          <p className="mb-8 text-base text-[#193c1f] sm:text-lg lg:mb-12 lg:text-xl">
            Connecting individuals with professional help, reporting resources,
            and a supportive community to ensure safety and well-being. Your
            healing starts with a single step.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap justify-center xl:justify-start items-center gap-3 lg:gap-4 w-full sm:w-auto">
            {userRole === 'PSYCHOLOGIST' ? (
              <Button
                disabled
                className="h-full rounded-lg bg-[#8ea087]/50 px-5 py-3 w-full sm:w-auto text-sm sm:px-6 sm:text-base lg:px-10 lg:py-4 lg:text-lg"
                title="Psychologists cannot create consultations"
              >
                Consult Now
              </Button>
            ) : (
              <Link
                href={isLoggedIn ? '/consultation' : '/login'}
                className="w-full sm:w-auto"
              >
                <Button
                  variant="secondary"
                  className="h-full w-full rounded-lg px-5 py-3 text-sm sm:px-6 sm:text-base xl:w-auto xl:px-10 xl:py-4 xl:text-lg"
                >
                  Consult Now
                </Button>
              </Link>
            )}
            <Link
              href={isLoggedIn ? '/report' : '/login'}
              className="w-full sm:w-auto"
            >
              <Button
                variant="outline"
                className="w-full rounded-lg border-[#8ea087] bg-[#d0d5cb] px-5 py-3 text-sm sm:px-6 sm:text-base xl:w-auto xl:px-10 xl:py-4 xl:text-lg"
              >
                Report Incident
              </Button>
            </Link>
            {paymentEnabled ? (
              <Link
                href={isLoggedIn ? '/donation' : '/login'}
                className="w-full sm:w-auto"
              >
                <Button
                  variant="outline"
                  className="h-full w-full rounded-lg border-[#d1b698] bg-[#f7f3ed] px-5 py-3 text-sm sm:px-6 sm:text-base xl:w-auto xl:px-10 xl:py-4 xl:text-lg"
                >
                  Donate
                </Button>
              </Link>
            ) : (
              <Link href="/campaign" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  className="h-full w-full rounded-lg border-[#d1b698] bg-[#f7f3ed] px-5 py-3 text-sm sm:px-6 sm:text-base xl:w-auto xl:px-10 xl:py-4 xl:text-lg"
                >
                  Explore Campaign
                </Button>
              </Link>
            )}
          </div>
        </div>
        {/* Right side Hero Graphic */}
        <Carousel />
      </section>

      {/* Stats Section */}
      <section className="bg-[#ede4d8] px-4 py-12 sm:px-6 md:px-12 md:py-20">
        <div
          className={`mx-auto grid gap-4 sm:grid-cols-2 md:gap-6 lg:gap-8 ${
            paymentEnabled ? 'max-w-[1440px] lg:grid-cols-3' : 'max-w-4xl'
          }`}
        >
          <Card className="rounded-2xl border-b-4 border-[#8ea087] bg-[#f7f3ed] p-6 text-center md:p-8 lg:p-12">
            <p className="text-[#193c1f] font-semibold mb-2 opacity-80">
              Reports Published
            </p>
            <h2 className="mb-4 text-4xl font-black text-[#193c1f] md:text-6xl">
              {totalReports}
            </h2>
            <div className="w-16 h-1 bg-[#8ea087] mx-auto rounded-full"></div>
          </Card>
          <Card className="rounded-2xl border-b-4 border-[#8ea087] bg-[#f7f3ed] p-6 text-center md:p-8 lg:p-12">
            <p className="text-[#193c1f] font-semibold mb-2 opacity-80">
              Consultation Handled
            </p>
            <h2 className="mb-4 text-4xl font-black text-[#193c1f] md:text-6xl">
              {totalConsultations}
            </h2>
            <div className="w-16 h-1 bg-[#d1b698] mx-auto rounded-full"></div>
          </Card>
          {paymentEnabled && (
            <Card className="rounded-2xl border-b-4 border-[#8ea087] bg-[#f7f3ed] p-6 text-center sm:col-span-2 md:p-8 lg:col-span-1 lg:p-12">
              <p className="text-[#193c1f] font-semibold mb-2 opacity-80">
                Community Donations
              </p>
              <h2
                className="mb-4 text-2xl font-black text-[#193c1f] md:text-3xl lg:text-4xl xl:text-5xl"
                title={formattedDonations}
              >
                {formattedDonations}
              </h2>
              <div className="w-16 h-1 bg-[#8ea087] mx-auto rounded-full"></div>
            </Card>
          )}
        </div>
      </section>

      {/* Support Methods Section */}
      <section className="mx-auto max-w-[1440px] px-4 pb-12 pt-16 text-center sm:px-6 md:px-12 md:pb-16 md:pt-32">
        <h2 className="mb-4 text-3xl font-black text-[#193c1f] sm:text-4xl md:mb-6 md:text-5xl">
          How we support you
        </h2>
        <p className="mx-auto mb-10 max-w-2xl text-sm text-[#193c1f] opacity-80 sm:text-base md:mb-20">
          Comprehensive tools designed to provide safety, healing, and community
          support in a confidential environment.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <Card className="flex flex-col items-start gap-4 rounded-2xl bg-[#f7f3ed] p-6 text-left md:p-8">
            <div className="w-12 h-12 bg-[#ede4d8] rounded-lg flex items-center justify-center text-[#8ea087]">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15.182 15.182a4.5 4.5 0 0 1-6.364 0M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75Zm-.375 0h.008v.015h-.008V9.75Zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75Zm-.375 0h.008v.015h-.008V9.75Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                ></path>
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-[#193c1f]">Consultation</h3>
            <p className="text-[#193c1f] opacity-80">
              One-on-one sessions with certified mental health professionals.
            </p>
          </Card>
          <Card className="flex flex-col items-start gap-4 rounded-2xl bg-[#f7f3ed] p-6 text-left md:p-8">
            <div className="w-12 h-12 bg-[#ede4d8] rounded-lg flex items-center justify-center text-[#8ea087]">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 9v3.75m0-10.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.75c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.75h-.152c-3.196 0-6.1-1.249-8.25-3.286Zm0 13.036h.008v.008H12v-.008Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                ></path>
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-[#193c1f]">Reporting</h3>
            <p className="text-[#193c1f] opacity-80">
              Secure and anonymous incident reporting for community safety.
            </p>
          </Card>
          <Card className="flex flex-col items-start gap-4 rounded-2xl bg-[#f7f3ed] p-6 text-left md:p-8">
            <div className="w-12 h-12 bg-[#ede4d8] rounded-lg flex items-center justify-center text-[#8ea087]">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                ></path>
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-[#193c1f]">Forum</h3>
            <p className="text-[#193c1f] opacity-80">
              Peer-led discussions and shared experiences in a moderated space.
            </p>
          </Card>
          <Card className="flex flex-col items-start gap-4 rounded-2xl bg-[#f7f3ed] p-6 text-left md:p-8">
            <div className="w-12 h-12 bg-[#ede4d8] rounded-lg flex items-center justify-center text-[#8ea087]">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M21 11.25v8.25a1.5 1.5 0 0 1-1.5 1.5H4.5a1.5 1.5 0 0 1-1.5-1.5v-8.25m18 0-9-6.75-9 6.75m18 0V4.5a1.5 1.5 0 0 0-1.5-1.5H4.5A1.5 1.5 0 0 0 3 4.5v6.75m18 0-9 6.75-9-6.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                ></path>
              </svg>
            </div>
            {paymentEnabled ? (
              <>
                <h3 className="text-2xl font-bold text-[#193c1f]">Donation</h3>
                <p className="text-[#193c1f] opacity-80">
                  Fund mental health initiatives and support those in need.
                </p>
              </>
            ) : (
              <>
                <h3 className="text-2xl font-bold text-[#193c1f]">Campaign</h3>
                <p className="text-[#193c1f] opacity-80">
                  Join a community initiative that brings meaningful support to
                  people who need it.
                </p>
              </>
            )}
          </Card>
        </div>
      </section>

      {/* Recent Articles Section */}
      <section className="mx-auto max-w-[1440px] px-4 pb-20 pt-10 sm:px-6 md:px-12 md:pb-32 md:pt-16">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between md:mb-12">
          <h2 className="text-3xl font-black text-[#193c1f] md:text-4xl">
            Recent Articles
          </h2>
          <Link
            className="text-[#8ea087] font-bold flex items-center gap-2 hover:text-[#193c1f] transition-colors"
            href={isLoggedIn ? '/forums/articles' : '/login'}
          >
            View Archive
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                strokeLinecap="round"
                strokeLinejoin="round"
              ></path>
            </svg>
          </Link>
        </div>
        {recentArticles.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {recentArticles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                href={isLoggedIn ? `/forums/articles/${article.id}` : '/login'}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-3xl bg-white p-8 text-center text-sm font-medium text-[#193c1f]/60">
            No articles have been published yet.
          </p>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-[#d0d5cb] bg-[#f7f3ed] px-4 pb-10 pt-14 sm:px-6 md:px-12 md:pb-12 md:pt-24">
        <div className="mx-auto mb-12 grid max-w-[1440px] grid-cols-1 gap-10 md:mb-20 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2 mb-8">
              <div className="w-8 h-8 bg-[#d0d5cb] rounded flex items-center justify-center text-[#193c1f]">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.744c0 5.578 4.5 10.13 10.125 10.13 5.625 0 10.125-4.552 10.125-10.13 0-1.494-.273-2.925-.77-4.244a11.959 11.959 0 0 1-8.355-3.212Z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  ></path>
                </svg>
              </div>
              <span className="text-xl font-bold text-[#193c1f]">
                CareConnect
              </span>
            </div>
            <p className="text-[#193c1f] opacity-80 mb-8 max-w-sm">
              HealHub&apos;s CareConnect is dedicated to fostering a safe
              digital ecosystem for mental health and incident reporting.
            </p>
          </div>
          <div className="lg:col-span-4">
            <h4 className="text-xl font-bold text-[#193c1f] mb-8">Contact</h4>
            <ul className="space-y-4 text-[#193c1f] opacity-80">
              <li className="flex items-center gap-3">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  ></path>
                </svg>
                support.careconnect@gmail.com
              </li>
            </ul>
          </div>
        </div>
        <div className="text-center text-[#193c1f] opacity-50 border-t border-[#d0d5cb] pt-12">
          © 2026 CareConnect. All rights reserved. A HealHub Initiative.
        </div>
      </footer>
    </div>
  );
}
