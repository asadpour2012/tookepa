import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-black/90 border-t border-white/10 py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* برند */}
          <div>
            <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              tookepa
            </Link>
            <p className="mt-4 text-sm text-gray-400">
              پلتفرم استعدادیابی، مسیرسنجی و رشد فردی. تست نگیر، مسیرت را بساز.
            </p>
          </div>

          {/* لینک‌های محصول */}
          <div>
            <h4 className="font-semibold text-white mb-4">محصول</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="#features" className="hover:text-white transition">ویژگی‌ها</Link></li>
              <li><Link href="#how-it-works" className="hover:text-white transition">نحوه کار</Link></li>
              <li><Link href="/sample-report" className="hover:text-white transition">نمونه گزارش</Link></li>
              <li><Link href="/pricing" className="hover:text-white transition">قیمت‌گذاری</Link></li>
            </ul>
          </div>

          {/* لینک‌های پشتیبانی */}
          <div>
            <h4 className="font-semibold text-white mb-4">پشتیبانی</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/faq" className="hover:text-white transition">سوالات متداول</Link></li>
              <li><Link href="/contact" className="hover:text-white transition">تماس با ما</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition">حریم خصوصی</Link></li>
              <li><Link href="/terms" className="hover:text-white transition">شرایط استفاده</Link></li>
            </ul>
          </div>

          {/* شبکه‌های اجتماعی */}
          <div>
            <h4 className="font-semibold text-white mb-4">ما را دنبال کنید</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><a href="https://instagram.com/tookepa" target="_blank" rel="noopener noreferrer" className="hover:text-white transition">اینستاگرام</a></li>
              <li><a href="https://t.me/tookepa" target="_blank" rel="noopener noreferrer" className="hover:text-white transition">تلگرام</a></li>
              <li><a href="https://linkedin.com/company/tookepa" target="_blank" rel="noopener noreferrer" className="hover:text-white transition">لینکدین</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-white/10 text-center text-sm text-gray-500">
          <p>© ۲۰۲۶ tookepa. تمامی حقوق محفوظ است.</p>
          <p className="mt-2 text-xs">
            این پلتفرم یک ابزار خودشناسی و برنامه‌ریزی است و جایگزین تشخیص بالینی یا مشاوره تخصصی روان‌شناسی نیست.
          </p>
        </div>
      </div>
    </footer>
  );
}