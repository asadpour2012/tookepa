// اصل معماری ۲: لایه انتزاعی برای واسط‌های خارجی (همان الگوی LlmProvider)
// تصمیم ۲۲: OTP با کاوه‌نگار — ولی از طریق این اینترفیس، نه مستقیم
export interface OtpProvider {
  send(phone: string, code: string): Promise<void>;
  verify(phone: string, code: string): Promise<boolean>;
}

export const OTP_PROVIDER = Symbol('OTP_PROVIDER');