const features = [
  { icon: '🧭', title: 'تحلیل شکاف', description: 'دقیقاً می‌فهمی برای رسیدن به شغل رؤیایی‌ات چه شکاف‌هایی داری.' },
  { icon: '🗺️', title: 'نقشه ۹۰ روزه', description: 'یک برنامه گام‌به‌گام و عملی برای پر کردن شکاف‌ها در ۹۰ روز.' },
  { icon: '💼', title: 'بانک شغلی بومی', description: 'بیش از ۲۰۰ شغل با اطلاعات درآمد، تقاضا و مسیر ورود در بازار ایران.' },
  { icon: '📊', title: 'پیگیری پیشرفت', description: 'پیشرفتت را در طول زمان دنبال کن و نقشه‌ات را به‌روز کن.' },
  { icon: '🔬', title: 'پشتوانه علمی', description: 'بر اساس ابزارهای معتبر روان‌سنجی (RIASEC، پنج‌عاملی).' },
  { icon: '🔒', title: 'حریم خصوصی', description: 'داده‌های تو محفوظ است و هرگز فروخته نمی‌شود.' },
];

export function FeaturesSection() {
  return (
    <section id="features" className="py-24 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-gray-900">
            چرا <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">tookepa</span>؟
          </h2>
          <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
            تست، محصول نیست. تحلیل شکاف و نقشه مسیر، محصول است.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div key={index} className="p-6 bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-lg hover:border-purple-500/50 transition">
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
              <p className="text-gray-600">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}