/* ==========================================================================
   AGEVERSE — Smart Birthday Reminder Management (CRUD + Search + Live Alerts)
   ========================================================================== */

(function (global) {
  'use strict';

  const d = () => global.Ageverse.dateUtils;
  const storage = () => global.Ageverse.storage;
  const anim = () => global.Ageverse.animations;
  const notif = () => global.Ageverse.notifications;

  function getInitials(name) {
    const parts = (name || '?').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function init(app) {
    const form = document.getElementById('reminderForm');
    const remDob = document.getElementById('remDob');
    const editForm = document.getElementById('editReminderForm');
    const editRemDob = document.getElementById('editRemDob');
    const search = document.getElementById('remSearch');
    const filter = document.getElementById('remFilter');
    const notifBtn = document.getElementById('remNotifBtn');
    const testBtn = document.getElementById('remTestNotifBtn');

    const todayStr = d().todayInputString();
    if (remDob) remDob.max = todayStr;
    if (editRemDob) editRemDob.max = todayStr;

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        handleAdd(app);
      });
    }

    if (editForm) {
      editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleEditSave(app);
      });
    }

    if (search) search.addEventListener('input', () => renderList(app));
    if (filter) filter.addEventListener('change', () => renderList(app));

    if (notifBtn) {
      notifBtn.addEventListener('click', async () => {
        const res = await notif().requestPermission();
        notif().updatePermissionUI();
        if (res === 'granted') {
          anim().showToast('Birthday notifications enabled!', 'success');
          notif().checkBirthdaysToday(app.state, app.save, anim().showToast);
        } else if (res === 'denied') {
          anim().showToast('Notifications blocked in browser settings.', 'error');
        } else if (res === 'unsupported') {
          anim().showToast('Browser notifications are not supported here.', 'info');
        }
      });
    }

    if (testBtn) {
      testBtn.addEventListener('click', () => {
        if (notif().getPermission() === 'granted') {
          notif().sendNotification(
            'AGEVERSE Test Alert 🎂',
            'Your live birthday notifications are working smoothly!',
            'ageverse-test'
          );
          anim().showToast('Test desktop notification sent!', 'success');
        } else {
          anim().showToast('In-app alert works! Enable browser permission for desktop popups.', 'info');
        }
      });
    }

    renderList(app);
    renderHomeUpcoming(app);
  }

  function handleAdd(app) {
    const nameEl = document.getElementById('remName');
    const dobEl = document.getElementById('remDob');
    const tagEl = document.getElementById('remTag');
    const noteEl = document.getElementById('remNote');
    const errEl = document.getElementById('remFormError');

    const name = (nameEl?.value || '').trim();
    const dob = dobEl?.value || '';
    const tag = tagEl?.value || 'Friend';
    const note = (noteEl?.value || '').trim();

    if (!name) {
      if (errEl) errEl.textContent = "Please enter the person's name.";
      nameEl?.focus();
      return;
    }

    const check = d().validateDob(dob);
    if (!check.valid) {
      if (errEl) errEl.textContent = check.error;
      dobEl?.focus();
      return;
    }

    if (errEl) errEl.textContent = '';

    const item = {
      id: storage().generateId(),
      name,
      dob,
      tag,
      note,
      createdAt: Date.now()
    };

    app.state.reminders.push(item);
    app.save();
    app.syncAllViews();

    if (nameEl) nameEl.value = '';
    if (dobEl) dobEl.value = '';
    if (noteEl) noteEl.value = '';
    if (tagEl) tagEl.value = 'Friend';

    anim().showToast(`Added birthday reminder for ${name}!`, 'success');
    notif().checkBirthdaysToday(app.state, app.save, anim().showToast);
  }

  function openEditModal(app, id) {
    const item = app.state.reminders.find((r) => r.id === id);
    if (!item) return;

    document.getElementById('editRemId').value = item.id;
    document.getElementById('editRemName').value = item.name;
    document.getElementById('editRemDob').value = item.dob;
    document.getElementById('editRemTag').value = item.tag || 'Friend';
    document.getElementById('editRemNote').value = item.note || '';
    document.getElementById('editRemError').textContent = '';

    app.openModal('editModal');
  }

  function handleEditSave(app) {
    const id = document.getElementById('editRemId').value;
    const name = document.getElementById('editRemName').value.trim();
    const dob = document.getElementById('editRemDob').value;
    const tag = document.getElementById('editRemTag').value;
    const note = document.getElementById('editRemNote').value.trim();
    const errEl = document.getElementById('editRemError');

    if (!name) {
      errEl.textContent = "Please enter the person's name.";
      return;
    }
    const check = d().validateDob(dob);
    if (!check.valid) {
      errEl.textContent = check.error;
      return;
    }

    const idx = app.state.reminders.findIndex((r) => r.id === id);
    if (idx === -1) return;

    app.state.reminders[idx] = { ...app.state.reminders[idx], name, dob, tag, note };
    app.save();
    app.closeModal('editModal');
    app.syncAllViews();
    anim().showToast(`Updated reminder for ${name}.`, 'success');
  }

  function confirmDelete(app, id) {
    const item = app.state.reminders.find((r) => r.id === id);
    if (!item) return;

    app.confirmAction(
      'Delete Reminder',
      `Remove ${item.name}'s birthday reminder from your saved list?`,
      () => {
        app.state.reminders = app.state.reminders.filter((r) => r.id !== id);
        app.save();
        app.syncAllViews();
        anim().showToast(`Deleted reminder for ${item.name}.`, 'info');
      }
    );
  }

  function getSortedReminders(app) {
    const leapRule = app.state.profile.leapRule || 'feb28';
    const now = new Date();
    return app.state.reminders
      .map((rem) => ({
        ...rem,
        next: d().getNextBirthday(rem.dob, now, leapRule),
        parsed: d().parseDateString(rem.dob)
      }))
      .filter((item) => item.next && item.parsed)
      .sort((a, b) => a.next.daysRemaining - b.next.daysRemaining);
  }

  function formatCountdownInline(next) {
    if (next.isToday) return 'Celebrating today! 🎉';
    const { days, hours, minutes, seconds } = next.countdown;
    return `${days}d ${d().pad2(hours)}h ${d().pad2(minutes)}m ${d().pad2(seconds)}s`;
  }

  function renderList(app) {
    const container = document.getElementById('remindersList');
    const searchVal = (document.getElementById('remSearch')?.value || '').trim().toLowerCase();
    const filterVal = document.getElementById('remFilter')?.value || 'all';
    const countChip = document.getElementById('remCountChip');
    const navBadge = document.getElementById('navReminderCount');

    const sorted = getSortedReminders(app);
    if (navBadge) navBadge.textContent = String(sorted.length);
    if (countChip) countChip.textContent = `${sorted.length} total`;
    if (!container) return;

    const filtered = sorted.filter((item) => {
      const matchTag = filterVal === 'all' || item.tag === filterVal;
      const matchText =
        !searchVal ||
        item.name.toLowerCase().includes(searchVal) ||
        (item.note || '').toLowerCase().includes(searchVal);
      return matchTag && matchText;
    });

    container.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'card glass empty-state';
      empty.style.gridColumn = '1 / -1';
      empty.innerHTML = sorted.length === 0
        ? `<h3>No birthday reminders yet</h3><p>Add friends, family, or colleagues using the form to track countdowns and receive live alerts.</p>`
        : `<h3>No matching reminders</h3><p>Try adjusting your search or relationship filter.</p>`;
      container.appendChild(empty);
      return;
    }

    for (const item of filtered) {
      const card = document.createElement('article');
      card.className = `rem-card glass${item.next.isToday ? ' rem-card--today' : ''}`;
      card.dataset.tilt = '';

      // Head
      const head = document.createElement('div');
      head.className = 'rem-card__head';

      const avatar = document.createElement('div');
      avatar.className = 'avatar-circle';
      avatar.textContent = getInitials(item.name);

      const info = document.createElement('div');
      info.className = 'rem-card__info';

      const nameEl = document.createElement('div');
      nameEl.className = 'rem-card__name';
      nameEl.textContent = item.name;

      const dobEl = document.createElement('div');
      dobEl.className = 'rem-card__dob';
      dobEl.textContent = `${d().formatDate(item.parsed.date, { short: true })} • Turns ${item.next.turningAge}`;

      info.appendChild(nameEl);
      info.appendChild(dobEl);

      const tagChip = document.createElement('span');
      tagChip.className = item.next.isToday ? 'chip chip--cyan' : 'chip chip--soft';
      tagChip.textContent = item.next.isToday ? 'Today!' : item.tag;

      head.appendChild(avatar);
      head.appendChild(info);
      head.appendChild(tagChip);

      // Countdown box
      const cdBox = document.createElement('div');
      cdBox.className = 'rem-card__countdown';

      const daysEl = document.createElement('span');
      daysEl.className = 'rem-card__days gradient-text';
      daysEl.textContent = item.next.isToday
        ? 'Today! 🎉'
        : item.next.isTomorrow
          ? 'Tomorrow'
          : `${item.next.daysRemaining} days left`;

      const tickerEl = document.createElement('span');
      tickerEl.className = 'rem-card__ticker';
      tickerEl.dataset.remTickerId = item.id;
      tickerEl.textContent = formatCountdownInline(item.next);

      cdBox.appendChild(daysEl);
      cdBox.appendChild(tickerEl);

      card.appendChild(head);
      card.appendChild(cdBox);

      if (item.note) {
        const noteEl = document.createElement('p');
        noteEl.className = 'rem-card__note';
        noteEl.textContent = `"${item.note}"`;
        card.appendChild(noteEl);
      }

      // Footer actions
      const foot = document.createElement('div');
      foot.className = 'rem-card__foot';

      const dateSpan = document.createElement('span');
      dateSpan.style.fontSize = '0.78rem';
      dateSpan.style.color = 'var(--text-muted)';
      dateSpan.textContent = `Next: ${item.next.formattedShort}`;

      const actions = document.createElement('div');
      actions.className = 'btn-row';
      actions.style.gap = '6px';

      const cdBtn = document.createElement('button');
      cdBtn.type = 'button';
      cdBtn.className = 'icon-btn';
      cdBtn.title = 'Open Countdown';
      cdBtn.setAttribute('aria-label', `Countdown for ${item.name}`);
      cdBtn.innerHTML = `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/></svg>`;
      cdBtn.addEventListener('click', () => {
        app.navigate('countdown');
        const sel = document.getElementById('cdPersonSelect');
        if (sel) {
          sel.value = item.id;
          global.Ageverse.calculator.renderCountdown(app);
        }
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'icon-btn';
      editBtn.title = 'Edit reminder';
      editBtn.setAttribute('aria-label', `Edit ${item.name}`);
      editBtn.innerHTML = `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
      editBtn.addEventListener('click', () => openEditModal(app, item.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn--danger';
      delBtn.title = 'Delete reminder';
      delBtn.setAttribute('aria-label', `Delete ${item.name}`);
      delBtn.innerHTML = `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>`;
      delBtn.addEventListener('click', () => confirmDelete(app, item.id));

      actions.appendChild(cdBtn);
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      foot.appendChild(dateSpan);
      foot.appendChild(actions);
      card.appendChild(foot);

      container.appendChild(card);
    }
  }

  /**
   * Render compact upcoming birthdays list on Home Dashboard.
   */
  function renderHomeUpcoming(app) {
    const list = document.getElementById('homeUpcomingReminders');
    const totalEl = document.getElementById('homeReminderTotal');
    const sorted = getSortedReminders(app);

    if (totalEl) totalEl.textContent = `${sorted.length} saved`;
    if (!list) return;

    list.innerHTML = '';
    if (sorted.length === 0) {
      const empty = document.createElement('p');
      empty.style.fontSize = '0.9rem';
      empty.style.color = 'var(--text-muted)';
      empty.textContent = 'No upcoming reminders saved yet. Add your first birthday in Reminders.';
      list.appendChild(empty);
      return;
    }

    for (const item of sorted.slice(0, 4)) {
      const row = document.createElement('div');
      row.className = 'reminder-mini-item';

      const left = document.createElement('div');
      left.className = 'reminder-mini-item__left';

      const avatar = document.createElement('div');
      avatar.className = 'avatar-circle';
      avatar.textContent = getInitials(item.name);

      const metaWrap = document.createElement('div');
      metaWrap.style.minWidth = '0';

      const nameEl = document.createElement('div');
      nameEl.className = 'reminder-mini-item__name';
      nameEl.textContent = item.name;

      const metaEl = document.createElement('div');
      metaEl.className = 'reminder-mini-item__meta';
      metaEl.textContent = `${item.next.formattedShort} • Turning ${item.next.turningAge}`;

      metaWrap.appendChild(nameEl);
      metaWrap.appendChild(metaEl);
      left.appendChild(avatar);
      left.appendChild(metaWrap);

      const right = document.createElement('span');
      right.className = item.next.isToday ? 'chip chip--cyan' : 'chip chip--soft mono';
      right.textContent = item.next.isToday
        ? 'Today! 🎉'
        : item.next.isTomorrow
          ? 'Tomorrow'
          : `${item.next.daysRemaining}d`;

      row.appendChild(left);
      row.appendChild(right);
      list.appendChild(row);
    }
  }

  /**
   * Live tick inline countdowns inside the Reminders view without rebuilding DOM.
   */
  function tickLive(app) {
    const view = document.getElementById('view-reminders');
    if (!view || !view.classList.contains('is-active')) return;
    const leapRule = app.state.profile.leapRule || 'feb28';
    const now = new Date();

    view.querySelectorAll('[data-rem-ticker-id]').forEach((el) => {
      const rem = app.state.reminders.find((r) => r.id === el.dataset.remTickerId);
      if (!rem) return;
      const next = d().getNextBirthday(rem.dob, now, leapRule);
      if (next) el.textContent = formatCountdownInline(next);
    });
  }

  global.Ageverse = global.Ageverse || {};
  global.Ageverse.reminders = {
    init,
    renderList,
    renderHomeUpcoming,
    tickLive
  };
})(window);
