import Link from 'next/link';

export function CTASection() {
  return (
    <section className="py-24 bg-black">
      <div className="container mx-auto px-4">
        <div className="relative p-12 rounded-3xl bg-gradient-to-r from-purple-900/50 to-pink-900/50 border border-purple-500/30 text-center overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold text-white">آماده‌ای مسیرت را بسازی؟</h2>
            <p className="mt-4 text-lg text-gray-300 max-w-2xl mx-auto">
              همین حالا ارزیابی رایگان را شروع کن و اولین گام را به سوی آینده‌ای روشن‌تر بردار.
            </p>
            <Link href="/register" className="inline-block mt-8 px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full text-lg font-semibold hover:opacity-90 transition shadow-lg shadow-purple-500/30">
              شروع رایگان
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}