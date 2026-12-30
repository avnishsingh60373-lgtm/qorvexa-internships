import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { API_BASE } from '../../lib/api';
import { buildMetadata } from '../../lib/seo';

export const revalidate = 60;

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Top Builders Leaderboard',
    description:
      'Discover top Qorvexa builders earning verified project-based internship certificates.',
    path: '/leaderboard',
  });
}

async function getLeaderboard() {
  try {
    const res = await fetch(`${API_BASE}/public/leaderboard`, { next: { revalidate: 60 } });
    if (!res.ok) return { leaders: [], totalValidCerts: 0, totalActiveTracks: 0 };
    return await res.json();
  } catch {
    return { leaders: [], totalValidCerts: 0, totalActiveTracks: 0 };
  }
}

export default async function LeaderboardPage() {
  const { leaders = [], totalValidCerts = 0, totalActiveTracks = 0 } = await getLeaderboard();
  const trackLabel = totalActiveTracks > 0 ? `${Math.floor(totalActiveTracks / 10) * 10}+` : '200+';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumbs items={[{ label: 'Leaderboard' }]} />

      <div className="relative overflow-hidden text-white rounded-2xl p-8 shadow-xl border border-white/15 qrx-tidewell-hero qrx-ent-fade-up">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-flow-1 opacity-80" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-3 py-1 rounded-full">
              Hall of Builders
            </span>
            <h1 className="text-3xl font-extrabold qrx-text-track-1">Top Builders Leaderboard</h1>
            <p className="text-sm text-slate-200 max-w-xl">
              Public rankings of verified students completing real GitHub internship tracks. No emails or private data are displayed.
            </p>
          </div>
          <div className="flex gap-3 text-center">
            <div className="qrx-glass-pill rounded-xl px-4 py-2.5">
              <p className="text-xl font-extrabold text-white">{totalValidCerts}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-200">Verified Certs</p>
            </div>
            <div className="qrx-glass-pill rounded-xl px-4 py-2.5">
              <p className="text-xl font-extrabold text-white">{trackLabel}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-200">Live Tracks</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {leaders.length === 0 ? (
          <div className="p-10 text-center space-y-4">
            <p className="text-4xl" aria-hidden="true">🏆</p>
            <h2 className="text-lg font-extrabold text-[#0a1526]">Claim the #1 Spot!</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Be the first builder to finish 3 GitHub project phases and earn a verified Qorvexa certificate to appear on the public leaderboard.
            </p>
            <Link
              href="/internships"
              className="inline-flex items-center qrx-btn-coral px-6 py-2.5 rounded-full text-sm font-bold"
            >
              Browse {trackLabel} Internships →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                  <th className="p-4">Rank</th>
                  <th className="p-4">Builder</th>
                  <th className="p-4">University / College</th>
                  <th className="p-4 text-center">Certificates</th>
                  <th className="p-4 text-center">Streak</th>
                  <th className="p-4 text-right">Portfolio</th>
                </tr>
              </thead>
              <tbody>
                {leaders.map((leader, idx) => {
                  const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                  return (
                    <tr
                      key={`${leader.portfolioCode || leader.name}-${idx}`}
                      className={`border-b border-slate-100 hover:bg-slate-50/70 ${idx < 3 ? 'bg-amber-50/25' : ''}`}
                    >
                      <td className="p-4 font-extrabold text-[#0a1526] text-base whitespace-nowrap">
                        {medal}
                      </td>
                      <td className="p-4 font-bold text-[#0a1526]">{leader.name}</td>
                      <td className="p-4 text-slate-600 text-xs sm:text-sm">{leader.college}</td>
                      <td className="p-4 text-center">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800">
                          {leader.certCount}
                        </span>
                      </td>
                      <td className="p-4 text-center text-xs font-bold text-slate-700">
                        {leader.streak > 0 ? `${leader.streak}d` : '—'}
                      </td>
                      <td className="p-4 text-right">
                        {leader.portfolioCode ? (
                          <Link
                            href={`/portfolio/${encodeURIComponent(leader.portfolioCode)}`}
                            className="text-xs font-bold text-cyan-700 hover:underline"
                          >
                            View ↗
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
