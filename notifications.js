/* ==========================================================================
   AGEVERSE — Browser Notifications & Live Birthday Alert Checker
   ========================================================================== */

(function (global) {
  'use strict';

  function isSupported() {
    return typeof global.Notification !== 'undefined';
  }

  function getPermission() {
    if (!isSupported()) return 'unsupported';
    return global.Notification.permission; // 'default' | 'granted' | 'denied'
  }

  async function requestPermission() {
    if (!isSupported()) {
      return 'unsupported';
    }
    try {
      const result = await global.Notification.requestPermission();
      return result;
    } catch (err) {
      console.warn('Notification permission request failed:', err);
      return getPermission();
    }
  }

  function sendNotification(title, body, tag) {
    if (!isSupported() || getPermission() !== 'granted') return false;
    try {
      const notif = new global.Notification(title, {
        body,
        tag: tag || 'ageverse-alert',
        icon: undefined
      });
      notif.onclick = () => {
        global.focus();
        notif.close();
      };
      return true;
    } catch (err) {
      console.warn('Could not display browser notification:', err);
      return false;
    }
  }

  /**
   * Refresh notification UI indicators in both Reminders and Settings views.
   */
  function updatePermissionUI() {
    const perm = getPermission();
    const remBtnLabel = document.getElementById('remNotifBtnLabel');
    const remStatusText = document.getElementById('remNotifStatusText');
    const remDot = document.getElementById('remNotifDot');
    const setStatus = document.getElementById('setNotifStatus');
    const setBtn = document.getElementById('setEnableNotifBtn');

    let message = '';
    let btnLabel = 'Enable Alerts';
    let dotColor = '#fbbf24';

    if (perm === 'granted') {
      message = 'Browser notifications are active. Birthday alerts will appear automatically while AGEVERSE is open.';
      btnLabel = 'Alerts Active';
      dotColor = '#34d399';
    } else if (perm === 'denied') {
      message = 'Notifications are blocked by your browser. Allow notifications in site settings to receive live alerts.';
      btnLabel = 'Blocked';
      dotColor = '#fb7185';
    } else if (perm === 'unsupported') {
      message = 'This browser does not support desktop notifications. In-app toast alerts will still appear.';
      btnLabel = 'Unsupported';
      dotColor = '#94a3b8';
    } else {
      message = 'Notifications are not enabled yet. Enable them to receive birthday alerts while AGEVERSE is open.';
      btnLabel = 'Enable Alerts';
      dotColor = '#fbbf24';
    }

    if (remBtnLabel) remBtnLabel.textContent = btnLabel;
    if (remStatusText) remStatusText.textContent = message;
    if (remDot) {
      remDot.style.background = dotColor;
      remDot.style.boxShadow = `0 0 10px ${dotColor}`;
    }
    if (setStatus) {
      setStatus.textContent =
        perm === 'granted' ? 'Permission granted — ready for birthday alerts' :
        perm === 'denied' ? 'Blocked in browser site settings' :
        perm === 'unsupported' ? 'Not supported in this browser (in-app toasts active)' :
        'Permission not requested yet';
    }
    if (setBtn) {
      setBtn.textContent = perm === 'granted' ? 'Enabled' : perm === 'denied' ? 'Blocked' : 'Request';
      setBtn.disabled = perm === 'granted' || perm === 'unsupported';
    }
  }

  /**
   * Check all saved reminders (plus user's own birthday) for birthdays happening today.
   * Deduplicates alerts per calendar day using state.notifiedMap.
   */
  function checkBirthdaysToday(state, saveFn, toastFn) {
    if (!state.settings.autoNotify) return;
    const { getNextBirthday, todayInputString } = global.Ageverse.dateUtils;
    const todayKey = todayInputString();
    const leapRule = state.profile.leapRule || 'feb28';
    let changed = false;

    const candidates = [];
    if (state.profile.dob) {
      candidates.push({
        key: 'self_' + todayKey,
        name: state.profile.name || 'You',
        dob: state.profile.dob,
        isSelf: true
      });
    }
    for (const rem of state.reminders) {
      candidates.push({
        key: rem.id + '_' + todayKey,
        name: rem.name,
        dob: rem.dob,
        isSelf: false
      });
    }

    for (const item of candidates) {
      if (state.notifiedMap[item.key]) continue;
      const next = getNextBirthday(item.dob, new Date(), leapRule);
      if (next && next.isToday) {
        const title = item.isSelf
          ? `Happy Birthday, ${item.name}! 🎉`
          : `Today is ${item.name}'s Birthday! 🎂`;
        const body = item.isSelf
          ? `Wishing you an amazing year ${next.turningAge} ahead from AGEVERSE.`
          : `${item.name} turns ${next.turningAge} today. Don't forget to send your wishes!`;

        sendNotification(title, body, item.key);
        if (toastFn) toastFn(`${title} ${body}`, 'success');
        state.notifiedMap[item.key] = true;
        changed = true;
      }
    }

    // Keep notifiedMap tidy by pruning entries older than 40 keys
    const keys = Object.keys(state.notifiedMap);
    if (keys.length > 40) {
      for (const k of keys) {
        if (!k.endsWith(todayKey)) {
          delete state.notifiedMap[k];
          changed = true;
        }
      }
    }

    if (changed && saveFn) saveFn();
  }

  global.Ageverse = global.Ageverse || {};
  global.Ageverse.notifications = {
    isSupported,
    getPermission,
    requestPermission,
    sendNotification,
    updatePermissionUI,
    checkBirthdaysToday
  };
})(window);
