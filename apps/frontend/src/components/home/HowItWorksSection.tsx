const steps = [
  { number: '۱', title: 'ارزیابی رایگان', description: 'در ۱۵ دقیقه، استعدادها و علاقه‌هایت را کشف کن.' },
  { number: '۲', title: 'دریافت گزارش', description: 'تحلیل شکاف + نقشه ۹۰ روزه برای رسیدن به شغل رؤیایی.' },
  { number: '۳', title: 'شروع مسیر', description: 'گام‌به‌گام نقشه را اجرا کن و پیشرفتت را دنبال کن.' },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-24 bg-gradient-to-b from-black to-purple-950/20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-white">چطور کار می‌کند؟</h2>
          <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">در سه گام ساده، مسیر شغلی‌ات را کشف کن.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="text-center">
              <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center text-2xl font-bold text-white">
                {step.number}
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">{step.title}</h3>
              <p className="text-gray-400">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}