/* ==========================================================================
   AGEVERSE — Main Application Controller & Live Clock Orchestrator
   ========================================================================== */

(function (global) {
  'use strict';

  const VALID_VIEWS = ['home', 'calculator', 'countdown', 'reminders', 'statistics', 'settings'];

  const app = {
    state: null,
    activeView: 'home',
    confirmCallback: null,
    clockTimer: null,
    notifTimer: null,

    save() {
      global.Ageverse.storage.save(this.state);
    },

    init() {
      const storage = global.Ageverse.storage;
      const three = global.Ageverse.threeScene;
      const anim = global.Ageverse.animations;
      const notif = global.Ageverse.notifications;
      const d = global.Ageverse.dateUtils;

      this.state = storage.load();

      // Apply theme & animation settings right away
      this.applyTheme(this.state.settings.theme);
      this.applyAnimations(this.state.settings.animations, false);

      // Initialize max dates
      const todayStr = d.todayInputString();
      const quickDob = document.getElementById('quickDobInput');
      const setDob = document.getElementById('setDob');
      if (quickDob) quickDob.max = todayStr;
      if (setDob) setDob.max = todayStr;

      // Initialize 3D background & card tilt
      three.init();
      three.setEnabled(this.state.settings.animations);
      anim.bindTiltCards();

      // Bind global UI interactions
      this.bindNavigation();
      this.bindModals();
      this.bindHomeQuickForm();
      this.bindThemeButtons();
      this.bindSettings();

      // Initialize feature modules
      global.Ageverse.calculator.init(this);
      global.Ageverse.reminders.init(this);
      notif.updatePermissionUI();

      // Sync UI with saved state
      this.syncAllViews(false);

      // Live clocks & periodic birthday alert checker
      this.updateLiveClocks();
      this.clockTimer = setInterval(() => this.onTick(), 1000);
      this.notifTimer = setInterval(() => {
        notif.checkBirthdaysToday(this.state, () => this.save(), anim.showToast);
      }, 60000);

      // Respect hash route if present
      const initialHash = (window.location.hash || '').replace('#', '');
      const initialView = VALID_VIEWS.includes(initialHash) ? initialHash : 'home';

      // Launch loader & reveal initial view
      anim.runLoader(() => {
        this.navigate(initialView, false);
        notif.checkBirthdaysToday(this.state, () => this.save(), anim.showToast);
      });
    },

    onTick() {
      this.updateLiveClocks();
      this.updateHomeLiveStats();
      global.Ageverse.calculator.tickLive(this);
      global.Ageverse.reminders.tickLive(this);
    },

    applyTheme(theme) {
      const normalized = theme === 'light' ? 'light' : 'dark';
      this.state.settings.theme = normalized;
      document.documentElement.setAttribute('data-theme', normalized);

      const label = document.getElementById('sidebarThemeLabel');
      if (label) label.textContent = normalized === 'light' ? 'Light Mode' : 'Dark Mode';

      const toggle = document.getElementById('toggleTheme');
      if (toggle) toggle.checked = normalized === 'light';
    },

    toggleTheme() {
      const next = this.state.settings.theme === 'dark' ? 'light' : 'dark';
      this.applyTheme(next);
      this.save();
      global.Ageverse.animations.showToast(
        next === 'light' ? 'Switched to Light Mode.' : 'Switched to Dark Mode.',
        'info'
      );
    },

    applyAnimations(enabled, notifyScene = true) {
      this.state.settings.animations = Boolean(enabled);
      global.Ageverse.animations.setEnabled(this.state.settings.animations);
      if (notifyScene) {
        global.Ageverse.threeScene.setEnabled(this.state.settings.animations);
      }
      const toggle = document.getElementById('toggleAnimations');
      if (toggle) toggle.checked = this.state.settings.animations;
    },

    bindThemeButtons() {
      const sidebarBtn = document.getElementById('sidebarThemeBtn');
      const mobileBtn = document.getElementById('mobileThemeBtn');
      if (sidebarBtn) sidebarBtn.addEventListener('click', () => this.toggleTheme());
      if (mobileBtn) mobileBtn.addEventListener('click', () => this.toggleTheme());
    },

    bindNavigation() {
      const sidebar = document.getElementById('sidebar');
      const backdrop = document.getElementById('sidebarBackdrop');
      const menuBtn = document.getElementById('mobileMenuBtn');

      const closeDrawer = () => {
        sidebar?.classList.remove('is-open');
        backdrop?.classList.remove('is-open');
        menuBtn?.setAttribute('aria-expanded', 'false');
      };

      document.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-nav]');
        if (!trigger) return;
        const target = trigger.getAttribute('data-nav');
        if (VALID_VIEWS.includes(target)) {
          this.navigate(target, true);
          closeDrawer();
        }
      });

      if (menuBtn) {
        menuBtn.addEventListener('click', () => {
          const opening = !sidebar.classList.contains('is-open');
          sidebar.classList.toggle('is-open', opening);
          backdrop.classList.toggle('is-open', opening);
          menuBtn.setAttribute('aria-expanded', String(opening));
        });
      }

      if (backdrop) {
        backdrop.addEventListener('click', closeDrawer);
      }

      window.addEventListener('hashchange', () => {
        const hash = (window.location.hash || '').replace('#', '');
        if (VALID_VIEWS.includes(hash) && hash !== this.activeView) {
          this.navigate(hash, false);
        }
      });
    },

    navigate(viewId, updateHash = true) {
      if (!VALID_VIEWS.includes(viewId)) viewId = 'home';
      this.activeView = viewId;

      document.querySelectorAll('.view').forEach((v) => {
        v.classList.toggle('is-active', v.dataset.view === viewId);
      });

      document.querySelectorAll('.nav__item').forEach((item) => {
        item.classList.toggle('is-active', item.dataset.nav === viewId);
      });

      if (updateHash) {
        history.replaceState(null, '', '#' + viewId);
      }

      // Render fresh view-specific content
      if (viewId === 'home') this.renderHomeDashboard(true);
      if (viewId === 'calculator') global.Ageverse.calculator.renderCalcResult(this, true);
      if (viewId === 'countdown') {
        global.Ageverse.calculator.syncCountdownSelector(this);
        global.Ageverse.calculator.renderCountdown(this);
      }
      if (viewId === 'reminders') global.Ageverse.reminders.renderList(this);
      if (viewId === 'statistics') global.Ageverse.statistics.render(this, true);
      if (viewId === 'settings') this.syncSettingsForm();

      window.scrollTo({ top: 0, behavior: 'smooth' });
      const activeEl = document.getElementById(`view-${viewId}`);
      global.Ageverse.animations.animateViewEnter(activeEl);
    },

    bindHomeQuickForm() {
      const form = document.getElementById('quickDobForm');
      const input = document.getElementById('quickDobInput');
      const err = document.getElementById('quickDobError');

      if (!form || !input) return;

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = input.value;
        const check = global.Ageverse.dateUtils.validateDob(val);
        if (!check.valid) {
          if (err) err.textContent = check.error;
          return;
        }
        if (err) err.textContent = '';
        this.state.profile.dob = val;
        this.save();
        global.Ageverse.calculator.loadDobIntoCalculator(this, val, this.state.profile.birthTime || '00:00');
        this.syncAllViews(true);
        global.Ageverse.animations.showToast('Dashboard synchronized to your birthday!', 'success');
        global.Ageverse.notifications.checkBirthdaysToday(
          this.state,
          () => this.save(),
          global.Ageverse.animations.showToast
        );
      });
    },

    bindSettings() {
      const profileForm = document.getElementById('profileForm');
      const toggleTheme = document.getElementById('toggleTheme');
      const toggleAnim = document.getElementById('toggleAnimations');
      const toggleAutoNotify = document.getElementById('toggleAutoNotify');
      const enableNotifBtn = document.getElementById('setEnableNotifBtn');
      const testNotifBtn = document.getElementById('setTestNotifBtn');
      const clearDataBtn = document.getElementById('clearDataBtn');
      const notif = global.Ageverse.notifications;
      const anim = global.Ageverse.animations;

      if (profileForm) {
        profileForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const name = (document.getElementById('setName')?.value || '').trim() || 'Explorer';
          const dob = document.getElementById('setDob')?.value || '';
          const birthTime = document.getElementById('setTime')?.value || '00:00';
          const leapRule = document.getElementById('setLeapRule')?.value || 'feb28';
          const err = document.getElementById('profileError');

          if (dob) {
            const check = global.Ageverse.dateUtils.validateDob(dob, birthTime);
            if (!check.valid) {
              if (err) err.textContent = check.error;
              return;
            }
          }
          if (err) err.textContent = '';

          this.state.profile = { name, dob, birthTime, leapRule };
          this.save();
          if (dob) {
            global.Ageverse.calculator.loadDobIntoCalculator(this, dob, birthTime);
          }
          this.syncAllViews(false);
          anim.showToast('Profile settings saved!', 'success');
          notif.checkBirthdaysToday(this.state, () => this.save(), anim.showToast);
        });
      }

      if (toggleTheme) {
        toggleTheme.addEventListener('change', () => {
          this.applyTheme(toggleTheme.checked ? 'light' : 'dark');
          this.save();
        });
      }

      if (toggleAnim) {
        toggleAnim.addEventListener('change', () => {
          this.applyAnimations(toggleAnim.checked, true);
          this.save();
          anim.showToast(
            toggleAnim.checked ? 'Animations & 3D scene enabled.' : 'Animations paused for performance.',
            'info'
          );
        });
      }

      if (toggleAutoNotify) {
        toggleAutoNotify.addEventListener('change', () => {
          this.state.settings.autoNotify = toggleAutoNotify.checked;
          this.save();
          anim.showToast(
            toggleAutoNotify.checked ? 'Auto birthday checks enabled.' : 'Auto birthday checks disabled.',
            'info'
          );
        });
      }

      if (enableNotifBtn) {
        enableNotifBtn.addEventListener('click', async () => {
          const res = await notif.requestPermission();
          notif.updatePermissionUI();
          if (res === 'granted') anim.showToast('Browser notifications granted!', 'success');
          else if (res === 'denied') anim.showToast('Notifications blocked in browser settings.', 'error');
        });
      }

      if (testNotifBtn) {
        testNotifBtn.addEventListener('click', () => {
          if (notif.getPermission() === 'granted') {
            notif.sendNotification('AGEVERSE Test Notification ✦', 'Everything is configured and ready!', 'ageverse-settings-test');
            anim.showToast('Test notification sent!', 'success');
          } else {
            anim.showToast('Request permission first for desktop alerts (in-app alerts active).', 'info');
          }
        });
      }

      if (clearDataBtn) {
        clearDataBtn.addEventListener('click', () => {
          this.confirmAction(
            'Clear All Saved Data',
            'This will permanently remove your profile, saved birthday reminders, and preferences from LocalStorage. Continue?',
            () => {
              this.state = global.Ageverse.storage.clear();
              this.applyTheme(this.state.settings.theme);
              this.applyAnimations(this.state.settings.animations, true);
              const calcDob = document.getElementById('calcDob');
              if (calcDob) calcDob.value = '';
              global.Ageverse.calculator.loadDobIntoCalculator(this, '', '00:00');
              this.syncAllViews(false);
              anim.showToast('All saved AGEVERSE data cleared.', 'info');
            }
          );
        });
      }
    },

    syncSettingsForm() {
      const setName = document.getElementById('setName');
      const setDob = document.getElementById('setDob');
      const setTime = document.getElementById('setTime');
      const setLeapRule = document.getElementById('setLeapRule');
      const toggleTheme = document.getElementById('toggleTheme');
      const toggleAnim = document.getElementById('toggleAnimations');
      const toggleAutoNotify = document.getElementById('toggleAutoNotify');

      if (setName) setName.value = this.state.profile.name || 'Explorer';
      if (setDob) setDob.value = this.state.profile.dob || '';
      if (setTime) setTime.value = this.state.profile.birthTime || '00:00';
      if (setLeapRule) setLeapRule.value = this.state.profile.leapRule || 'feb28';
      if (toggleTheme) toggleTheme.checked = this.state.settings.theme === 'light';
      if (toggleAnim) toggleAnim.checked = this.state.settings.animations;
      if (toggleAutoNotify) toggleAutoNotify.checked = this.state.settings.autoNotify;
      global.Ageverse.notifications.updatePermissionUI();
    },

    syncAllViews(animate = false) {
      const greetingName = document.getElementById('homeGreetingName');
      if (greetingName) greetingName.textContent = this.state.profile.name || 'Explorer';

      const quickDob = document.getElementById('quickDobInput');
      if (quickDob && this.state.profile.dob) quickDob.value = this.state.profile.dob;

      this.renderHomeDashboard(animate);
      global.Ageverse.calculator.syncCountdownSelector(this);
      global.Ageverse.calculator.renderCountdown(this);
      global.Ageverse.reminders.renderList(this);
      global.Ageverse.reminders.renderHomeUpcoming(this);
      global.Ageverse.statistics.render(this, animate);
      this.syncSettingsForm();
    },

    updateLiveClocks() {
      const now = new Date();
      let h = now.getHours();
      const period = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      const timeStr = `${String(h12).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      const dateStr = now.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      const heroClock = document.getElementById('heroClock');
      const heroPeriod = document.getElementById('heroClockPeriod');
      const heroDate = document.getElementById('heroDate');
      const sidebarClock = document.getElementById('sidebarClock');
      const sidebarDate = document.getElementById('sidebarDate');

      if (heroClock) heroClock.textContent = timeStr;
      if (heroPeriod) heroPeriod.textContent = period;
      if (heroDate) heroDate.textContent = dateStr;
      if (sidebarClock) sidebarClock.textContent = `${timeStr} ${period}`;
      if (sidebarDate) sidebarDate.textContent = dateStr;
    },

    renderHomeDashboard(animate = false) {
      const d = global.Ageverse.dateUtils;
      const anim = global.Ageverse.animations;
      const dob = this.state.profile.dob;
      const empty = document.getElementById('homeAgeEmpty');
      const pop = document.getElementById('homeAgePopulated');

      // Always update calendar year ring
      const calPct = d.getCalendarYearProgress(new Date());
      anim.setProgressRing(document.getElementById('homeYearRing'), calPct, 50);
      const pctEl = document.getElementById('homeYearRingPct');
      if (pctEl) pctEl.textContent = `${Math.round(calPct)}%`;

      if (!dob) {
        if (empty) empty.classList.remove('is-hidden');
        if (pop) pop.classList.add('is-hidden');
        ['homeStatDays', 'homeStatWeeks', 'homeStatMonths', 'homeStatHours'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.textContent = '—';
        });
        ['homeCdDays', 'homeCdHours', 'homeCdMins', 'homeCdSecs'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.textContent = '--';
        });
        const t = document.getElementById('homeCdTarget');
        if (t) t.textContent = 'Set your birthday to activate countdown';
        const turn = document.getElementById('homeCdTurning');
        if (turn) turn.textContent = '—';
        const ms = document.getElementById('homeNextMilestone');
        if (ms) ms.textContent = 'Enter DOB to unlock';
        const msDate = document.getElementById('homeNextMilestoneDate');
        if (msDate) msDate.textContent = '—';
        return;
      }

      const res = d.calculateExactAge(dob, this.state.profile.birthTime || '00:00', new Date(), this.state.profile.leapRule);
      if (!res) return;

      if (empty) empty.classList.add('is-hidden');
      if (pop) pop.classList.remove('is-hidden');

      if (animate) {
        anim.animateNumber(document.getElementById('homeYears'), res.years, 0.7);
        anim.animateNumber(document.getElementById('homeMonths'), res.months, 0.65);
        anim.animateNumber(document.getElementById('homeDays'), res.days, 0.65);
        anim.animateNumber(document.getElementById('homeStatDays'), res.totalDays, 0.85);
        anim.animateNumber(document.getElementById('homeStatWeeks'), res.totalWeeks, 0.8);
        anim.animateNumber(document.getElementById('homeStatMonths'), res.totalMonths, 0.75);
        anim.animateNumber(document.getElementById('homeStatHours'), res.totalHours, 0.9);
      } else {
        document.getElementById('homeYears').textContent = d.formatNumber(res.years);
        document.getElementById('homeMonths').textContent = d.formatNumber(res.months);
        document.getElementById('homeDays').textContent = d.formatNumber(res.days);
        document.getElementById('homeStatDays').textContent = d.formatNumber(res.totalDays);
        document.getElementById('homeStatWeeks').textContent = d.formatNumber(res.totalWeeks);
        document.getElementById('homeStatMonths').textContent = d.formatNumber(res.totalMonths);
        document.getElementById('homeStatHours').textContent = d.formatNumber(res.totalHours);
      }

      document.getElementById('homeStatDaysSub').textContent = `${res.leapDaysLived} leap days experienced`;
      document.getElementById('homeZodiac').textContent = `${res.zodiac.symbol} ${res.zodiac.name}`;
      document.getElementById('homeBornDay').textContent = `Born ${res.bornWeekday}`;
      document.getElementById('homeLiveSeconds').textContent = `${d.formatNumber(res.totalSeconds)}s lived`;

      const nb = res.nextBirthday;
      document.getElementById('homeCdDays').textContent = d.pad2(nb.countdown.days);
      document.getElementById('homeCdHours').textContent = d.pad2(nb.countdown.hours);
      document.getElementById('homeCdMins').textContent = d.pad2(nb.countdown.minutes);
      document.getElementById('homeCdSecs').textContent = d.pad2(nb.countdown.seconds);
      document.getElementById('homeCdTarget').textContent = nb.isToday
        ? 'Happy Birthday! Celebrating today 🎉'
        : `${nb.weekday}, ${nb.formattedShort}`;
      document.getElementById('homeCdTurning').textContent = `Turns ${nb.turningAge}`;

      const milestones = d.buildMilestones(dob, new Date());
      const nextM = milestones.find((m) => m.status === 'next');
      document.getElementById('homeNextMilestone').textContent = nextM ? nextM.label : 'Beyond 30,000 days!';
      document.getElementById('homeNextMilestoneDate').textContent = nextM
        ? `${nextM.formatted} (${d.formatNumber(nextM.daysDiff)}d left)`
        : '—';
    },

    updateHomeLiveStats() {
      if (this.activeView !== 'home' || !this.state.profile.dob) return;
      const d = global.Ageverse.dateUtils;
      const res = d.calculateExactAge(
        this.state.profile.dob,
        this.state.profile.birthTime || '00:00',
        new Date(),
        this.state.profile.leapRule
      );
      if (!res) return;

      const secBadge = document.getElementById('homeLiveSeconds');
      if (secBadge) secBadge.textContent = `${d.formatNumber(res.totalSeconds)}s lived`;

      const hoursEl = document.getElementById('homeStatHours');
      if (hoursEl) hoursEl.textContent = d.formatNumber(res.totalHours);

      const nb = res.nextBirthday;
      document.getElementById('homeCdDays').textContent = d.pad2(nb.countdown.days);
      document.getElementById('homeCdHours').textContent = d.pad2(nb.countdown.hours);
      document.getElementById('homeCdMins').textContent = d.pad2(nb.countdown.minutes);
      document.getElementById('homeCdSecs').textContent = d.pad2(nb.countdown.seconds);
    },

    bindModals() {
      document.addEventListener('click', (e) => {
        const closeTarget = e.target.closest('[data-close-modal]');
        if (closeTarget) {
          this.closeModal(closeTarget.dataset.closeModal);
        }
      });

      const okBtn = document.getElementById('confirmModalOkBtn');
      if (okBtn) {
        okBtn.addEventListener('click', () => {
          const cb = this.confirmCallback;
          this.confirmCallback = null;
          this.closeModal('confirmModal');
          if (typeof cb === 'function') cb();
        });
      }

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.closeModal('editModal');
          this.closeModal('confirmModal');
        }
      });
    },

    openModal(id) {
      const modal = document.getElementById(id);
      if (!modal) return;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
    },

    closeModal(id) {
      const modal = document.getElementById(id);
      if (!modal) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    },

    confirmAction(title, message, onConfirm) {
      const t = document.getElementById('confirmModalTitle');
      const m = document.getElementById('confirmModalMessage');
      if (t) t.textContent = title;
      if (m) m.textContent = message;
      this.confirmCallback = onConfirm;
      this.openModal('confirmModal');
    }
  };

  global.Ageverse = global.Ageverse || {};
  global.Ageverse.app = app;

  document.addEventListener('DOMContentLoaded', () => app.init());
})(window);
