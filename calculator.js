/* ==========================================================================
   AGEVERSE — Advanced Age Calculator & Birthday Countdown Engine
   ========================================================================== */

(function (global) {
  'use strict';

  const d = () => global.Ageverse.dateUtils;
  const anim = () => global.Ageverse.animations;

  let activeCalc = {
    dob: '',
    birthTime: '00:00',
    asOf: '' // '' means live current time
  };

  let lastCdSec = null;

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  /**
   * Initialize max dates and bind form events for the Calculator & Countdown views.
   */
  function init(app) {
    const todayStr = d().todayInputString();
    const calcDob = document.getElementById('calcDob');
    const calcAsOf = document.getElementById('calcAsOf');
    const calcTime = document.getElementById('calcTime');
    const calcForm = document.getElementById('calcForm');
    const calcResetBtn = document.getElementById('calcResetBtn');
    const saveAsMyDobBtn = document.getElementById('saveAsMyDobBtn');
    const addCalcToRemBtn = document.getElementById('addCalcToReminderBtn');
    const cdSelect = document.getElementById('cdPersonSelect');

    if (calcDob) {
      calcDob.max = todayStr;
      if (app.state.profile.dob) {
        calcDob.value = app.state.profile.dob;
        activeCalc.dob = app.state.profile.dob;
      }
    }
    if (calcTime && app.state.profile.birthTime) {
      calcTime.value = app.state.profile.birthTime;
      activeCalc.birthTime = app.state.profile.birthTime;
    }

    if (calcForm) {
      calcForm.addEventListener('submit', (e) => {
        e.preventDefault();
        runCalculation(app, true);
      });
    }

    if (calcResetBtn) {
      calcResetBtn.addEventListener('click', () => {
        if (calcAsOf) calcAsOf.value = '';
        activeCalc.asOf = '';
        if (activeCalc.dob) {
          runCalculation(app, false);
          anim().showToast('Synced calculator to live current time.', 'info');
        }
      });
    }

    if (saveAsMyDobBtn) {
      saveAsMyDobBtn.addEventListener('click', () => {
        if (!activeCalc.dob) return;
        app.state.profile.dob = activeCalc.dob;
        app.state.profile.birthTime = activeCalc.birthTime || '00:00';
        app.save();
        app.syncAllViews();
        anim().showToast('Saved as your primary birthday!', 'success');
      });
    }

    if (addCalcToRemBtn) {
      addCalcToRemBtn.addEventListener('click', () => {
        if (!activeCalc.dob) return;
        const remDob = document.getElementById('remDob');
        if (remDob) remDob.value = activeCalc.dob;
        app.navigate('reminders');
        const remName = document.getElementById('remName');
        if (remName) remName.focus();
        anim().showToast('Date pre-filled — enter a name to save the reminder.', 'info');
      });
    }

    if (cdSelect) {
      cdSelect.addEventListener('change', () => {
        renderCountdown(app);
      });
    }

    if (activeCalc.dob) {
      renderCalcResult(app, true);
    }
  }

  function runCalculation(app, animateCounters = true) {
    const calcDob = document.getElementById('calcDob');
    const calcTime = document.getElementById('calcTime');
    const calcAsOf = document.getElementById('calcAsOf');
    const calcError = document.getElementById('calcError');

    const dobVal = calcDob ? calcDob.value : '';
    const timeVal = calcTime && calcTime.value ? calcTime.value : '00:00';
    const asOfVal = calcAsOf ? calcAsOf.value : '';

    let refDate = new Date();
    if (asOfVal) {
      const parsedRef = d().parseDateString(asOfVal, '23:59');
      if (!parsedRef) {
        if (calcError) calcError.textContent = 'Please enter a valid "Calculate As Of" date.';
        return;
      }
      refDate = parsedRef.date;
    }

    const check = d().validateDob(dobVal, timeVal, refDate);
    if (!check.valid) {
      if (calcError) calcError.textContent = asOfVal && dobVal
        ? 'Date of birth must be valid and on or before the selected "As Of" date.'
        : check.error;
      return;
    }

    if (calcError) calcError.textContent = '';
    activeCalc = { dob: dobVal, birthTime: timeVal, asOf: asOfVal };
    renderCalcResult(app, animateCounters);
    anim().showToast('Age calculated with leap-year precision!', 'success');
  }

  function loadDobIntoCalculator(app, dob, birthTime = '00:00') {
    const calcDob = document.getElementById('calcDob');
    const calcTime = document.getElementById('calcTime');
    const calcAsOf = document.getElementById('calcAsOf');
    if (calcDob) calcDob.value = dob;
    if (calcTime) calcTime.value = birthTime;
    if (calcAsOf) calcAsOf.value = '';
    activeCalc = { dob, birthTime, asOf: '' };
    renderCalcResult(app, true);
  }

  function renderCalcResult(app, animateCounters = false) {
    const empty = document.getElementById('calcEmptyState');
    const results = document.getElementById('calcResults');
    if (!activeCalc.dob) {
      if (empty) empty.classList.remove('is-hidden');
      if (results) results.classList.add('is-hidden');
      return;
    }

    const refDate = activeCalc.asOf
      ? d().parseDateString(activeCalc.asOf, '23:59').date
      : new Date();
    const res = d().calculateExactAge(
      activeCalc.dob,
      activeCalc.birthTime,
      refDate,
      app.state.profile.leapRule
    );
    if (!res) return;

    if (empty) empty.classList.add('is-hidden');
    if (results) results.classList.remove('is-hidden');

    if (animateCounters) {
      anim().animateNumber(document.getElementById('resYears'), res.years, 0.7);
      anim().animateNumber(document.getElementById('resMonths'), res.months, 0.65);
      anim().animateNumber(document.getElementById('resDays'), res.days, 0.65);
      anim().animateNumber(document.getElementById('resTotalMonths'), res.totalMonths, 0.8);
      anim().animateNumber(document.getElementById('resTotalWeeks'), res.totalWeeks, 0.85);
      anim().animateNumber(document.getElementById('resTotalDays'), res.totalDays, 0.9);
      anim().animateNumber(document.getElementById('resTotalHours'), res.totalHours, 0.95);
    } else {
      setText('resYears', d().formatNumber(res.years));
      setText('resMonths', d().formatNumber(res.months));
      setText('resDays', d().formatNumber(res.days));
      setText('resTotalMonths', d().formatNumber(res.totalMonths));
      setText('resTotalWeeks', d().formatNumber(res.totalWeeks));
      setText('resTotalDays', d().formatNumber(res.totalDays));
      setText('resTotalHours', d().formatNumber(res.totalHours));
    }

    setText('resTotalMinutes', d().formatNumber(res.totalMinutes));
    setText('resTotalSeconds', d().formatNumber(res.totalSeconds));
    setText('resTotalMonthsDec', `${res.totalMonthsExact.toFixed(2)} exact average months`);
    setText('resWeeksRem', `Plus ${res.weekRemainderDays} day${res.weekRemainderDays === 1 ? '' : 's'}`);
    setText(
      'resLeapInfo',
      `${res.leapDaysLived} leap day${res.leapDaysLived === 1 ? '' : 's'} lived${res.bornInLeapYear ? ' • Born in leap year' : ''}`
    );

    const tickerLabel = activeCalc.asOf ? `Snapshot as of ${activeCalc.asOf}` : 'Live Age Counter';
    setText('resLiveLabel', tickerLabel);
    setText(
      'resLiveTicker',
      `${res.years}y ${res.months}m ${res.days}d ${d().pad2(res.liveHours)}h ${d().pad2(res.liveMinutes)}m ${d().pad2(res.liveSeconds)}s`
    );

    setText('resBornDay', res.bornWeekday);
    setText('resBornDateFull', d().formatDate(res.parsed.date));
    setText('resZodiac', `${res.zodiac.symbol} ${res.zodiac.name}`);
    setText('resZodiacMeta', `${res.zodiac.element} sign • ${res.zodiac.range}`);

    const nb = res.nextBirthday;
    setText('resNextBdayDate', nb.formattedShort);
    setText(
      'resNextBdayRem',
      nb.isToday
        ? `Today! Turning ${nb.turningAge} 🎉`
        : `${nb.daysRemaining} day${nb.daysRemaining === 1 ? '' : 's'} left • ${nb.weekday} (turning ${nb.turningAge})`
    );
  }

  /**
   * Populate the Birthday Countdown dropdown with My Birthday + all saved reminders.
   */
  function syncCountdownSelector(app) {
    const select = document.getElementById('cdPersonSelect');
    if (!select) return;
    const prevValue = select.value || 'self';
    select.innerHTML = '';

    const selfOpt = document.createElement('option');
    selfOpt.value = 'self';
    selfOpt.textContent = app.state.profile.dob
      ? `My Birthday (${app.state.profile.name || 'You'})`
      : 'My Birthday (Not set)';
    select.appendChild(selfOpt);

    for (const rem of app.state.reminders) {
      const opt = document.createElement('option');
      opt.value = rem.id;
      opt.textContent = `${rem.name} (${rem.tag})`;
      select.appendChild(opt);
    }

    const exists = Array.from(select.options).some((o) => o.value === prevValue);
    select.value = exists ? prevValue : 'self';
  }

  /**
   * Render the dedicated Birthday Countdown view.
   */
  function renderCountdown(app) {
    const select = document.getElementById('cdPersonSelect');
    const selectedId = select ? select.value : 'self';
    const leapRule = app.state.profile.leapRule || 'feb28';

    let targetName = `${app.state.profile.name || 'Your'}'s Next Birthday`;
    let badgeText = 'Primary Birthday';
    let targetDob = app.state.profile.dob;

    if (selectedId !== 'self') {
      const found = app.state.reminders.find((r) => r.id === selectedId);
      if (found) {
        targetName = `${found.name}'s Birthday`;
        badgeText = found.tag || 'Reminder';
        targetDob = found.dob;
      }
    }

    setText('cdBadge', badgeText);
    setText('cdPersonName', targetName);

    if (!targetDob) {
      setText('cdTargetDate', 'Set your date of birth in Age Calculator or Settings to begin.');
      setText('cdTurningAge', '—');
      setText('cdDays', '000');
      setText('cdHours', '00');
      setText('cdMins', '00');
      setText('cdSecs', '00');
      setText('cdProgressPct', '0%');
      const fill = document.getElementById('cdProgressFill');
      if (fill) fill.style.width = '0%';
      setText('cdLeapNote', '');
      setText('cdZodiac', '—');
      setText('cdBornDay', '—');
      setText('cdTotalDaysLeft', '—');
      setText('cdTotalHoursLeft', '—');
      const list = document.getElementById('cdFutureList');
      if (list) list.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem;">No birthday selected yet.</p>';
      return;
    }

    const parsed = d().parseDateString(targetDob);
    const nb = d().getNextBirthday(targetDob, new Date(), leapRule);
    const zodiac = d().getZodiacSign(parsed.month, parsed.day);
    const bornWeekday = d().WEEKDAYS[parsed.date.getDay()];

    setText(
      'cdTargetDate',
      nb.isToday
        ? `Happy Birthday! Celebrating today (${nb.weekday}, ${d().formatDate(new Date())}) 🎉`
        : `${nb.weekday}, ${nb.formatted}`
    );
    setText('cdTurningAge', `Turning ${nb.turningAge}`);

    setText('cdDays', String(nb.countdown.days).padStart(3, '0'));
    setText('cdHours', d().pad2(nb.countdown.hours));
    setText('cdMins', d().pad2(nb.countdown.minutes));

    const secEl = document.getElementById('cdSecs');
    if (secEl) {
      secEl.textContent = d().pad2(nb.countdown.seconds);
      if (lastCdSec !== nb.countdown.seconds && app.state.settings.animations) {
        secEl.classList.remove('cd-tick');
        void secEl.offsetWidth;
        secEl.classList.add('cd-tick');
      }
      lastCdSec = nb.countdown.seconds;
    }

    const pct = nb.yearProgress.toFixed(1);
    setText('cdProgressPct', `${pct}%`);
    const fill = document.getElementById('cdProgressFill');
    if (fill) fill.style.width = `${pct}%`;

    setText(
      'cdLeapNote',
      nb.isLeapDayBirthday
        ? `Leap-day birthday (Feb 29): non-leap years observed on ${nb.leapRuleLabel || (leapRule === 'mar1' ? 'March 1' : 'February 28')}.`
        : ''
    );

    setText('cdZodiac', `${zodiac.symbol} ${zodiac.name} (${zodiac.element})`);
    setText('cdBornDay', `${bornWeekday}, ${d().formatDate(parsed.date, { short: true })}`);
    setText('cdTotalDaysLeft', nb.isToday ? 'Today!' : `${d().formatNumber(nb.daysRemaining)} days`);
    setText('cdTotalHoursLeft', nb.isToday ? '0 hrs' : `${d().formatNumber(nb.totalHoursRemaining)} hrs`);

    // Render Upcoming 5 Birthdays
    const futureEl = document.getElementById('cdFutureList');
    if (futureEl) {
      const items = d().getUpcomingBirthdays(targetDob, 5, new Date(), leapRule);
      futureEl.innerHTML = '';
      for (const item of items) {
        const row = document.createElement('div');
        row.className = 'future-bday-row';

        const left = document.createElement('span');
        left.innerHTML = `<strong>${item.formatted}</strong> <span style="color:var(--text-muted)">(${item.weekday}${item.adjusted ? '*' : ''})</span>`;

        const right = document.createElement('span');
        right.className = 'chip chip--soft mono';
        right.textContent = `Age ${item.turningAge}`;

        row.appendChild(left);
        row.appendChild(right);
        futureEl.appendChild(row);
      }
    }
  }

  /**
   * Called once every second from the global app clock ticker.
   */
  function tickLive(app) {
    if (activeCalc.dob && !activeCalc.asOf) {
      const calcView = document.getElementById('view-calculator');
      if (calcView && calcView.classList.contains('is-active')) {
        renderCalcResult(app, false);
      }
    }
    const cdView = document.getElementById('view-countdown');
    if (cdView && cdView.classList.contains('is-active')) {
      renderCountdown(app);
    }
  }

  global.Ageverse = global.Ageverse || {};
  global.Ageverse.calculator = {
    init,
    loadDobIntoCalculator,
    renderCalcResult,
    syncCountdownSelector,
    renderCountdown,
    tickLive
  };
})(window);
