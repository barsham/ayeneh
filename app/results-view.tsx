"use client";

import {Pattern} from '@/app/insights';
import {Share} from "./share";
import { useId, useRef, useState } from "react";
import { Check, ChevronDown, Copy, Link2, Printer, RotateCcw } from "lucide-react";
import { Profile, types } from "./profile";
import statements from "@/lib/statements.json";

const fa = (value: number) => String(value).replace(/[0-9]/g, digit => "۰۱۲۳۴۵۶۷۸۹"[+digit]);
const labels = ['کاملاً مخالفم', 'مخالفم', 'بی‌طرف', 'موافقم', 'کاملاً موافقم'];

export type ResultsViewProps = {
  name: string;
  scores: number[];
  answers: number[] | null;
  submittedAt?: string;
  shareUrl?: string;
  resultUrl?: string;
  onNewTest?: () => void;
  disabled?: boolean;
};

function ResultLink({ url }: { url: string }) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState('');

  async function copy() {
    setCopied(false);
    setMessage('');
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setMessage('پیوند کپی شد.');
    } catch {
      field.current?.focus();
      field.current?.select();
      setMessage('کپی خودکار انجام نشد. پیوند انتخاب‌شده را کپی کنید.');
    }
  }

  return <section className="result-link" aria-labelledby={`${id}-heading`}>
    <h2 id={`${id}-heading`}><Link2 size={19} aria-hidden="true" />پیوند کامل، فقط برای خودتان</h2>
    <p id={`${id}-notice`}>این پیوند را نگه دارید تا هر زمان خواستید نتیجه را دوباره ببینید. هر کسی این پیوند را داشته باشد می‌تواند نام، امتیازها و پاسخ‌های ثبت‌شده را مشاهده کند.</p>
    <div className="result-link-controls">
      <input ref={field} type="text" readOnly value={url} dir="ltr" aria-label="پیوند صفحهٔ این نتیجه" aria-describedby={`${id}-notice`} spellCheck={false} onFocus={event => event.currentTarget.select()} />
      <button type="button" className="back" onClick={copy}>{copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}{copied ? 'کپی شد' : 'کپی پیوند کامل'}</button>
    </div>
    <p className="copy-message" role="status" aria-live="polite">{message}</p>
  </section>;
}

export function ResultsView({ shareUrl, name, scores, answers, submittedAt, resultUrl, onNewTest, disabled = false }: ResultsViewProps) {
  const order = scores.map((_, index) => index).sort((left, right) => scores[right] - scores[left]);
  const best = Math.max(...scores);
  const hasAnswers = Array.isArray(answers) && answers.length === 72 && answers.every(value => Number.isInteger(value) && value >= 1 && value <= 5);

  return <>
    <h1 id="title" tabIndex={-1}>نتیجهٔ آزمون <bdi>{name}</bdi></h1>
    {submittedAt && <p className="result-date">زمان ثبت به وقت ملبورن: <bdi>{submittedAt}</bdi></p>}
    <p className="context">برای خودشناسی • اعتبار علمی این تمرین به‌طور مستقل بررسی نشده و نتیجه کاربرد تشخیصی ندارد.</p>
    {shareUrl && <Share url={shareUrl}/>}
    {resultUrl && <details className="full-link"><summary>نگهداری پیوند کامل همراه با نام و پاسخ‌ها</summary><ResultLink url={resultUrl} /></details>}
    <a className="policy" href="/privacy" target="_blank" rel="noreferrer">حریم خصوصی و درخواست حذف</a>
    <Profile scores={scores} order={order} /><Pattern scores={scores}/>
    <a className="extra" href="/spectrum" target="_blank" rel="noreferrer">بررسی چهار طیف MBTI با ۱۲ پرسش مستقل ←</a>
    <h2>امتیازهای شما از بیشترین به کمترین</h2>
    <p className="explain">امتیاز هر کهن‌الگو جمع شش پاسخ است و از ۶ تا ۳۰ تغییر می‌کند. {hasAnswers ? 'برای دیدن توضیح و پاسخ‌ها، روی نام هر الگو بزنید.' : 'برای دیدن توضیح، روی نام هر الگو بزنید.'}</p>
    {!hasAnswers && <p className="answers-unavailable">برای این آزمون فقط امتیازهای نهایی ذخیره شده‌اند؛ پاسخ‌های تک‌تک پرسش‌ها در دسترس نیستند.</p>}
    <div className="table">{order.map(index => {
      const score = scores[index];
      return <details className={best === score && scores.some(value => value !== best) ? 'best' : ''} key={index}>
        <summary><span>{types[index][0]}</span><i aria-hidden="true"><b style={{ width: score * 100 / 30 + '%' }} /></i><strong>{fa(score)} از ۳۰</strong><ChevronDown size={18} aria-hidden="true" /></summary>
        <div className="meaning"><strong>{types[index][1]}</strong><p>{types[index][2]}</p><p className="prompt">{types[index][3]}</p></div>
        {hasAnswers && answers && <div className="rows">{Array.from({ length: 6 }, (_, row) => {
          const question = Math.floor(index / 3) * 18 + index % 3 + 3 * row;
          return <p key={question}><span>{fa(question + 1)}. {statements[question]}</span><b>{fa(answers[question])} · {labels[answers[question] - 1]}</b></p>;
        })}</div>}
      </details>;
    })}</div>
    <nav className="result-actions" aria-label="کارهای مربوط به نتیجه">
      {onNewTest ? <button className="back" type="button" disabled={disabled} onClick={onNewTest}><RotateCcw size={17} aria-hidden="true" />آزمون جدید</button> : <a className="back" href="/" rel="noreferrer"><RotateCcw size={17} aria-hidden="true" />آزمون جدید</a>}
      <button className="primary" type="button" onClick={() => window.print()}><Printer size={19} aria-hidden="true" />چاپ یا ذخیرهٔ نتیجه</button>
    </nav>
  </>;
}
