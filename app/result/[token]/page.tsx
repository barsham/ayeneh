import {summaryUrl} from '@/lib/summary';
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { env } from "cloudflare:workers";
import { readSharedResult, RESULT_ORIGIN } from "@/lib/result-links";
import { ResultsView } from "@/app/results-view";

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'نتیجهٔ آزمون | آینه',
  description: 'مشاهدهٔ نتیجهٔ ذخیره‌شدهٔ پرسش‌نامهٔ خودشناسی آینه.',
  robots: { index: false, follow: false, noarchive: true, nosnippet: true, noimageindex: true },
  referrer: 'no-referrer',
};

export default async function SavedResult({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await readSharedResult(env.DB, token, env.RESULT_LINK_SIGNING_KEY);
  if (!result) notFound();

  return <main className="inner saved-result">
    <header className="result-header">
      <a className="brand" href="/" rel="noreferrer" aria-label="آینه؛ شروع آزمون جدید"><img src="/favicon.svg" alt="" />آینه</a>
      <a className="help" href="/" rel="noreferrer">شروع آزمون جدید</a>
    </header>
    <section className="results">
      <p className="receipt">نتیجهٔ ثبت‌شده</p>
      <ResultsView shareUrl={await summaryUrl('quiz',token,env.RESULT_LINK_SIGNING_KEY)} name={result.name} submittedAt={result.submittedAt} scores={result.scores} answers={result.answers} resultUrl={`${RESULT_ORIGIN}/result/${token}`} />
    </section>
  </main>;
}
