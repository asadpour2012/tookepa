// P140: Landing page — Liquid Glass Agency (SEO-friendly, RTL)
import Link from 'next/link';

export const metadata = {
  title: 'tookepa — تست نگیر، مسیرت را بساز',
  description: 'پلتفرم استعدادیابی و مسیرسنجی برای نوجوانان. با ارزیابی علمی، مسیر عملیاتی رسیدن به شغل مناسب را کشف کنید.',
  openGraph: {
    title: 'tookepa — مسیرت را بساز',
    description: 'ارزیابی علمی استعداد و علاقه، مسیر عملیاتی رسیدن به شغل.',
    locale: 'fa_IR',
  },
};

export default function HomePage() {
  return (
    <main className="min-h-screen bg-black text-white" dir="rtl">
      {/* Hero */}
      <section className="relative flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <div className="liquid-glass mb-8 rounded-full px-4 py-2 text-xs">
          <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-black">جدید</span>
          بتای عمومی tookepa آغاز شد
        </div>
        <h1 className="mb-6 text-6xl font-light leading-[0.9] tracking-tight md:text-7xl lg:text-[5.5rem]">
          تست نگیر،
          <br />
          <span className="italic">مسیرت را بساز</span>
        </h1>
        <p className="mb-10 max-w-xl text-lg font-light text-white/60">
          با ارزیابی علمی استعداد و علاقه، مسیر عملیاتی رسیدن به شغل یا کسب‌وکار مناسب را کشف کنید.
        </p>
        <div className="flex gap-4">
          <Link
            href="/invite"
            className="liquid-glass-strong rounded-full px-6 py-3 text-sm font-medium text-white"
          >
            درخواست دعوت بتا
          </Link>
          <Link href="/login" className="rounded-full px-6 py-3 text-sm text-white/70">
            ورود
          </Link>
        </div>
      </section>

      {/* About */}
      <section className="mx-auto max-w-4xl px-4 py-32">
        <div className="liquid-glass rounded-3xl p-12">
          <h2 className="mb-6 text-4xl font-light">درباره tookepa</h2>
          <p className="text-lg font-light leading-relaxed text-white/70">
            tookepa یک پلتفرم استعدادیابی است که با ارزیابی علمی (RIASEC) و تحلیل شکاف،
            مسیر عملیاتی رشد فردی و شغلی را برای نوجوانان و جوانان ترسیم می‌کند.
            ما به جای «تست»، «مسیر» می‌سازیم.
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-32">
        <h2 className="mb-16 text-center text-4xl font-light">چه چیزی دریافت می‌کنید</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { title: 'ارزیابی ۶ بُعدی', desc: '۶۰ سوال علمی RIASEC — استعداد و علاقه شما را دقیق می‌سنجد.' },
            { title: 'گزارش تحلیلی', desc: 'گزارش شخصی‌سازی‌شده با تحلیل شکاف و نقشه ۹۰ روزه.' },
            { title: 'پیگیری رشد', desc: 'داشبورد اختصاصی برای پیگیری پیشرفت و مسیر شغلی.' },
          ].map((f) => (
            <div key={f.title} className="liquid-glass rounded-2xl p-8">
              <h3 className="mb-3 text-xl font-medium">{f.title}</h3>
              <p className="text-sm font-light leading-relaxed text-white/60">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-3xl px-4 py-32 text-center">
        <div className="liquid-glass rounded-3xl p-12">
          <h2 className="mb-4 text-3xl font-light">آماده شروع هستید؟</h2>
          <p className="mb-8 text-white/60">همین حالا درخواست دعوت بتا ثبت کنید.</p>
          <Link
            href="/invite"
            className="liquid-glass-strong inline-block rounded-full px-8 py-4 text-sm font-medium"
          >
            شروع کنید
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10 py-8 text-center text-xs text-white/40">
        © ۲۰۲۶ tookepa — تمامی حقوق محفوظ است.
      </footer>
    </main>
  );
}