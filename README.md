# AGEVERSE — Your Life, Beautifully Calculated

A futuristic, fully responsive **Advanced Age Calculator, Birthday Countdown, Smart Reminder Vault & Life Statistics Dashboard** built purely with **HTML5, CSS3, Vanilla JavaScript, Three.js, GSAP, and LocalStorage** — zero backend required.

## Project Structure

```text
ageverse/
├── index.html          # Semantic HTML5 shell, loader, nav, 6 views, modals & toasts
├── css/
│   ├── styles.css      # Design system, dark/light themes, glassmorphism & responsive layout
│   └── animations.css  # Loading screen, animated glowing borders, tilt sheen & reduced motion
├── js/
│   ├── dateUtils.js    # Leap-year aware calendar math, zodiac, weekday & milestones
│   ├── storage.js      # LocalStorage persistence & defaults
│   ├── notifications.js# Web Notification API permission, test alerts & daily birthday check
│   ├── threeScene.js   # Three.js 3D galaxy particles & floating geometry (2D fallback offline)
│   ├── animations.js   # GSAP view transitions, number counters, 3D card tilt & toasts
│   ├── calculator.js   # Advanced Age Calculator + Birthday Countdown view
│   ├── reminders.js    # Smart Birthday Reminder CRUD, search, filter & inline live countdowns
│   ├── statistics.js   # Life Statistics dashboard & SVG circular progress rings
│   └── app.js          # Main app bootstrap, navigation, live clock & settings controller
└── README.md
```

## Features

1. **Home Dashboard**: Custom AGEVERSE SVG logo, personalized greeting, live digital clock, quick DOB calculator, next birthday countdown, upcoming reminders, and animated life-stat cards.
2. **Advanced Age Calculator**: Leap-year & variable month-length accurate age (years, months, days), total months/weeks/days/hours/minutes/seconds, live ticking age counter, optional birth time & custom "As Of" date, day of week born, Zodiac sign, and next birthday date.
3. **Birthday Countdown**: Giant real-time countdown for your birthday or any saved reminder, year-progress bar, leap-day birthday convention support (Feb 28 or Mar 1 in non-leap years), and upcoming 5 birthdays schedule.
4. **Smart Birthday Reminders**: Full Add / Edit / Delete CRUD saved in LocalStorage, relationship filter & search, live inline countdowns, browser notification permission, test alert, and automatic daily birthday notifications while AGEVERSE is open.
5. **Life Statistics**: Animated circular SVG progress rings (Year of Life, Current Decade, Calendar Year, 80-year benchmark), approximate biological/cosmic estimates, and a reached/upcoming milestone timeline.
6. **Settings**: Profile editor, Dark/Light theme toggle, Animations & 3D background toggle, Notification controls, Feb 29 leap-day rule, and Clear Saved Data option.

## How to Run Locally

Because AGEVERSE uses classic modular `<script>` tags with no bundler or server requirement, you have two easy ways to run it:

1. **Direct open**: Double-click `index.html` to open it in any modern browser.
2. **Recommended (for Desktop Notifications & best experience)**: Serve the folder locally so the browser treats it as `http://localhost`:
   ```bash
   # Using Python
   cd "C:\Users\Kiran Raj\.gemini\antigravity\scratch\ageverse"
   python -m http.server 8080
   ```
   Then open `http://localhost:8080` in your browser.

> **Note**: Three.js and GSAP load from Cloudflare CDN (`cdnjs.cloudflare.com`). If you open AGEVERSE offline, it gracefully falls back to a smooth 2D particle starfield and CSS animations with no errors.
