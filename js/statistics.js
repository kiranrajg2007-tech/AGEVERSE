/* ==========================================================================
   AGEVERSE — Life Statistics Dashboard & Circular Progress Rings
   ========================================================================== */

(function (global) {
  'use strict';

  const d = () => global.Ageverse.dateUtils;
  const anim = () => global.Ageverse.animations;

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function render(app, animate = false) {
    const dob = app.state.profile.dob;
    const birthTime = app.state.profile.birthTime || '00:00';
    const leapRule = app.state.profile.leapRule || 'feb28';
    const empty = document.getElementById('statsEmptyState');
    const content = document.getElementById('statsContent');

    if (!dob) {
      if (empty) empty.classList.remove('is-hidden');
      if (content) content.classList.add('is-hidden');
      return;
    }

    const res = d().calculateExactAge(dob, birthTime, new Date(), leapRule);
    if (!res) return;

    if (empty) empty.classList.add('is-hidden');
    if (content) content.classList.remove('is-hidden');

    if (animate) {
      anim().animateNumber(document.getElementById('statDays'), res.totalDays, 0.9);
      anim().animateNumber(document.getElementById('statWeeks'), res.totalWeeks, 0.85);
      anim().animateNumber(document.getElementById('statMonths'), res.totalMonths, 0.8);
      anim().animateNumber(document.getElementById('statHours'), res.totalHours, 0.95);
    } else {
      setText('statDays', d().formatNumber(res.totalDays));
      setText('statWeeks', d().formatNumber(res.totalWeeks));
      setText('statMonths', d().formatNumber(res.totalMonths));
      setText('statHours', d().formatNumber(res.totalHours));
    }

    setText('statDaysPct', `${res.years} full years + ${res.months} months`);
    setText('statMinutesSub', `~${d().formatNumber(res.totalMinutes)} minutes elapsed`);

    // 1. Year of Life Ring
    const ageYearPct = res.nextBirthday.yearProgress;
    anim().setProgressRing(document.getElementById('ringAgeYear'), ageYearPct, 56);
    setText('ringAgeYearPct', `${ageYearPct.toFixed(1)}%`);
    setText('ringAgeYearDesc', `Progress toward age ${res.nextBirthday.turningAge}`);

    // 2. Current Decade Ring
    const decadeStart = Math.floor(res.years / 10) * 10;
    const decadeProgress = ((res.years - decadeStart) + res.months / 12 + res.days / 365.25) * 10;
    const decadeClamped = Math.min(100, Math.max(0, decadeProgress));
    anim().setProgressRing(document.getElementById('ringDecade'), decadeClamped, 56);
    setText('ringDecadePct', `${decadeClamped.toFixed(1)}%`);
    setText('ringDecadeDesc', `Through your ${decadeStart}s (${decadeStart}–${decadeStart + 9})`);

    // 3. Calendar Year Ring
    const calPct = d().getCalendarYearProgress(new Date());
    anim().setProgressRing(document.getElementById('ringCalendarYear'), calPct, 56);
    setText('ringCalendarYearPct', `${calPct.toFixed(1)}%`);
    setText('ringCalendarYearDesc', `${new Date().getFullYear()} elapsed so far`);

    // 4. 80-Year Illustrative Benchmark Ring
    const benchPct = Math.min(100, (res.totalDays / (80 * 365.2425)) * 100);
    anim().setProgressRing(document.getElementById('ringLifeBench'), benchPct, 56);
    setText('ringLifeBenchPct', `${benchPct.toFixed(1)}%`);
    setText('ringLifeBenchDesc', 'Illustrative 80-year milestone gauge');

    // Milestones & Spotlight
    const milestones = d().buildMilestones(dob, new Date());
    const nextMilestone = milestones.find((m) => m.status === 'next');

    const nb = res.nextBirthday;
    setText(
      'statNextBday',
      nb.isToday ? `Today! Turning ${nb.turningAge} 🎉` : `${nb.formattedShort} (${nb.daysRemaining}d left)`
    );
    setText(
      'statCurrentMilestone',
      nextMilestone ? `${nextMilestone.label} (${d().formatNumber(nextMilestone.daysDiff)}d away)` : 'Beyond 30,000 days!'
    );

    // Approximate Biological / Cosmic Estimates (clearly labeled approx.)
    setText('statHeartbeats', `~${d().formatNumber(res.totalMinutes * 72)}`);
    setText('statOrbits', (res.totalDays / 365.2425).toFixed(3));
    setText('statSleep', `~${d().formatNumber(res.totalDays * 8)} hrs`);
    setText('statBreaths', `~${d().formatNumber(res.totalMinutes * 16)}`);

    // Render Timeline List
    const listEl = document.getElementById('milestoneList');
    if (listEl) {
      listEl.innerHTML = '';
      for (const m of milestones) {
        const row = document.createElement('div');
        row.className = `milestone-row milestone-row--${m.status}`;

        const left = document.createElement('div');
        const title = document.createElement('div');
        title.className = 'milestone-row__title';
        title.textContent = m.label;

        const dt = document.createElement('div');
        dt.className = 'milestone-row__date';
        dt.textContent = m.formatted;

        left.appendChild(title);
        left.appendChild(dt);

        const badge = document.createElement('span');
        badge.className =
          m.status === 'done'
            ? 'chip chip--cyan'
            : m.status === 'next'
              ? 'chip chip--violet'
              : 'chip chip--soft mono';
        badge.textContent =
          m.status === 'done'
            ? 'Reached'
            : m.status === 'next'
              ? `Next • ${d().formatNumber(m.daysDiff)}d`
              : `In ${d().formatNumber(m.daysDiff)}d`;

        row.appendChild(left);
        row.appendChild(badge);
        listEl.appendChild(row);
      }
    }
  }

  global.Ageverse = global.Ageverse || {};
  global.Ageverse.statistics = {
    render
  };
})(window);
