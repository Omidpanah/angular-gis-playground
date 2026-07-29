import { Pipe, PipeTransform } from '@angular/core';

/**
 * تبدیل تاریخ میلادی به شمسی + فرمت‌دهی داینامیک
 *
 * توکن‌های قابل استفاده در فرمت:
 *   YYYY  -> سال چهار رقمی        (۱۴۰۵)
 *   YY    -> سال دو رقمی          (۰۵)
 *   MM    -> ماه دو رقمی          (۰۲)
 *   M     -> ماه بدون صفر ابتدایی (۲)
 *   MMMM  -> نام کامل ماه         (اردیبهشت)
 *   DD    -> روز دو رقمی          (۱۲)
 *   D     -> روز بدون صفر ابتدایی (۱۲)
 *   dddd  -> نام کامل روز هفته    (دوشنبه)
 *   ddd   -> نام کوتاه روز هفته   (دوش)
 *   HH    -> ساعت دو رقمی (24h)   (۱۲)
 *   mm    -> دقیقه دو رقمی        (۲۰)
 *   ss    -> ثانیه دو رقمی        (۰۵)
 *
 * مثال‌های استفاده:
 *   {{ someDate | persianDate }}
 *     => دوشنبه ۱۴۰۵/۰۲/۱۲ - ۱۲:۲۰
 *
 *   {{ someDate | persianDate:'YYYY/MM/DD' }}
 *     => ۱۴۰۵/۰۲/۱۲
 *
 *   {{ someDate | persianDate:'dddd D MMMM YYYY' }}
 *     => دوشنبه ۱۲ اردیبهشت ۱۴۰۵
 */
@Pipe({
  name: 'persianDate',
  standalone: true,
  pure: true,
})
export class PersianDatePipe implements PipeTransform {
  private static readonly WEEK_DAYS_FULL = [
    'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه',
  ];
  private static readonly WEEK_DAYS_SHORT = [
    'یک', 'دو', 'سه', 'چهار', 'پنج', 'جمعه', 'شنبه',
  ];
  private static readonly MONTH_NAMES = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
  ];

  transform(
    value: Date | string | number | null | undefined,
    format: string = 'dddd YYYY/MM/DD - HH:mm'
  ): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }

    const date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) {
      return '';
    }

    const jalali = this.gregorianToJalali(
      date.getFullYear(),
      date.getMonth() + 1,
      date.getDate()
    );

    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const dayOfWeek = date.getDay(); // 0 = یکشنبه ... 6 = شنبه

    const tokens: Record<string, string> = {
      YYYY: this.pad(jalali.jy, 4),
      YY: this.pad(jalali.jy % 100, 2),
      MMMM: PersianDatePipe.MONTH_NAMES[jalali.jm - 1],
      MM: this.pad(jalali.jm, 2),
      M: String(jalali.jm),
      DD: this.pad(jalali.jd, 2),
      D: String(jalali.jd),
      dddd: PersianDatePipe.WEEK_DAYS_FULL[dayOfWeek],
      ddd: PersianDatePipe.WEEK_DAYS_SHORT[dayOfWeek],
      HH: this.pad(hours, 2),
      mm: this.pad(minutes, 2),
      ss: this.pad(seconds, 2),
    };

    // جایگزینی طولانی‌ترین توکن‌ها اول (تا مثلا MMMM قبل از MM جایگزین بشه)
    const orderedKeys = Object.keys(tokens).sort((a, b) => b.length - a.length);
    const pattern = new RegExp(orderedKeys.join('|'), 'g');

    const result = format.replace(pattern, matched => tokens[matched]);

    return this.toPersianDigits(result);
  }

  /** الگوریتم استاندارد تبدیل میلادی به جلالی (بدون نیاز به کتابخانه خارجی) */
  private gregorianToJalali(gy: number, gm: number, gd: number) {
    const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    let gy2 = gm > 2 ? gy + 1 : gy;
    let days =
      355666 +
      365 * gy +
      Math.floor((gy2 + 3) / 4) -
      Math.floor((gy2 + 99) / 100) +
      Math.floor((gy2 + 399) / 400) +
      gd +
      g_d_m[gm - 1];

    let jy = -1595 + 33 * Math.floor(days / 12053);
    days %= 12053;
    jy += 4 * Math.floor(days / 1461);
    days %= 1461;

    if (days > 365) {
      jy += Math.floor((days - 1) / 365);
      days = (days - 1) % 365;
    }

    let jm: number;
    let jd: number;
    if (days < 186) {
      jm = 1 + Math.floor(days / 31);
      jd = 1 + (days % 31);
    } else {
      jm = 7 + Math.floor((days - 186) / 30);
      jd = 1 + ((days - 186) % 30);
    }

    return { jy, jm, jd };
  }

  private pad(num: number, size: number): string {
    return String(num).padStart(size, '0');
  }

  private toPersianDigits(input: string): string {
    const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    return input.replace(/[0-9]/g, digit => persianDigits[Number(digit)]);
  }
}