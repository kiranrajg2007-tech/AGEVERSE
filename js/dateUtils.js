/* ==========================================================================
   AGEVERSE — Accurate Date, Leap-Year, Zodiac & Milestone Calculations
   ========================================================================== */

(function (global) {
  'use strict';

  const WEEKDAYS = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
  ];

  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const ZODIAC_SIGNS = [
    { name: 'Capricorn', symbol: '♑', element: 'Earth', range: 'Dec 22 – Jan 19', from: [12, 22], to: [1, 19] },
    { name: 'Aquarius',  symbol: '♒', element: 'Air',   range: 'Jan 20 – Feb 18', from: [1, 20],  to: [2, 18] },
    { name: 'Pisces',    symbol: '♓', element: 'Water', range: 'Feb 19 – Mar 20', from: [2, 19],  to: [3, 20] },
    { name: 'Aries',     symbol: '♈', element: 'Fire',  range: 'Mar 21 – Apr 19', from: [3, 21],  to: [4, 19] },
    { name: 'Taurus',    symbol: '♉', element: 'Earth', range: 'Apr 20 – May 20', from: [4, 20],  to: [5, 20] },
    { name: 'Gemini',    symbol: '♊', element: 'Air',   range: 'May 21 – Jun 20', from: [5, 21],  to: [6, 20] },
    { name: 'Cancer',    symbol: '♋', element: 'Water', range: 'Jun 21 – Jul 22', from: [6, 21],  to: [7, 22] },
    { name: 'Leo',       symbol: '♌', element: 'Fire',  range: 'Jul 23 – Aug 22', from: [7, 23],  to: [8, 22] },
    { name: 'Virgo',     symbol: '♍', element: 'Earth', range: 'Aug 23 – Sep 22', from: [8, 23],  to: [9, 22] },
    { name: 'Libra',     symbol: '♎', element: 'Air',   range: 'Sep 23 – Oct 22', from: [9, 23],  to: [10, 22] },
    { name: 'Scorpio',   symbol: '♏', element: 'Water', range: 'Oct 23 – Nov 21', from: [10, 23], to: [11, 21] },
    { name: 'Sagittarius', symbol: '♐', element: 'Fire', range: 'Nov 22 – Dec 21', from: [11, 22], to: [12, 21] }
  ];

  const MS_DAY = 86400000;

  /**
   * Check whether a Gregorian calendar year is a leap year.
   */
  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  }

  /**
   * Return the number of days in a given 1-indexed month (1 = Jan, 12 = Dec).
   */
  function daysInMonth(year, month1Based) {
    return new Date(year, month1Based, 0).getDate();
  }

  /**
   * Parse "YYYY-MM-DD" and optional "HH:mm" safely into local calendar fields.
   * Returns null if invalid.
   */
  function parseDateString(dateStr, timeStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (year < 1900 || year > 2100 || month < 1 || month > 12) return null;
    const maxDay = daysInMonth(year, month);
    if (day < 1 || day > maxDay) return null;

    let hour = 0;
    let minute = 0;
    if (timeStr && typeof timeStr === 'string') {
      const tm = /^(\d{2}):(\d{2})$/.exec(timeStr.trim());
      if (tm) {
        hour = Math.min(23, Math.max(0, Number(tm[1])));
        minute = Math.min(59, Math.max(0, Number(tm[2])));
      }
    }

    const date = new Date(year, month - 1, day, hour, minute, 0, 0);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return { year, month, day, hour, minute, date };
  }

  /**
   * Return today's date string in YYYY-MM-DD (local time).
   */
  function todayInputString(now = new Date()) {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /**
   * Validate a DOB string against an optional reference date.
   */
  function validateDob(dateStr, timeStr = '00:00', referenceDate = new Date()) {
    if (!dateStr) {
      return { valid: false, error: 'Please select a date of birth.' };
    }
    const parsed = parseDateString(dateStr, timeStr);
    if (!parsed) {
      return { valid: false, error: 'Please enter a valid date between 1900 and today.' };
    }
    if (parsed.date.getTime() > referenceDate.getTime()) {
      return { valid: false, error: 'Date of birth cannot be in the future.' };
    }
    return { valid: true, parsed };
  }

  /**
   * Format a Date object cleanly.
   */
  function formatDate(date, options = {}) {
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: options.short ? 'short' : 'long',
      day: 'numeric',
      ...(options.weekday ? { weekday: 'long' } : {})
    });
  }

  /**
   * Get Western Zodiac sign from 1-indexed month and day.
   */
  function getZodiacSign(month, day) {
    for (const sign of ZODIAC_SIGNS) {
      const [fm, fd] = sign.from;
      const [tm, td] = sign.to;
      if (fm > tm) {
        if ((month === fm && day >= fd) || (month === tm && day <= td)) return sign;
      } else if ((month === fm && day >= fd) || (month === tm && day <= td)) {
        return sign;
      }
    }
    return ZODIAC_SIGNS[0];
  }

  /**
   * Resolve the birthday date in a given year, honoring the leap-day rule.
   */
  function getBirthdayInYear(month, day, year, leapRule = 'feb28') {
    if (month === 2 && day === 29 && !isLeapYear(year)) {
      if (leapRule === 'mar1') {
        return { date: new Date(year, 2, 1, 0, 0, 0, 0), adjusted: true, rule: 'March 1' };
      }
      return { date: new Date(year, 1, 28, 0, 0, 0, 0), adjusted: true, rule: 'February 28' };
    }
    return { date: new Date(year, month - 1, day, 0, 0, 0, 0), adjusted: false, rule: null };
  }

  /**
   * Compute UTC-midnight day difference so Daylight Saving Time never causes off-by-one errors.
   */
  function diffCalendarDays(startDate, endDate) {
    const startUtc = Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    const endUtc = Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
    return Math.floor((endUtc - startUtc) / MS_DAY);
  }

  /**
   * Count leap years between birth year and target year (inclusive where Feb 29 has occurred).
   */
  function countLeapDaysBetween(birthDate, refDate) {
    let count = 0;
    const startY = birthDate.getFullYear();
    const endY = refDate.getFullYear();
    for (let y = startY; y <= endY; y++) {
      if (!isLeapYear(y)) continue;
      const leapDay = new Date(y, 1, 29, 0, 0, 0, 0);
      if (leapDay >= new Date(birthDate.getFullYear(), birthDate.getMonth(), birthDate.getDate()) &&
          leapDay <= new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate())) {
        count++;
      }
    }
    return count;
  }

  /**
   * Exact age breakdown including leap years and variable month lengths.
   */
  function calculateExactAge(dateStr, timeStr = '00:00', refDate = new Date(), leapRule = 'feb28') {
    const parsed = parseDateString(dateStr, timeStr);
    if (!parsed) return null;

    const birth = parsed.date;
    const now = refDate instanceof Date ? refDate : new Date(refDate);
    if (birth.getTime() > now.getTime()) return null;

    // Calendar Y/M/D difference with exact borrow across previous month lengths
    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    let days = now.getDate() - birth.getDate();

    // If current time-of-day is earlier than birth time-of-day, borrow 1 day
    const nowSecOfDay = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const birthSecOfDay = birth.getHours() * 3600 + birth.getMinutes() * 60 + birth.getSeconds();
    if (nowSecOfDay < birthSecOfDay) {
      days -= 1;
    }

    let borrowCursorYear = now.getFullYear();
    let borrowCursorMonth = now.getMonth(); // 0-indexed current month; prev month 1-indexed == borrowCursorMonth
    while (days < 0) {
      months -= 1;
      const prevMonth1Based = borrowCursorMonth === 0 ? 12 : borrowCursorMonth;
      const prevYear = borrowCursorMonth === 0 ? borrowCursorYear - 1 : borrowCursorYear;
      days += daysInMonth(prevYear, prevMonth1Based);
      borrowCursorMonth -= 1;
      if (borrowCursorMonth < 0) {
        borrowCursorMonth = 11;
        borrowCursorYear -= 1;
      }
    }

    if (months < 0) {
      years -= 1;
      months += 12;
    }

    // Exact elapsed clock units
    const elapsedMs = Math.max(0, now.getTime() - birth.getTime());
    const totalSeconds = Math.floor(elapsedMs / 1000);
    const totalMinutes = Math.floor(elapsedMs / 60000);
    const totalHours = Math.floor(elapsedMs / 3600000);
    const totalDays = Math.floor(elapsedMs / MS_DAY);
    const calendarDays = diffCalendarDays(birth, now);
    const totalWeeks = Math.floor(calendarDays / 7);
    const weekRemainderDays = calendarDays % 7;
    const totalMonths = years * 12 + months;
    const totalMonthsExact = calendarDays / 30.436875;

    // Live sub-day remainder for ticking counter
    const remSecTotal = ((nowSecOfDay - birthSecOfDay) + 86400) % 86400;
    const liveHours = Math.floor(remSecTotal / 3600);
    const liveMinutes = Math.floor((remSecTotal % 3600) / 60);
    const liveSeconds = remSecTotal % 60;

    // Next & Last birthday resolution
    const nextBdayInfo = getNextBirthday(dateStr, now, leapRule);
    const zodiac = getZodiacSign(parsed.month, parsed.day);
    const bornWeekday = WEEKDAYS[birth.getDay()];
    const leapDaysLived = countLeapDaysBetween(birth, now);

    return {
      parsed,
      years,
      months,
      days,
      liveHours,
      liveMinutes,
      liveSeconds,
      totalMonths,
      totalMonthsExact,
      totalWeeks,
      weekRemainderDays,
      totalDays: calendarDays,
      exactElapsedDays: totalDays,
      totalHours,
      totalMinutes,
      totalSeconds,
      bornWeekday,
      bornInLeapYear: isLeapYear(parsed.year),
      leapDaysLived,
      zodiac,
      nextBirthday: nextBdayInfo,
      isBirthdayToday: nextBdayInfo.isToday
    };
  }

  /**
   * Compute next birthday date, countdown breakdown, turning age, and year progress.
   */
  function getNextBirthday(dateStr, refDate = new Date(), leapRule = 'feb28') {
    const parsed = parseDateString(dateStr);
    if (!parsed) return null;

    const now = refDate instanceof Date ? refDate : new Date(refDate);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    const thisYearBday = getBirthdayInYear(parsed.month, parsed.day, now.getFullYear(), leapRule);
    const isToday = thisYearBday.date.getTime() === todayStart.getTime();

    let nextInfo;
    let lastInfo;

    if (thisYearBday.date.getTime() > todayStart.getTime()) {
      nextInfo = thisYearBday;
      lastInfo = getBirthdayInYear(parsed.month, parsed.day, now.getFullYear() - 1, leapRule);
    } else if (isToday) {
      lastInfo = thisYearBday;
      nextInfo = getBirthdayInYear(parsed.month, parsed.day, now.getFullYear() + 1, leapRule);
    } else {
      lastInfo = thisYearBday;
      nextInfo = getBirthdayInYear(parsed.month, parsed.day, now.getFullYear() + 1, leapRule);
    }

    const daysRemaining = isToday ? 0 : diffCalendarDays(todayStart, nextInfo.date);
    const msRemaining = Math.max(0, nextInfo.date.getTime() - now.getTime());
    const cdDays = isToday ? 0 : Math.floor(msRemaining / MS_DAY);
    const cdHours = isToday ? 0 : Math.floor((msRemaining % MS_DAY) / 3600000);
    const cdMins = isToday ? 0 : Math.floor((msRemaining % 3600000) / 60000);
    const cdSecs = isToday ? 0 : Math.floor((msRemaining % 60000) / 1000);

    const turningAge = isToday
      ? now.getFullYear() - parsed.year
      : nextInfo.date.getFullYear() - parsed.year;

    const yearSpanMs = Math.max(MS_DAY, nextInfo.date.getTime() - lastInfo.date.getTime());
    const yearElapsedMs = isToday ? yearSpanMs : Math.max(0, now.getTime() - lastInfo.date.getTime());
    const yearProgress = Math.min(100, (yearElapsedMs / yearSpanMs) * 100);

    return {
      date: nextInfo.date,
      weekday: WEEKDAYS[nextInfo.date.getDay()],
      formatted: formatDate(nextInfo.date, { short: false }),
      formattedShort: formatDate(nextInfo.date, { short: true }),
      isToday,
      isTomorrow: daysRemaining === 1,
      daysRemaining,
      totalHoursRemaining: isToday ? 0 : Math.floor(msRemaining / 3600000),
      countdown: { days: cdDays, hours: cdHours, minutes: cdMins, seconds: cdSecs },
      turningAge,
      yearProgress,
      leapAdjusted: nextInfo.adjusted,
      leapRuleLabel: nextInfo.rule,
      isLeapDayBirthday: parsed.month === 2 && parsed.day === 29
    };
  }

  /**
   * Generate upcoming N birthday dates with day of week and age turning.
   */
  function getUpcomingBirthdays(dateStr, count = 5, refDate = new Date(), leapRule = 'feb28') {
    const parsed = parseDateString(dateStr);
    if (!parsed) return [];
    const next = getNextBirthday(dateStr, refDate, leapRule);
    const startYear = next.date.getFullYear();
    const list = [];

    for (let i = 0; i < count; i++) {
      const y = startYear + i;
      const info = getBirthdayInYear(parsed.month, parsed.day, y, leapRule);
      list.push({
        year: y,
        date: info.date,
        formatted: formatDate(info.date, { short: true }),
        weekday: WEEKDAYS[info.date.getDay()],
        turningAge: y - parsed.year,
        adjusted: info.adjusted
      });
    }
    return list;
  }

  /**
   * Build numerical life milestones (days, weeks, months, seconds, decade birthdays).
   */
  function buildMilestones(dateStr, refDate = new Date()) {
    const parsed = parseDateString(dateStr);
    if (!parsed) return [];
    const birth = parsed.date;
    const now = refDate instanceof Date ? refDate : new Date(refDate);

    const addDays = (d) => new Date(birth.getFullYear(), birth.getMonth(), birth.getDate() + d, 0, 0, 0, 0);
    const addYears = (y) => new Date(birth.getFullYear() + y, birth.getMonth(), birth.getDate(), 0, 0, 0, 0);

    const raw = [
      { label: '1,000 Days Alive', date: addDays(1000) },
      { label: '500 Weeks Alive', date: addDays(3500) },
      { label: '5,000 Days Alive', date: addDays(5000) },
      { label: '18th Birthday (Adulthood)', date: addYears(18) },
      { label: '1,000 Weeks Alive', date: addDays(7000) },
      { label: '21st Birthday', date: addYears(21) },
      { label: '10,000 Days Alive', date: addDays(10000) },
      { label: '30th Birthday', date: addYears(30) },
      { label: '1 Billion Seconds Alive', date: new Date(birth.getTime() + 1e9 * 1000) },
      { label: '40th Birthday', date: addYears(40) },
      { label: '15,000 Days Alive', date: addDays(15000) },
      { label: '500 Months Alive', date: new Date(birth.getFullYear(), birth.getMonth() + 500, birth.getDate()) },
      { label: '50th Birthday (Golden Era)', date: addYears(50) },
      { label: '20,000 Days Alive', date: addDays(20000) },
      { label: '2 Billion Seconds Alive', date: new Date(birth.getTime() + 2e9 * 1000) },
      { label: '25,000 Days Alive', date: addDays(25000) },
      { label: '30,000 Days Alive', date: addDays(30000) }
    ];

    raw.sort((a, b) => a.date - b.date);

    let nextMarked = false;
    return raw.map((m) => {
      const done = m.date.getTime() <= now.getTime();
      const daysDiff = diffCalendarDays(now, m.date);
      let status = done ? 'done' : 'upcoming';
      if (!done && !nextMarked) {
        status = 'next';
        nextMarked = true;
      }
      return {
        ...m,
        formatted: formatDate(m.date, { short: true }),
        status,
        daysDiff
      };
    });
  }

  /**
   * Percentage of the current calendar year elapsed.
   */
  function getCalendarYearProgress(now = new Date()) {
    const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
    return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  }

  function formatNumber(n) {
    return Number(n).toLocaleString(undefined);
  }

  function pad2(n) {
    return String(Math.floor(Math.max(0, n))).padStart(2, '0');
  }

  global.Ageverse = global.Ageverse || {};
  global.Ageverse.dateUtils = {
    WEEKDAYS,
    MONTHS,
    isLeapYear,
    daysInMonth,
    parseDateString,
    todayInputString,
    validateDob,
    formatDate,
    formatNumber,
    pad2,
    getZodiacSign,
    getBirthdayInYear,
    diffCalendarDays,
    calculateExactAge,
    getNextBirthday,
    getUpcomingBirthdays,
    buildMilestones,
    getCalendarYearProgress
  };
})(window);
