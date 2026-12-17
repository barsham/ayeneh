export default function ResultNotFound() {
  return <main className="inner saved-result">
    <header className="result-header"><a className="brand" href="/" rel="noreferrer"><img src="/favicon.svg" alt="" />آینه</a></header>
    <section className="results result-missing">
      <h1>نتیجه پیدا نشد</h1>
      <p>نتیجه‌ای با این پیوند پیدا نشد. لطفاً پیوند کامل را بررسی کنید یا از فرستنده بخواهید آن را دوباره بفرستد.</p>
      <a className="back" href="/" rel="noreferrer">شروع آزمون جدید</a>
    </section>
  </main>;
}
