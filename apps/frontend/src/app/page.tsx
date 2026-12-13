import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <div className="max-w-2xl">
        <h1 className="text-4xl md:text-6xl font-bold text-brand-primary mb-4">
          tookepa
        </h1>
        <p className="text-xl md:text-2xl text-gray-700 mb-2 font-medium">
          تست نگیر، مسیرت را بساز.
        </p>
        <p className="text-base md:text-lg text-gray-500 mb-8">
          پلتفرم استعدادیابی و مسیرسنجی برای کودکان، نوجوانان و جوانان
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/login" className="btn-primary">
            شروع کنید
          </Link>
          <Link
            href="/about"
            className="px-6 py-3 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-100 transition-colors"
          >
            درباره ما
          </Link>
        </div>
      </div>
      <footer className="absolute bottom-6 text-sm text-gray-400">
        © ۲۰۲۶ tookepa — تمام حقوق محفوظ است
      </footer>
    </main>
  );
}