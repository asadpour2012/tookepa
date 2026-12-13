export default function ProfilePage() {
  // TODO (P76): دریافت داده واقعی از بک‌اند با JWT
  const mockUser = {
    phone: '09123456789',
    role: 'STUDENT',
    name: 'کاربر مهمان',
  };

  return (
    <main className="min-h-screen p-6">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">پروفایل کاربری</h1>

        <div className="card mb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-brand-primary text-white flex items-center justify-center text-2xl font-bold">
              {mockUser.name.charAt(0)}
            </div>
            <div>
              <p className="font-bold text-lg">{mockUser.name}</p>
              <p className="text-sm text-gray-500" dir="ltr">
                {mockUser.phone}
              </p>
              <p className="text-xs text-gray-400">نقش: {mockUser.role}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="font-bold mb-4">به‌زودی</h2>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>• ارزیابی استعداد (فاز ۱ — P77)</li>
            <li>• برنامه‌ریزی رشد فردی (فاز ۲ — تصمیم ۴۱)</li>
            <li>• دستیار هوش مصنوعی (فاز ۲ — تصمیم ۴۲)</li>
          </ul>
        </div>
      </div>
    </main>
  );
}