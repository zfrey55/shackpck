import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import {
  REDEMPTIONS_PER_PAGE,
  emailStatusLabel,
  formatEastern,
  parseRedemptionsPage,
  redemptionDetails,
} from '@/lib/redemption-admin';
import { requireAdminPage } from '@/lib/require-admin';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Redemption requests | Admin | ShackPack',
  robots: { index: false, follow: false },
};

const COLUMNS = ['Date', 'Name', 'Email', 'Phone', 'Whatnot username', 'Code', 'Order number', 'Team email'];

/**
 * Read-only list of redemption card requests, newest first. Gated server-side
 * on the DATABASE role before anything is queried. No edit, delete or status.
 */
export default async function AdminRedemptionsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  await requireAdminPage('/admin/redemptions');
  const page = parseRedemptionsPage(searchParams);

  // One extra row says whether there is a next page.
  const found = await prisma.contactInquiry.findMany({
    where: { reason: 'REDEMPTION' },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (page - 1) * REDEMPTIONS_PER_PAGE,
    take: REDEMPTIONS_PER_PAGE + 1,
    select: {
      id: true,
      createdAt: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      whatnotHandle: true,
      lineDetails: true,
      emailSent: true,
      emailError: true,
    },
  });
  const rows = found.slice(0, REDEMPTIONS_PER_PAGE);
  const hasNext = found.length > REDEMPTIONS_PER_PAGE;

  return (
    <main className="container py-10">
      <Link href="/admin" className="text-sm text-slate-400 hover:text-gold">← Admin dashboard</Link>
      <h1 className="mt-2 text-3xl font-bold">Redemption requests</h1>
      <p className="mt-1 text-sm text-slate-400">
        Newest first. Highlighted requests did not reach the team by email, so check them here.
      </p>

      {rows.length === 0 ? (
        <p className="py-12 text-center text-slate-400">
          {page === 1 ? 'No redemption requests yet.' : 'No requests on this page.'}
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-slate-700">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/60 text-slate-400">
              <tr>
                {COLUMNS.map((c) => (
                  <th key={c} scope="col" className="whitespace-nowrap px-3 py-2 font-medium">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const { redemptionCode, whatnotOrderNumber } = redemptionDetails(r.lineDetails);
                return (
                  <tr
                    key={r.id}
                    data-undelivered={r.emailSent ? undefined : ''}
                    className={`border-t border-slate-800 align-top ${r.emailSent ? '' : 'bg-amber-500/10'}`}
                  >
                    <td className="whitespace-nowrap px-3 py-2">{formatEastern(r.createdAt)}</td>
                    <td className="px-3 py-2">{r.firstName} {r.lastName}</td>
                    <td className="px-3 py-2">{r.email}</td>
                    <td className="whitespace-nowrap px-3 py-2">{r.phone ?? '-'}</td>
                    <td className="px-3 py-2">{r.whatnotHandle ?? '-'}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono">{redemptionCode ?? '-'}</td>
                    <td className="px-3 py-2 font-mono">{whatnotOrderNumber ?? '-'}</td>
                    <td className={`px-3 py-2 ${r.emailSent ? 'text-slate-300' : 'font-semibold text-amber-300'}`}>
                      {emailStatusLabel(r.emailSent, r.emailError)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {(page > 1 || hasNext) && (
        <nav aria-label="Pages" className="mt-4 flex items-center gap-4 text-sm">
          {page > 1 && <Link href={`/admin/redemptions?page=${page - 1}`} className="text-gold hover:underline">← Newer</Link>}
          <span className="text-slate-400">Page {page}</span>
          {hasNext && <Link href={`/admin/redemptions?page=${page + 1}`} className="text-gold hover:underline">Older →</Link>}
        </nav>
      )}
    </main>
  );
}
