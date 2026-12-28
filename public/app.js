'use strict';
/* Vibzi frontend: login first (Google Identity Services), then Radar /
   Nearby / My IDs sections. English/Malayalam toggle, default English. */

const STRINGS = {
  en: {
    tagline: 'See the Insta & Snap IDs of people near you.',
    loginTitle: 'Log in to continue',
    privacyNote: 'Your exact location is never shown to anyone — only an approximate distance, and only while you are visible too.',
    greetingSub: 'Who is around you today?',
    morning: 'Good morning', afternoon: 'Good afternoon',
    evening: 'Good evening', night: 'Good night',
    navRadar: 'Radar', navNearby: 'Nearby', navMyIds: 'My IDs',
    nearbyTitle: 'People near you', myIdsTitle: 'My IDs',
    changePhoto: 'Change photo', yourName: 'Your name',
    addInsta: '+ Add Instagram ID', addSnap: '+ Add Snapchat ID',
    save: 'Save', saved: 'Saved ✓', logout: 'Log out',
    goVisible: 'Go visible', hideMe: 'Hide me',
    radarOff: 'Radar is off. Tap Go visible to see people near you.',
    radarOn: 'You are visible and will stay visible until you tap Hide me. People within range can see your IDs.',
    nobodyNear: 'Nobody visible near you right now.',
    nobodyHint: 'Ask a friend nearby to open Vibzi and tap Go visible.',
    needIds: 'Add at least one Instagram or Snapchat ID in My IDs first.',
    addIdTitle: 'One quick thing 👋',
    addIdBody: 'Add your Instagram ID so people near you can find you. Without an ID, people nearby can see you but have no way to connect.',
    addIdBtn: 'Add ID', addIdLater: 'Later',
    locDenied: 'Location permission was denied. Allow location for this site in your browser settings, then tap Go visible again.',
    locUnavailable: 'Your phone could not get a location. Turn on GPS/location and try again.',
    locImprecise: 'Location is too imprecise right now. Move near a window or outdoors and try again.',
    locJump: 'That location jump looks impossible, so it was not accepted. Try again in a minute.',
    googleNotConfigured: 'Google login is not configured yet (GOOGLE_CLIENT_ID missing on the server). See the README setup steps.',
    loginFailed: 'Google login failed. Please try again.',
    errAtInside: id => `"${id}" has an @ in the middle, which is not valid in a username. Did you mean just the part before @?`,
    errInvalid: id => `"${id}" is not a valid username. Use only letters, numbers, dots and underscores.`,
    errEmpty: 'One ID box is empty — fill it or remove it.',
    photoTooLarge: 'That photo could not be read. Try a different photo.',
    copy: 'Copy', copied: 'Copied ✓',
    genderLabel: 'Gender (optional)', genderFemale: 'Female', genderMale: 'Male',
    genderUnset: 'Prefer not to say',
    filterAll: 'All', filterFemale: 'Female', filterMale: 'Male',
    nobodyFilter: 'Nobody matching this filter near you right now.',
    navChats: 'Chats', chatsTitle: 'Chats', chat: '💬 Chat', send: 'Send',
    block: 'Block', unblock: 'Unblock', blockedTitle: 'Blocked', blockedNote: 'Blocked. You cannot message each other.',
    noChats: 'No chats yet. Tap a person on the radar and say hi!',
    msgPlaceholder: 'Type a message…',
    chatNotNearby: 'They have not been active near you in the last 24 hours, so a new chat cannot start now.',
    chatRateLimited: 'Too many messages — wait a minute.',
    chatNotSetUp: 'Chat is not set up on the server yet.',
    chatFailed: 'Message could not be sent. Try again.',
    confirmBlock: 'Block this person? You will not be able to message each other.',
    wave: '👋 Wave', waveSent: 'Wave sent 👋',
    waveCooldown: 'You already waved at them recently. Try again in an hour.',
    wavedAtYou: name => `👋 ${name} waved at you!`, waveView: 'View', waveDismiss: 'Dismiss',
    statusLabel: 'Status mood (optional)', statusPlaceholder: 'e.g. Chai kudikkaan aarelum? ☕',
    campusLabel: 'Campus / college (optional)', campusPlaceholder: 'Search your college…',
    campusOnly: '🎓 My campus only',
    campusNeed: 'Add your campus in My IDs first.',
    invite: '📲 Invite friends',
    inviteCopied: 'Invite link copied ✓',
    shareText: 'Join me on Vibzi — see the Insta/Snap IDs of people near you 👋 https://vibzi.onrender.com',
    newPerson: 'New person near you 👋',
    report: '⚠ Report', reportTitle: 'Report this person',
    reportSpam: 'Spam', reportHarassment: 'Harassment',
    reportFake: 'Fake profile', reportOther: 'Other',
    reportNotePlaceholder: 'Add a note (optional)',
    reportSubmit: 'Report & block', cancel: 'Cancel',
    reportDone: 'Reported & blocked ✓',
    reportRateLimited: 'Too many reports today — try again tomorrow.',
    reportNotSetUp: 'Reports are not set up on the server yet.',
    reportFailed: 'Report could not be sent. Try again.',
    deleteAccount: 'Delete my account',
    confirmDelete1: 'Delete your Vibzi account? Your profile, IDs, chats and blocks will be removed permanently.',
    confirmDelete2: 'Really delete? This cannot be undone.',
    deleteFailed: 'Account could not be deleted. Try again.',
    completeProfile: 'Complete profile', tickSent: 'Sent', tickSeen: 'Seen',
    icebreakerTitle: 'Say hi 👋',
    icebreakers: ['Hi 👋 Which course are you in?', 'Shall we go for chai? ☕',
      'Did you come for the fest?', 'Can I follow you on Insta?'],
    nearbyCount: n => `👥 ${n} ${n === 1 ? 'person' : 'people'} near you`,
    friendsOnly: '⭐ Friends only',
    voiceLabel: 'Voice status (optional, up to 10s)',
    voiceRecord: '🎙 Record', voiceStop: '⏹ Stop', voicePlay: '▶ Play voice',
    voiceDelete: 'Delete voice', voiceRecording: n => `Recording… ${n}s`,
    voiceRecorded: 'Voice recorded — tap Save ✓',
    voiceDeleted: 'Voice status deleted ✓',
    voiceUnsupported: 'Voice recording is not supported on this browser.',
    voiceDenied: 'Microphone permission was denied.',
    voiceTooLarge: 'That voice note is too large. Try a shorter one.',
    streakDays: n => `🔥 ${n}-day streak`,
    noticeBanner: 'Our Instagram DMs are temporarily restricted. For queries, email',
    recentTitle: 'Recently active near you',
    recentNote: 'They were here in the last 24 hours. Wave or message them — they will see it when they open Vibzi.',
    activeAgo: b => ({ 'under-1h': 'Active under 1 hour ago', '1-3h': 'Active 1-3 hours ago',
      '3-6h': 'Active 3-6 hours ago', '6-12h': 'Active 6-12 hours ago',
      '12-24h': 'Active 12-24 hours ago' }[b] || 'Recently active'),
    liveNow: 'Visible now',
    notifTitle: 'Get alerts 🔔',
    notifBody: 'Turn on alerts for waves, messages and people near you — even when Vibzi is closed. On iPhone, first Add to Home Screen, then turn on alerts inside the app.',
    notifEnable: 'Turn on alerts', notifLater: 'Later',
    notifOn: 'Alerts on 🔔',
    notifFailed: 'Alerts could not be turned on. On iPhone: Add to Home Screen first, open Vibzi from there, then turn on alerts.',
    notifTest: '🔔 Test notification',
    notifTestSent: 'Test sent — close Vibzi and check your notifications',
    notifTestNone: 'No alert subscription on this phone yet. Turn on alerts first.',
    nearbyTeaser: n => `👋 ${n} ${n === 1 ? 'person was' : 'people were'} near you recently — Go visible to connect`,
  },
  ml: {
    tagline: 'Aduthulla aalukalude Insta & Snap IDs kaanu.',
    loginTitle: 'Continue cheyyan login cheyyu',
    privacyNote: 'Ninte exact location aarkkum kaanikkilla — approximate distance mathram, nee visible aayirikkumbo mathram.',
    greetingSub: 'Innu aarokke aduthundu?',
    morning: 'Good morning', afternoon: 'Good afternoon',
    evening: 'Good evening', night: 'Good night',
    navRadar: 'Radar', navNearby: 'Aduthullavar', navMyIds: 'Ente IDs',
    nearbyTitle: 'Aduthulla aalukal', myIdsTitle: 'Ente IDs',
    changePhoto: 'Photo maattu', yourName: 'Ninte peru',
    addInsta: '+ Instagram ID add cheyyu', addSnap: '+ Snapchat ID add cheyyu',
    save: 'Save cheyyu', saved: 'Save aayi ✓', logout: 'Log out',
    goVisible: 'Visible aaku', hideMe: 'Enne hide cheyyu',
    radarOff: 'Radar off aanu. Aduthullavare kaanan Visible aaku tap cheyyu.',
    radarOn: 'Nee visible aanu, Hide tap cheyyunnathu vare visible aayirikkum. Aduthullavarkku ninte IDs kaanam.',
    nobodyNear: 'Ippo aduthu aarum visible alla.',
    nobodyHint: 'Aduthulla friend-inodu Vibzi open cheythu Visible aaku tap cheyyan parayu.',
    needIds: 'Aadyam My IDs-il oru Instagram allenkil Snapchat ID add cheyyu.',
    addIdTitle: 'Oru cheriya kaaryam 👋',
    addIdBody: 'Aduthullavarkku ninne kandethan ninte Instagram ID add cheyyu. ID illenkil avarkku ninne kaanam, pakshe connect cheyyan vazhi illa.',
    addIdBtn: 'ID add cheyyu', addIdLater: 'Pinneedu',
    locDenied: 'Location permission denied aayi. Browser settings-il ee site-inu location allow cheythu veendum try cheyyu.',
    locUnavailable: 'Phone-inu location kittiyilla. GPS/location on aakki veendum try cheyyu.',
    locImprecise: 'Location ippo valare imprecise aanu. Purathu poyi veendum try cheyyu.',
    locJump: 'Aa location jump impossible aanu, athu accept cheythilla. Oru minute kazhinju try cheyyu.',
    googleNotConfigured: 'Google login configure cheythittilla (server-il GOOGLE_CLIENT_ID illa). README setup steps nokku.',
    loginFailed: 'Google login fail aayi. Veendum try cheyyu.',
    errAtInside: id => `"${id}"-il naduvil @ undu, athu username-il pattilla. @-inu munpulla bhaagam mathram aano udheshichathu?`,
    errInvalid: id => `"${id}" valid username alla. Letters, numbers, dots, underscores mathram use cheyyu.`,
    errEmpty: 'Oru ID box empty aanu — fill cheyyu allenkil remove cheyyu.',
    photoTooLarge: 'Aa photo read cheyyan pattiyilla. Vere photo try cheyyu.',
    copy: 'Copy', copied: 'Copy aayi ✓',
    genderLabel: 'Gender (optional aanu)', genderFemale: 'Female', genderMale: 'Male',
    genderUnset: 'Parayan thalparyam illa',
    filterAll: 'Ellavarum', filterFemale: 'Female', filterMale: 'Male',
    nobodyFilter: 'Ee filter-il aduthu aarum illa ippo.',
    navChats: 'Chats', chatsTitle: 'Chats', chat: '💬 Chat', send: 'Ayakk',
    block: 'Block', unblock: 'Unblock', blockedTitle: 'Blocked', blockedNote: 'Block cheythu. Ini message ayakkan pattilla.',
    noChats: 'Chats onnum illa. Radar-il oru aale tap cheythu hi parayu!',
    msgPlaceholder: 'Message type cheyyu…',
    chatNotNearby: 'Avar kazhinja 24 hour-il aduthu active aayittilla, puthiya chat thudangan pattilla.',
    chatRateLimited: 'Valare kooduthal messages — oru minute wait cheyyu.',
    chatNotSetUp: 'Server-il chat setup aayittilla.',
    chatFailed: 'Message ayakkan pattiyilla. Veendum try cheyyu.',
    confirmBlock: 'Ee aale block cheyyano? Pinne randu perkkum message ayakkan pattilla.',
    wave: '👋 Wave ayakk', waveSent: 'Wave ayachu 👋',
    waveCooldown: 'Avarodu ippol wave ayachittundu. Oru hour kazhinju try cheyyu.',
    wavedAtYou: name => `👋 ${name} ninakku wave ayachu!`, waveView: 'Kaanu', waveDismiss: 'Pinneedu',
    statusLabel: 'Status mood (optional aanu)', statusPlaceholder: 'eg: Chai kudikkaan aarelum? ☕',
    campusLabel: 'Campus / college (optional aanu)', campusPlaceholder: 'Ninte college search cheyyu…',
    campusOnly: '🎓 Ente campus mathram',
    campusNeed: 'Aadyam My IDs-il ninte campus add cheyyu.',
    invite: '📲 Friends-ine invite cheyyu',
    inviteCopied: 'Invite link copy aayi ✓',
    shareText: 'Vibzi-il join cheyyu — aduthulla aalukalude Insta/Snap IDs kaanam 👋 https://vibzi.onrender.com',
    newPerson: 'Puthiya aal aduthu vannu 👋',
    report: '⚠ Report cheyyu', reportTitle: 'Ee aale report cheyyu',
    reportSpam: 'Spam', reportHarassment: 'Harassment',
    reportFake: 'Fake profile', reportOther: 'Vere',
    reportNotePlaceholder: 'Note add cheyyu (optional aanu)',
    reportSubmit: 'Report & block', cancel: 'Cancel',
    reportDone: 'Report cheythu, block-um aayi ✓',
    reportRateLimited: 'Innu valare kooduthal reports — naale try cheyyu.',
    reportNotSetUp: 'Server-il reports setup aayittilla.',
    reportFailed: 'Report ayakkan pattiyilla. Veendum try cheyyu.',
    deleteAccount: 'Ente account delete cheyyu',
    confirmDelete1: 'Vibzi account delete cheyyano? Profile, IDs, chats, blocks ellaam permanent aayi pokum.',
    confirmDelete2: 'Sherikkum delete cheyyano? Pinne thirichu kittilla.',
    deleteFailed: 'Account delete cheyyan pattiyilla. Veendum try cheyyu.',
    completeProfile: 'Complete profile', tickSent: 'Ayachu', tickSeen: 'Kandu',
    icebreakerTitle: 'Hi parayu 👋',
    icebreakers: ['Hi 👋 eethu course aanu?', 'Chai kudikkaan pokaam? ☕',
      'Fest-inu vannathano?', 'Insta follow cheyyaamo?'],
    nearbyCount: n => `👥 ${n} peru aduthundu`,
    friendsOnly: '⭐ Friends mathram',
    voiceLabel: 'Voice status (optional aanu, 10s vare)',
    voiceRecord: '🎙 Record cheyyu', voiceStop: '⏹ Stop', voicePlay: '▶ Voice kelkku',
    voiceDelete: 'Voice delete cheyyu', voiceRecording: n => `Recording… ${n}s`,
    voiceRecorded: 'Voice record aayi — Save tap cheyyu ✓',
    voiceDeleted: 'Voice status delete aayi ✓',
    voiceUnsupported: 'Ee browser-il voice recording support illa.',
    voiceDenied: 'Microphone permission denied aayi.',
    voiceTooLarge: 'Aa voice note valare valuthaanu. Cheruthu try cheyyu.',
    streakDays: n => `🔥 ${n} divasam streak`,
    noticeBanner: 'Njangalude Instagram DM ippo temporarily restricted aanu. Doubt undenkil mail cheyyu:',
    recentTitle: 'Aduthu recently active aayavar',
    recentNote: 'Avar kazhinja 24 hour-il ivide undaayirunnu. Wave allenkil message ayakk — avar Vibzi open cheyyumbol kaanum.',
    activeAgo: b => ({ 'under-1h': '1 hour-inu ullil active aayirunnu', '1-3h': '1-3 hours munne active aayirunnu',
      '3-6h': '3-6 hours munne active aayirunnu', '6-12h': '6-12 hours munne active aayirunnu',
      '12-24h': '12-24 hours munne active aayirunnu' }[b] || 'Recently active aayirunnu'),
    liveNow: 'Ippo visible aanu',
    notifTitle: 'Alerts on aakku 🔔',
    notifBody: 'Wave, message, aduthu puthiya aal — Vibzi close cheythittum alerts varum. iPhone aanenkil aadyam Add to Home Screen cheythu, app-inu ullil ninnu alerts on aakku.',
    notifEnable: 'Alerts on aakku', notifLater: 'Pinneedu',
    notifOn: 'Alerts on aayi 🔔',
    notifFailed: 'Alerts on aakkan pattiyilla. iPhone aanenkil: aadyam Add to Home Screen cheyyu, avide ninnu Vibzi open cheythu alerts on aakku.',
    notifTest: '🔔 Test notification',
    notifTestSent: 'Test ayachu — Vibzi close cheythu notification varunnundo nokku',
    notifTestNone: 'Ee phone-il alert subscription illa. Aadyam alerts on aakku.',
    nearbyTeaser: n => `👋 Aduthu recently ${n} peru undaayirunnu — connect cheyyan Visible aaku`,
  },
};

let lang = localStorage.getItem('vibzi-lang') || 'en';
let me = null;            // {name, photo_url, handles}
let visible = false;
const RADIUS_CHOICES = [250, 500, 1000, 2000, 5000, 10000, 25000, 50000];
let radius = RADIUS_CHOICES.includes(Number(localStorage.getItem('vibzi-radius')))
  ? Number(localStorage.getItem('vibzi-radius')) : 5000; // default 5 km
let genderFilter = 'all'; // 'all' | 'female' | 'male' (client-side filter)
let campusOnly = false;   // show only people whose campus matches mine
let friendsOnly = false;  // show only people I've chatted/waved with
let friendTokens = new Set(); // chat tokens of conversation partners
let seenPeople = null;    // chat tokens from previous poll; null = baseline
let audioCtx = null;      // created/resumed on first user gesture
let heartbeatTimer = null;
let pollTimer = null;
let chatPollTimer = null;
let threadPollTimer = null;
let currentThread = null; // {chat, name, photo_url}
const $ = id => document.getElementById(id);
const t = () => STRINGS[lang];

/* ---------- dark mode ---------- */
let theme = localStorage.getItem('vibzi-theme') ||
  (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('[data-theme-toggle]').forEach(b => {
    b.textContent = theme === 'dark' ? '☀️' : '🌙';
  });
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#14201a' : '#14532d');
}
document.querySelectorAll('[data-theme-toggle]').forEach(b => {
  b.onclick = () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('vibzi-theme', theme);
    applyTheme();
  };
});
applyTheme();

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'error'), { data });
  return data;
}

/* ---------- Kerala poster wallpaper (SVG, time-of-day variants) ---------- */
function wallpaperSVG() {
  const hour = new Date().getHours();
  const slot = hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 20 ? 'evening' : 'night';
  const palettes = {
    morning:   ['#fde9c8', '#f7c873', '#e4572e', '#2e7d4f', '#14532d'],
    afternoon: ['#dff0e2', '#a8d5a2', '#f2a541', '#2e7d4f', '#14532d'],
    evening:   ['#fbd9b0', '#f08a4b', '#d64524', '#276749', '#0f3d22'],
    night:     ['#1d3557', '#2a4a73', '#f7efdd', '#1d6a3c', '#0b2e1a'],
  };
  // 5 variants per time of day; per-user daily pick.
  const seedStr = (me?.name || 'vibzi') + new Date().toDateString() + slot;
  let seed = 0; for (const c of seedStr) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const variant = seed % 5;
  const [sky, glow, sun, hill, deep] = palettes[slot];
  const sunX = [90, 200, 310, 150, 260][variant];
  const sunY = slot === 'night' ? 42 : [58, 40, 66, 48, 36][variant];
  const palms = [40, 120, 300, 360, 210].slice(0, 3 + (variant % 3));
  const palm = x => `
    <path d="M${x} 150 Q${x + 6} 105 ${x + 2} 78" stroke="${deep}" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${[-38, -18, 0, 18, 38].map(a =>
      `<path d="M${x + 2} 78 Q${x + 2 + a} ${58 - Math.abs(a) / 3} ${x + 2 + a * 1.7} ${76 + Math.abs(a) / 2}" stroke="${deep}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}`;
  return `<svg viewBox="0 0 400 160" role="img" aria-label="Kerala poster">
    <rect width="400" height="160" fill="${sky}"/>
    <circle cx="${sunX}" cy="${sunY}" r="46" fill="${glow}" opacity="0.55"/>
    <circle cx="${sunX}" cy="${sunY}" r="26" fill="${sun}"/>
    <path d="M0 118 Q100 92 210 112 T400 104 V160 H0 Z" fill="${hill}"/>
    <path d="M0 138 Q120 122 240 134 T400 130 V160 H0 Z" fill="${deep}"/>
    <path d="M0 146 Q200 136 400 144 V160 H0 Z" fill="${slot === 'night' ? '#274b63' : '#7fb8a4'}" opacity="0.85"/>
    ${palms.map(palm).join('')}
    <g transform="translate(${[60, 250, 150, 320, 90][variant]} 116)">
      <rect x="0" y="0" width="52" height="20" rx="4" fill="#c93b22"/>
      <rect x="4" y="4" width="9" height="8" fill="#f7efdd"/><rect x="16" y="4" width="9" height="8" fill="#f7efdd"/>
      <rect x="28" y="4" width="9" height="8" fill="#f7efdd"/><rect x="40" y="4" width="8" height="8" fill="#f7efdd"/>
      <circle cx="12" cy="21" r="5" fill="#22301f"/><circle cx="40" cy="21" r="5" fill="#22301f"/>
    </g>
    <path d="M${[300, 70, 330, 180, 240][variant]} 148 q14 6 34 0 l-5 6 h-24 Z" fill="${deep}"/>
  </svg>`;
}

function greetingWord() {
  const h = new Date().getHours();
  return h < 5 ? t().night : h < 12 ? t().morning : h < 17 ? t().afternoon : h < 20 ? t().evening : t().night;
}

/* ---------- site notice banner (Instagram DM restriction) ---------- */
const NOTICE_KEY = 'vibzi-notice-dm-restricted-dismissed';
function renderNotice() {
  const banner = $('noticeBanner');
  if (!banner) return;
  let dismissed = false;
  try { dismissed = localStorage.getItem(NOTICE_KEY) === '1'; } catch {}
  banner.hidden = dismissed;
  if (dismissed) return;
  $('noticeText').innerHTML =
    `${t().noticeBanner} <a href="mailto:vibzi2025@gmail.com">vibzi2025@gmail.com</a>`;
}
$('noticeDismiss').onclick = () => {
  try { localStorage.setItem(NOTICE_KEY, '1'); } catch {}
  $('noticeBanner').hidden = true;
};

/* ---------- language ---------- */
function renderLangToggles() {
  for (const id of ['langToggleLogin', 'langToggleApp']) {
    $(id).innerHTML = ['en', 'ml'].map(l =>
      `<button data-lang="${l}" class="${l === lang ? 'active' : ''}">${l === 'en' ? 'English' : 'മലയാളം'}</button>`).join('');
    $(id).querySelectorAll('button').forEach(b => b.onclick = () => {
      lang = b.dataset.lang;
      localStorage.setItem('vibzi-lang', lang);
      applyLanguage();
    });
  }
}
function applyLanguage() {
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t()[el.dataset.i18n] || ''; });
  $('addInstaBtn').textContent = t().addInsta;
  $('addSnapBtn').textContent = t().addSnap;
  $('saveProfileBtn').textContent = t().save;
  $('logoutBtn').textContent = t().logout;
  $('goVisibleBtn').textContent = t().goVisible;
  $('hideBtn').textContent = t().hideMe;
  $('inviteBtn').textContent = t().invite;
  $('notifTestBtn').textContent = t().notifTest;
  $('addIdTitle').textContent = t().addIdTitle;
  $('addIdBody').textContent = t().addIdBody;
  $('addIdBtn').textContent = t().addIdBtn;
  $('addIdLaterBtn').textContent = t().addIdLater;
  $('notifTitle').textContent = t().notifTitle;
  $('notifBody').textContent = t().notifBody;
  $('notifEnableBtn').textContent = t().notifEnable;
  $('notifLaterBtn').textContent = t().notifLater;
  $('deleteAccountBtn').textContent = t().deleteAccount;
  $('recordVoiceBtn').textContent = mediaRecorder?.state === 'recording' ? t().voiceStop : t().voiceRecord;
  $('playVoiceBtn').textContent = t().voicePlay;
  $('deleteVoiceBtn').textContent = t().voiceDelete;
  $('statusInput').placeholder = t().statusPlaceholder;
  $('campusInput').placeholder = t().campusPlaceholder;
  renderNotice();
  renderLangToggles();
  if (me) { renderHeader(); renderRadarStatus(); }
}

/* ---------- auth ---------- */
async function initGoogle() {
  const { googleClientId } = await api('/api/config');
  if (!googleClientId) {
    $('loginError').hidden = false;
    $('loginError').textContent = t().googleNotConfigured;
    return;
  }
  const tryInit = () => {
    if (!window.google?.accounts?.id) return setTimeout(tryInit, 300);
    google.accounts.id.initialize({
      client_id: googleClientId,
      callback: async ({ credential }) => {
        try {
          const { user } = await api('/api/auth/google', {
            method: 'POST', body: JSON.stringify({ credential }),
          });
          enterApp(user);
        } catch (e) {
          $('loginError').hidden = false;
          $('loginError').textContent = t().loginFailed + (e && e.message ? ` (${e.message})` : '');
        }
      },
    });
    google.accounts.id.renderButton($('googleBtn'),
      { theme: 'outline', size: 'large', shape: 'pill', locale: lang === 'ml' ? 'ml' : 'en' });
  };
  tryInit();
}

async function boot() {
  $('heroArtLogin').innerHTML = wallpaperSVG();
  applyLanguage();
  try {
    const data = await api('/api/me');
    visible = data.visible;
    enterApp(data.user);
  } catch {
    $('loginPage').hidden = false;
    initGoogle();
  }
}

function syncRadiusButtons() {
  $('radiusRow').querySelectorAll('button').forEach(x =>
    x.classList.toggle('active', Number(x.dataset.radius) === radius));
}
// Once a day: if people were recently active near their last known
// location but they are not visible, nudge them to Go visible.
async function maybeNearbyTeaser() {
  try {
    const today = new Date().toLocaleDateString('en-CA');
    if (localStorage.getItem('vibzi-nearby-teaser-date') === today) return;
    const data = await api('/api/nearby?radius=10000');
    const n = data.nearby_recent_count || 0;
    if (n > 0 && !visible) {
      localStorage.setItem('vibzi-nearby-teaser-date', today);
      showToast(t().nearbyTeaser(n));
    }
  } catch { /* teaser is best-effort */ }
}

function enterApp(user) {
  me = user;
  $('loginPage').hidden = true;
  $('appPage').hidden = false;
  renderHeader();
  renderProfileEditor();
  renderRadarStatus();
  syncRadiusButtons();
  if (visible) { startLoops(); refreshNearby(); } else maybeNearbyTeaser();
  refreshChatBadge();
  refreshFriendTokens();
  registerServiceWorker().then(() => {
    if ('Notification' in window && Notification.permission === 'granted') {
      ensurePushSubscription();
    }
  });
  clearInterval(chatPollTimer);
  chatPollTimer = setInterval(() => {
    refreshChatBadge();
    if (!$('section-chats').hidden) refreshChats();
  }, 10000);
}

function renderHeader() {
  $('wallpaper').innerHTML = wallpaperSVG();
  const first = (me.name || '').split(' ')[0];
  $('greetingText').textContent = `${greetingWord()}, ${first}`;
  $('headerPhoto').src = me.photo_url || '/logo.svg';
  $('radarCentre').src = me.photo_url || '/logo.svg';
}

/* ---------- sections ---------- */
document.querySelectorAll('.bottom-nav button').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.bottom-nav button').forEach(b => b.classList.toggle('active', b === btn));
    showSection(btn.dataset.section);
  };
});

function showSection(name) {
  for (const s of ['radar', 'nearby', 'chats', 'thread', 'myids']) {
    $(`section-${s}`).hidden = s !== name;
  }
  document.querySelectorAll('.bottom-nav button').forEach(b =>
    b.classList.toggle('active', b.dataset.section === name ||
      (name === 'thread' && b.dataset.section === 'chats')));
  if (name !== 'thread') { clearInterval(threadPollTimer); currentThread = null; }
  if (name === 'chats') refreshChats();
  if (name === 'radar' || name === 'nearby') refreshNearby();
}

/* ---------- chat ---------- */
async function refreshChatBadge() {
  try {
    const { unreadTotal, waves } = await api('/api/chats');
    const badge = $('chatBadge');
    badge.hidden = !unreadTotal;
    badge.textContent = unreadTotal > 99 ? '99+' : unreadTotal;
    checkWaves(waves);
  } catch { /* chat may not be set up yet */ }
}
async function refreshFriendTokens() {
  try {
    const { chats } = await api('/api/chats');
    friendTokens = new Set(chats.map(c => c.chat));
  } catch { /* chat may not be set up yet */ }
}
async function refreshChats() {
  try {
    const { chats, unreadTotal, waves } = await api('/api/chats');
    checkWaves(waves);
    friendTokens = new Set(chats.map(c => c.chat));
    const badge = $('chatBadge');
    badge.hidden = !unreadTotal;
    badge.textContent = unreadTotal > 99 ? '99+' : unreadTotal;
    $('chatList').innerHTML = chats.length ? chats.map((c, i) => `
      <div class="chat-row" data-chat-row="${i}">
        <img class="person-photo" src="${c.photo_url || '/logo.svg'}" alt="">
        <div class="chat-row-main">
          <div class="person-name">${escapeHtml(c.name)}${completeBadge(c)}</div>
          <div class="chat-last">${c.lastMine ? tickHtml(c.lastSeen) + ' ' : ''}${escapeHtml(c.lastBody)}</div>
        </div>
        ${c.unread ? `<span class="chat-unread">${c.unread}</span>` : ''}
      </div>`).join('')
      : `<div class="empty-note">${t().noChats}</div>`;
    $('chatList').querySelectorAll('[data-chat-row]').forEach(row => {
      row.onclick = () => openThread(chats[Number(row.dataset.chatRow)]);
    });
    refreshBlocked();
  } catch (e) {
    $('chatList').innerHTML = `<div class="empty-note">${e.data?.error === 'chat-not-set-up' ? t().chatNotSetUp : t().chatFailed}</div>`;
  }
}
function openThread(peer) {
  currentThread = peer;
  $('personSheet').hidden = true;
  $('threadPhoto').src = peer.photo_url || '/logo.svg';
  $('threadName').innerHTML = escapeHtml(peer.name) + completeBadge(peer);
  $('threadBlock').textContent = t().block;
  $('threadReport').textContent = t().report;
  $('icebreakers').hidden = true;
  $('threadSend').textContent = t().send;
  $('threadInput').placeholder = t().msgPlaceholder;
  $('threadError').hidden = true;
  $('threadMessages').innerHTML = '';
  showSection('thread');
  loadThread();
  clearInterval(threadPollTimer);
  threadPollTimer = setInterval(loadThread, 2500);
}
function tickHtml(seen) {
  return ` <span class="tick${seen ? ' seen' : ''}" title="${seen ? t().tickSeen : t().tickSent}" aria-label="${seen ? t().tickSeen : t().tickSent}">${seen ? '✓✓' : '✓'}</span>`;
}
async function loadThread() {
  if (!currentThread) return;
  try {
    const data = await api(`/api/chats/${currentThread.chat}/messages`);
    if (!currentThread) return;
    currentThread = { ...currentThread, ...data.peer };
    $('threadName').innerHTML = escapeHtml(data.peer.name) + completeBadge(data.peer);
    $('threadPhoto').src = data.peer.photo_url || '/logo.svg';
    const box = $('threadMessages');
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 200 ||
      window.scrollY + window.innerHeight > document.body.scrollHeight - 300;
    box.innerHTML = data.messages.map(m => `
      <div class="bubble ${m.mine ? 'mine' : 'theirs'}">${escapeHtml(m.body)}
        <div class="bubble-time">${new Date(m.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}${m.mine ? tickHtml(m.seen) : ''}</div>
      </div>`).join('') || `<div class="empty-note">${t().noChats}</div>`;
    renderIcebreakers(!data.messages.length);
    if (nearBottom) window.scrollTo(0, document.body.scrollHeight);
    refreshChatBadge();
  } catch (e) {
    $('icebreakers').hidden = true;
    showThreadError(e);
  }
}
function renderIcebreakers(show) {
  const box = $('icebreakers');
  box.hidden = !show;
  if (!show) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="icebreaker-title">${t().icebreakerTitle}</div>` +
    t().icebreakers.map((q, i) =>
      `<button class="icebreaker-chip" data-icebreaker="${i}">${escapeHtml(q)}</button>`).join('');
  box.querySelectorAll('[data-icebreaker]').forEach(chip => {
    chip.onclick = () => {
      $('threadInput').value = t().icebreakers[Number(chip.dataset.icebreaker)];
      sendThreadMessage(); // sends directly
    };
  });
}
function showThreadError(e) {
  const code = e.data?.error;
  $('threadError').hidden = false;
  $('threadError').textContent =
    code === 'blocked' ? t().blockedNote :
    code === 'not-nearby' ? t().chatNotNearby :
    code === 'rate-limited' ? t().chatRateLimited :
    code === 'chat-not-set-up' ? t().chatNotSetUp : t().chatFailed;
}
async function sendThreadMessage() {
  const input = $('threadInput');
  const body = input.value.trim();
  if (!body || !currentThread) return;
  input.value = '';
  $('icebreakers').hidden = true;
  // Optimistic bubble: show instantly, server confirms in background.
  const box = $('threadMessages');
  const empty = box.querySelector('.empty-note'); if (empty) empty.remove();
  box.insertAdjacentHTML('beforeend',
    `<div class="bubble mine">${escapeHtml(body)}<div class="bubble-time">${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}${tickHtml(false)}</div></div>`);
  window.scrollTo(0, document.body.scrollHeight);
  try {
    await api(`/api/chats/${currentThread.chat}/messages`, {
      method: 'POST', body: JSON.stringify({ body, radius }),
    });
    $('threadError').hidden = true;
    await loadThread();
    window.scrollTo(0, document.body.scrollHeight);
  } catch (e) {
    input.value = body;
    showThreadError(e);
  }
}
$('threadSend').onclick = sendThreadMessage;
$('threadInput').addEventListener('keydown', e => { if (e.key === 'Enter') sendThreadMessage(); });
$('threadBack').onclick = () => showSection('chats');
$('threadReport').onclick = () => {
  if (currentThread) openReport(currentThread.chat, 'thread');
};
$('threadBlock').onclick = async () => {
  if (!currentThread || !confirm(t().confirmBlock)) return;
  try {
    await api(`/api/chats/${currentThread.chat}/block`, { method: 'POST', body: '{}' });
    showSection('chats');
  } catch (e) { showThreadError(e); }
};

/* ---------- report ---------- */
let reportTarget = null; // {chat, from: 'sheet' | 'thread'}
let reportReason = 'spam';
const REPORT_REASONS = [
  ['spam', 'reportSpam'], ['harassment', 'reportHarassment'],
  ['fake-profile', 'reportFake'], ['other', 'reportOther'],
];
function openReport(chat, from) {
  reportTarget = { chat, from };
  reportReason = 'spam';
  $('reportTitle').textContent = t().reportTitle;
  $('reportNote').value = '';
  $('reportNote').placeholder = t().reportNotePlaceholder;
  $('reportError').hidden = true;
  $('reportSubmit').textContent = t().reportSubmit;
  $('reportSubmit').disabled = false;
  $('reportCancel').textContent = t().cancel;
  renderReportReasons();
  $('reportSheet').hidden = false;
}
function renderReportReasons() {
  $('reportReasons').innerHTML = REPORT_REASONS.map(([value, key]) =>
    `<button class="report-reason${value === reportReason ? ' active' : ''}" data-reason="${value}">${t()[key]}</button>`).join('');
  $('reportReasons').querySelectorAll('[data-reason]').forEach(b => {
    b.onclick = () => { reportReason = b.dataset.reason; renderReportReasons(); };
  });
}
function closeReport() { $('reportSheet').hidden = true; reportTarget = null; }
$('reportClose').onclick = closeReport;
$('reportCancel').onclick = closeReport;
$('reportSheet').addEventListener('click', e => {
  if (e.target === $('reportSheet')) closeReport();
});
$('reportSubmit').onclick = async () => {
  if (!reportTarget) return;
  const { chat, from } = reportTarget;
  $('reportSubmit').disabled = true;
  try {
    await api(`/api/chats/${chat}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason: reportReason, note: $('reportNote').value.trim() }),
    });
    closeReport();
    showToast(t().reportDone); // reported + auto-blocked
    if (from === 'thread') showSection('chats');
    else { $('personSheet').hidden = true; refreshNearby(); }
  } catch (e) {
    const code = e.data?.error;
    $('reportError').hidden = false;
    $('reportError').textContent =
      code === 'report-rate-limited' ? t().reportRateLimited :
      code === 'report-not-set-up' ? t().reportNotSetUp : t().reportFailed;
    $('reportSubmit').disabled = false;
  }
};


/* ---------- incoming wave popup ---------- */
let waveQueue = [];
let waveShowing = null;
function seenWaveIds() {
  try { return new Set(JSON.parse(localStorage.getItem('vibzi-seen-waves') || '[]')); }
  catch { return new Set(); }
}
function markWaveSeen(id) {
  const seen = seenWaveIds(); seen.add(id);
  try { localStorage.setItem('vibzi-seen-waves', JSON.stringify([...seen].slice(-100))); } catch {}
}
function checkWaves(waves) {
  if (!Array.isArray(waves)) return;
  const seen = seenWaveIds();
  for (const w of waves) {
    if (seen.has(w.id) || waveShowing?.id === w.id || waveQueue.some(q => q.id === w.id)) continue;
    if (currentThread && currentThread.chat === w.chat) { markWaveSeen(w.id); continue; }
    waveQueue.push(w);
  }
  showNextWave();
}
function showNextWave() {
  if (waveShowing || !waveQueue.length) return;
  waveShowing = waveQueue.shift();
  markWaveSeen(waveShowing.id);
  $('wavePhoto').src = waveShowing.photo_url || '/logo.svg';
  $('waveTitle').textContent = t().wavedAtYou(waveShowing.name);
  $('waveViewBtn').textContent = t().waveView;
  $('waveDismissBtn').textContent = t().waveDismiss;
  $('waveSheet').hidden = false;
  try { navigator.vibrate?.([80, 40, 80]); } catch { /* ignore */ }
  beep();
}
function closeWave() {
  $('waveSheet').hidden = true;
  waveShowing = null;
  showNextWave();
}
$('waveDismissBtn').onclick = closeWave;
$('waveViewBtn').onclick = () => {
  const w = waveShowing;
  closeWave();
  if (w) openThread({ chat: w.chat, name: w.name, photo_url: w.photo_url, complete: w.complete });
};

/* ---------- toast / invite / new-person alert ---------- */
let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
}
// WebAudio needs a user gesture first; arm it on any tap.
document.addEventListener('pointerdown', () => {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch { /* no audio — toast/vibrate still work */ }
});
function beep() {
  try {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + 0.35);
  } catch { /* ignore */ }
}
async function inviteFriends() {
  const text = t().shareText;
  if (navigator.share) {
    try { await navigator.share({ title: 'Vibzi', text }); return; }
    catch (e) { if (e.name === 'AbortError') return; /* fall through to copy */ }
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast(t().inviteCopied);
  } catch { showToast(text); }
}
$('inviteBtn').onclick = inviteFriends;

/* ---------- browser notifications (app-open alerts only) ---------- */
const NOTIF_DISMISS_KEY = 'vibzi-notif-dismissed-at';
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches ||
  navigator.standalone === true;
function maybePromptNotifications() {
  // iPhone Safari tab: Notification/PushManager do not exist until the
  // site is Added to Home Screen — still show the sheet so the user
  // learns that step instead of silently getting no closed-app alerts.
  if (isIOS && !isStandalone) { $('notifSheet').hidden = false; return; }
  if (!('Notification' in window) || Notification.permission !== 'default') return;
  try {
    const dismissedAt = Number(localStorage.getItem(NOTIF_DISMISS_KEY) || 0);
    if (Date.now() - dismissedAt < 7 * 24 * 3600000) return; // ask again after a week
  } catch { /* ignore */ }
  $('notifSheet').hidden = false;
}
$('notifEnableBtn').onclick = async () => {
  $('notifSheet').hidden = true;
  try {
    if (!('Notification' in window) || !('PushManager' in window)) {
      showToast(t().notifFailed); // e.g. iPhone browser tab, not installed
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      const ok = await ensurePushSubscription();
      showToast(ok ? t().notifOn : t().notifFailed);
    } else localStorage.setItem(NOTIF_DISMISS_KEY, String(Date.now()));
  } catch { showToast(t().notifFailed); }
};
/* Real Web Push: service worker + VAPID subscription saved server-side,
   so waves/messages/new-nearby arrive even when the app is closed.
   iOS: only works after Add to Home Screen (installed PWA). */
let swRegistration = null;
async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    swRegistration = await navigator.serviceWorker.register('/sw.js');
    return swRegistration;
  } catch { return null; }
}
function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - base64.length % 4) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
}
async function ensurePushSubscription() {
  if (!('PushManager' in window) || !('Notification' in window) ||
      Notification.permission !== 'granted') return false;
  try {
    await registerServiceWorker();
    // subscribe() needs an ACTIVE service worker; register() alone can
    // resolve while it is still installing, which silently failed before.
    const reg = await navigator.serviceWorker.ready;
    const { vapidPublicKey } = await api('/api/config');
    if (!vapidPublicKey) return false; // push not configured on server yet
    const key = urlBase64ToUint8Array(vapidPublicKey);
    let sub = await reg.pushManager.getSubscription();
    if (sub) {
      // A subscription made with a different VAPID key can never receive
      // our pushes (push service rejects them) — replace it.
      const existing = sub.options?.applicationServerKey
        ? new Uint8Array(sub.options.applicationServerKey) : null;
      const sameKey = existing && existing.length === key.length &&
        existing.every((b, i) => b === key[i]);
      if (!sameKey) { await sub.unsubscribe().catch(() => {}); sub = null; }
    }
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      });
    }
    await api('/api/push/subscribe', {
      method: 'POST', body: JSON.stringify({ subscription: sub.toJSON() }),
    });
    return true;
  } catch (err) {
    console.warn('push subscription failed', err);
    return false;
  }
}
$('notifTestBtn').onclick = async () => {
  try {
    if ('Notification' in window && Notification.permission === 'default') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { showToast(t().notifFailed); return; }
    }
    const subscribed = await ensurePushSubscription();
    if (!subscribed) { showToast(t().notifFailed); return; }
    const out = await api('/api/push/test', { method: 'POST', body: '{}' });
    showToast(out.subscriptions ? t().notifTestSent : t().notifTestNone);
  } catch { showToast(t().notifFailed); }
};
$('notifLaterBtn').onclick = () => {
  $('notifSheet').hidden = true;
  try { localStorage.setItem(NOTIF_DISMISS_KEY, String(Date.now())); } catch {}
};
$('notifSheet').addEventListener('click', e => {
  if (e.target === $('notifSheet')) $('notifLaterBtn').onclick();
});
function fireNotification(title, body) {
  // App-open alert; closed-app alerts arrive via Web Push (sw.js).
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const n = new Notification(title, { body, icon: '/logo.svg', tag: 'vibzi-nearby' });
    n.onclick = () => { window.focus(); n.close(); };
  } catch { /* ignore */ }
}

/* ---------- radar / visibility ---------- */
function renderRadarStatus() {
  $('radarStatus').textContent = visible ? t().radarOn : t().radarOff;
  $('goVisibleBtn').hidden = visible;
  $('hideBtn').hidden = !visible;
}

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject({ code: 2 });
    navigator.geolocation.getCurrentPosition(resolve, reject,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  });
}

function goVisible() {
  // No handles yet? Friendly nudge first — but never block: "Later"
  // continues straight to going visible.
  if (!me.handles?.length) { $('addIdSheet').hidden = false; return; }
  startVisible();
}
$('addIdBtn').onclick = () => {
  $('addIdSheet').hidden = true;
  showSection('myids');
  let input = $('handlesEditor').querySelector('[data-platform="instagram"] input');
  if (!input) {
    $('handlesEditor').appendChild(handleRow('instagram'));
    input = $('handlesEditor').querySelector('[data-platform="instagram"] input');
  }
  setTimeout(() => {
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input.focus({ preventScroll: true });
  }, 60);
};
$('addIdLaterBtn').onclick = () => {
  $('addIdSheet').hidden = true;
  startVisible();
};

async function startVisible() {
  try {
    const pos = await getPosition();
    const vis = await api('/api/visible', {
      method: 'POST',
      body: JSON.stringify({
        lat: pos.coords.latitude, lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      }),
    });
    if (typeof vis.streak_days === 'number') me.streak_days = vis.streak_days;
    visible = true;
    seenPeople = null; // first poll is the baseline — no alert
    renderRadarStatus();
    startLoops();
    refreshNearby();
    maybePromptNotifications();
  } catch (err) {
    $('radarStatus').textContent =
      err.code === 1 ? t().locDenied :
      err.data?.error === 'location-too-imprecise' ? t().locImprecise :
      err.data?.error === 'location-jump' ? t().locJump :
      t().locUnavailable;
  }
}

async function heartbeat() {
  if (!visible) return;
  try {
    const pos = await getPosition();
    await api('/api/visible', {
      method: 'POST',
      body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
    });
  } catch { /* keep last fix; stale after 30 min until next open */ }
}
function startLoops() {
  stopLoops();
  // Stay visible until Hide: heartbeat only refreshes location/freshness.
  heartbeat();
  heartbeatTimer = setInterval(heartbeat, 60000);
  pollTimer = setInterval(refreshNearby, 20000);
}
function stopLoops() {
  clearInterval(heartbeatTimer); clearInterval(pollTimer);
}

$('goVisibleBtn').onclick = goVisible;
$('hideBtn').onclick = async () => {
  await api('/api/visible/hide', { method: 'POST', body: '{}' }).catch(() => {});
  visible = false;
  seenPeople = null;
  stopLoops();
  renderRadarStatus();
  renderPeople([], []);
};
$('radiusRow').querySelectorAll('button').forEach(b => {
  b.onclick = () => {
    radius = Number(b.dataset.radius);
    try { localStorage.setItem('vibzi-radius', String(radius)); } catch {}
    seenPeople = null;
    $('radiusRow').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
    refreshNearby();
  };
});

document.querySelectorAll('[data-gender-filter]').forEach(b => {
  b.onclick = () => {
    genderFilter = b.dataset.genderFilter;
    document.querySelectorAll('[data-gender-filter]').forEach(x =>
      x.classList.toggle('active', x.dataset.genderFilter === genderFilter));
    renderPeople(lastPeopleAll);
  };
});

document.querySelectorAll('[data-campus-toggle]').forEach(b => {
  b.onclick = () => {
    if (!campusOnly && !me?.campus) { showToast(t().campusNeed); return; }
    campusOnly = !campusOnly;
    document.querySelectorAll('[data-campus-toggle]').forEach(x => {
      x.classList.toggle('active', campusOnly);
      x.setAttribute('aria-pressed', String(campusOnly));
    });
    renderPeople(lastPeopleAll);
  };
});

document.querySelectorAll('[data-friends-toggle]').forEach(b => {
  b.onclick = async () => {
    friendsOnly = !friendsOnly;
    document.querySelectorAll('[data-friends-toggle]').forEach(x => {
      x.classList.toggle('active', friendsOnly);
      x.setAttribute('aria-pressed', String(friendsOnly));
    });
    if (friendsOnly) await refreshFriendTokens();
    renderPeople(lastPeopleAll);
  };
});

async function refreshNearby() {
  if (!visible) { renderPeople([], []); return; }
  try {
    const data = await api(`/api/nearby?radius=${radius}`);
    if (!data.visible) { visible = false; stopLoops(); renderRadarStatus(); }
    const people = data.people || [];
    if (visible) {
      const tokens = new Set(people.map(p => p.chat));
      if (seenPeople && people.some(p => !seenPeople.has(p.chat))) {
        showToast(t().newPerson);
        fireNotification(t().newPerson, t().nearbyTitle);
        try { navigator.vibrate?.([80, 40, 80]); } catch { /* ignore */ }
        beep();
      }
      seenPeople = tokens;
    }
    renderPeople(people, data.recent || []);
  } catch { /* transient; next poll retries */ }
}

let lastPeople = [];    // currently shown live+recent (after filters), for sheet/voice
let lastPeopleAll = []; // full live response, for re-filtering
let lastRecentAll = []; // full recently-active response
function applyPeopleFilters(list) {
  let out = list;
  // People who didn't set gender show only under All.
  if (genderFilter !== 'all') out = out.filter(p => p.gender === genderFilter);
  if (friendsOnly) out = out.filter(p => friendTokens.has(p.chat));
  if (campusOnly && me?.campus) {
    const mine = me.campus.trim().toLowerCase();
    out = out.filter(p => (p.campus || '').trim().toLowerCase() === mine);
  }
  return out;
}
function personCard(p, idx) {
  return `
    <div class="person-card${p.recently_active ? ' recent-card' : ''}" data-person="${idx}">
      <img class="person-photo" src="${p.photo_url || '/logo.svg'}" alt="">
      <div>
        <div class="person-name">${escapeHtml(p.name)}${completeBadge(p)}${streakBadge(p)}</div>
        <div class="person-dist">${p.recently_active
          ? `🕐 ${t().activeAgo(p.active_ago)} · ${p.distance}`
          : `🟢 ${t().liveNow} · ${p.distance}`}</div>
        ${p.voice_status ? `<button class="handle-chip voice-play-chip" data-voice="${idx}">${t().voicePlay}</button>` : ''}
        ${p.status ? `<div class="person-status">${escapeHtml(p.status)}</div>` : ''}
        ${p.campus ? `<div class="person-campus">🎓 ${escapeHtml(p.campus)}</div>` : ''}
        ${p.handles.map(h => handleChip(h)).join('')}
      </div>
    </div>`;
}
function renderPeople(people, recent = lastRecentAll) {
  lastPeopleAll = people;
  lastRecentAll = recent;
  const countEl = $('nearbyCount');
  countEl.hidden = !visible;
  countEl.textContent = t().nearbyCount(people.length); // live, unfiltered
  const live = applyPeopleFilters(people);
  const recentFiltered = applyPeopleFilters(recent);
  lastPeople = [...live, ...recentFiltered];
  // Radar dots: live people only (recent locations are stale).
  $('radarDots').innerHTML = live.map(p => {
    const angle = (p.sector * 45 - 90) * Math.PI / 180;
    const r = [0, 20, 34, 46][p.ring]; // % from centre
    const x = 50 + r * Math.cos(angle), y = 50 + r * Math.sin(angle);
    return `<img class="radar-dot" data-person="${live.indexOf(p)}" src="${p.photo_url || '/logo.svg'}" alt=""
      title="${escapeHtml(p.name)} · ${p.distance}" style="left:${x}%;top:${y}%">`;
  }).join('');
  // Nearby cards: live first, then recently active (async connect).
  let html = live.map((p, i) => personCard(p, i)).join('');
  if (visible && recentFiltered.length) {
    html += `<h3 class="serif section-title recent-title">${t().recentTitle}</h3>
      <p class="recent-note">${t().recentNote}</p>` +
      recentFiltered.map((p, i) => personCard(p, live.length + i)).join('');
  }
  if (!html) {
    html = `<div class="empty-note">${!visible ? t().radarOff
        : (lastPeopleAll.length || lastRecentAll.length) ? t().nobodyFilter
        : t().nobodyNear + '<br>' + t().nobodyHint +
          `<br><button class="ghost-btn invite-empty" data-invite>${t().invite}</button>`}</div>`;
  }
  $('nearbyList').innerHTML = html;
}

function handleChip(h) {
  const url = h.platform === 'instagram'
    ? `https://instagram.com/${h.value}` : `https://www.snapchat.com/add/${h.value}`;
  const label = `${h.platform === 'instagram' ? 'Instagram' : 'Snapchat'} · @${h.value}`;
  return `<a class="handle-chip" href="${url}" target="_blank" rel="noopener">${label}</a>
          <button class="handle-chip" data-copy="${h.value}">${t().copy}</button>`;
}
function openPersonSheet(p) {
  $('sheetPhoto').src = p.photo_url || '/logo.svg';
  $('sheetName').innerHTML = escapeHtml(p.name) + completeBadge(p) + streakBadge(p);
  $('sheetDist').textContent = p.recently_active
    ? `🕐 ${t().activeAgo(p.active_ago)} · ${p.distance}`
    : `🟢 ${t().liveNow} · ${p.distance}`;
  $('sheetHandles').innerHTML = (p.handles || []).map(h => {
    const url = h.platform === 'instagram'
      ? `https://instagram.com/${h.value}` : `https://www.snapchat.com/add/${h.value}`;
    const label = h.platform === 'instagram' ? 'Open Instagram' : 'Open Snapchat';
    return `<a class="open-btn ${h.platform}" href="${url}" target="_blank" rel="noopener">${label} · @${escapeHtml(h.value)}</a>
            <button class="handle-chip" data-copy="${escapeHtml(h.value)}">${t().copy} @${escapeHtml(h.value)}</button>`;
  }).join('') || '<div class="empty-note">No IDs shared</div>';
  $('sheetVoice').hidden = !p.voice_status;
  $('sheetVoice').textContent = t().voicePlay;
  $('sheetVoice').onclick = () => playVoice(p.voice_status);
  $('sheetStatus').hidden = !p.status;
  $('sheetStatus').textContent = p.status || '';
  $('sheetCampus').hidden = !p.campus;
  $('sheetCampus').textContent = p.campus ? `🎓 ${p.campus}` : '';
  $('sheetMsg').hidden = true;
  const waveBtn = $('sheetWave');
  waveBtn.textContent = t().wave;
  waveBtn.disabled = false;
  waveBtn.onclick = async () => {
    waveBtn.disabled = true;
    try {
      await api(`/api/chats/${p.chat}/wave`, {
        method: 'POST', body: JSON.stringify({ radius }),
      });
      $('sheetMsg').hidden = false;
      $('sheetMsg').textContent = t().waveSent;
      showToast(t().waveSent);
    } catch (e) {
      const code = e.data?.error;
      $('sheetMsg').hidden = false;
      $('sheetMsg').textContent =
        code === 'wave-cooldown' ? t().waveCooldown :
        code === 'not-nearby' ? t().chatNotNearby :
        code === 'blocked' ? t().blockedNote :
        code === 'rate-limited' ? t().chatRateLimited :
        code === 'chat-not-set-up' ? t().chatNotSetUp : t().chatFailed;
      waveBtn.disabled = false;
    }
  };
  $('sheetChat').textContent = t().chat;
  $('sheetChat').onclick = () => openThread(
    { chat: p.chat, name: p.name, photo_url: p.photo_url, complete: p.complete });
  $('sheetReport').textContent = t().report;
  $('sheetReport').onclick = () => openReport(p.chat, 'sheet');
  $('personSheet').hidden = false;
}
$('sheetClose').onclick = () => { $('personSheet').hidden = true; };
$('personSheet').addEventListener('click', e => {
  if (e.target === $('personSheet')) $('personSheet').hidden = true;
});
document.addEventListener('click', e => {
  const voiceBtn = e.target.closest('[data-voice]');
  if (voiceBtn) {
    const person = lastPeople[Number(voiceBtn.dataset.voice)];
    if (person?.voice_status) playVoice(person.voice_status);
    return; // don't open the sheet
  }
  if (e.target.closest('[data-invite]')) { inviteFriends(); return; }
  const card = e.target.closest('[data-person]');
  if (card && lastPeople[Number(card.dataset.person)]) {
    openPersonSheet(lastPeople[Number(card.dataset.person)]);
  }
  const btn = e.target.closest('[data-copy]');
  if (!btn) return;
  navigator.clipboard?.writeText(btn.dataset.copy);
  btn.textContent = t().copied;
  setTimeout(() => { btn.textContent = t().copy; }, 1500);
});

// Honest badge: complete profile (photo + handle + status/campus),
// NOT identity verification.
function streakBadge(p) {
  return (p?.streak_days || 0) >= 2
    ? ` <span class="streak-badge" title="${t().streakDays(p.streak_days)}">🔥${p.streak_days}</span>`
    : '';
}
let voiceAudio = null;
function playVoice(dataUrl) {
  try {
    voiceAudio?.pause();
    voiceAudio = new Audio(dataUrl);
    voiceAudio.play().catch(() => {});
  } catch { /* ignore */ }
}
function completeBadge(p) {
  return p?.complete
    ? ` <span class="complete-badge" title="${t().completeProfile}" aria-label="${t().completeProfile}">✓</span>`
    : '';
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- My IDs / profile ---------- */
function handleRow(platform, value = '') {
  const row = document.createElement('div');
  row.className = 'handle-row';
  row.dataset.platform = platform;
  row.innerHTML = `
    <span class="platform">${platform === 'instagram' ? 'Instagram' : 'Snapchat'}</span>
    <input type="text" value="${escapeHtml(value)}" placeholder="@username" autocapitalize="none" autocomplete="off">
    <button class="remove" aria-label="Remove">×</button>`;
  row.querySelector('.remove').onclick = () => row.remove();
  return row;
}
function renderProfileEditor() {
  $('nameInput').value = me.name || '';
  $('genderSelect').value = me.gender || '';
  $('statusInput').value = me.status || '';
  $('campusInput').value = me.campus || '';
  $('profilePhotoPreview').src = me.photo_url || '/logo.svg';
  $('ownStreak').hidden = !(me.streak_days >= 1);
  $('ownStreak').textContent = me.streak_days >= 1 ? t().streakDays(me.streak_days) : '';
  renderVoiceEditor();
  const editor = $('handlesEditor');
  editor.innerHTML = '';
  (me.handles?.length ? me.handles : [{ platform: 'instagram', value: '' }])
    .forEach(h => editor.appendChild(handleRow(h.platform, h.value)));
}
$('addInstaBtn').onclick = () => $('handlesEditor').appendChild(handleRow('instagram'));
$('addSnapBtn').onclick = () => $('handlesEditor').appendChild(handleRow('snapchat'));

let pendingPhoto = undefined; // data URL after resize
$('photoInput').onchange = () => {
  const file = $('photoInput').files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const scale = Math.max(size / img.width, size / img.height);
    const w = img.width * scale, h = img.height * scale;
    canvas.getContext('2d').drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    pendingPhoto = canvas.toDataURL('image/jpeg', 0.82);
    $('profilePhotoPreview').src = pendingPhoto;
    URL.revokeObjectURL(img.src);
  };
  img.onerror = () => showProfileError(t().photoTooLarge);
  img.src = URL.createObjectURL(file);
};

function showProfileError(msg) {
  $('profileError').hidden = false;
  $('profileError').textContent = msg;
  $('profileSaved').hidden = true;
}

$('saveProfileBtn').onclick = async () => {
  const btn = $('saveProfileBtn'); btn.disabled = true; btn.textContent = 'Saving…';
  const handles = [...$('handlesEditor').querySelectorAll('.handle-row')].map(row => ({
    platform: row.dataset.platform,
    value: row.querySelector('input').value,
  }));
  try {
    const { user } = await api('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({
        name: $('nameInput').value,
        gender: $('genderSelect').value || null,
        status: $('statusInput').value.trim() || null,
        campus: $('campusInput').value.trim() || null,
        handles,
        ...(pendingPhoto !== undefined ? { photo_url: pendingPhoto } : {}),
        ...(pendingVoice !== undefined ? { voice_status: pendingVoice } : {}),
      }),
    });
    me = user;
    pendingPhoto = undefined;
    pendingVoice = undefined;
    $('profileError').hidden = true;
    $('profileSaved').hidden = false;
    $('profileSaved').textContent = t().saved;
    renderHeader();
    renderProfileEditor();
    btn.textContent = 'Saved ✓';
    setTimeout(() => { btn.textContent = t().save; }, 2000);
  } catch (err) {
    btn.textContent = t().save;
    const e = err.data?.error;
    showProfileError(
      e === 'at-inside' ? t().errAtInside(err.data.value) :
      e === 'empty' ? t().errEmpty :
      e === 'photo-too-large' ? t().photoTooLarge :
      e === 'voice-too-large' || e === 'bad-voice' ? t().voiceTooLarge :
      t().errInvalid(err.data?.value || ''));
  } finally { btn.disabled = false; }
};

$('logoutBtn').onclick = async () => {
  if (visible) await api('/api/visible/hide', { method: 'POST', body: '{}' }).catch(() => {});
  await api('/api/auth/logout', { method: 'POST', body: '{}' }).catch(() => {});
  location.reload();
};

$('deleteAccountBtn').onclick = async () => {
  if (!confirm(t().confirmDelete1)) return;
  if (!confirm(t().confirmDelete2)) return;
  const btn = $('deleteAccountBtn'); btn.disabled = true;
  try {
    await api('/api/me', { method: 'DELETE' });
    location.reload(); // cookie cleared server-side -> back to login
  } catch {
    btn.disabled = false;
    showProfileError(t().deleteFailed);
  }
};

/* ---------- voice status recorder (max 10s) ---------- */
let pendingVoice = undefined; // undefined = unchanged, null = delete, string = new
let mediaRecorder = null;
let voiceChunks = [];
let voiceTimer = null;
function currentVoice() {
  return pendingVoice !== undefined ? pendingVoice : (me?.voice_status || null);
}
function renderVoiceEditor() {
  const has = Boolean(currentVoice());
  $('playVoiceBtn').hidden = !has;
  $('deleteVoiceBtn').hidden = !has;
  $('playVoiceBtn').textContent = t().voicePlay;
  $('deleteVoiceBtn').textContent = t().voiceDelete;
  if (mediaRecorder?.state !== 'recording') {
    $('recordVoiceBtn').textContent = t().voiceRecord;
  }
}
function voiceNote(msg) {
  $('voiceStatus').hidden = !msg;
  $('voiceStatus').textContent = msg || '';
}
$('playVoiceBtn').onclick = () => { const v = currentVoice(); if (v) playVoice(v); };
$('deleteVoiceBtn').onclick = async () => {
  if (pendingVoice !== undefined && !me?.voice_status) {
    pendingVoice = undefined; // just discard unsaved recording
    renderVoiceEditor(); voiceNote('');
    return;
  }
  $('deleteVoiceBtn').disabled = true;
  try {
    const { user } = await api('/api/profile', {
      method: 'PUT', body: JSON.stringify({ voice_status: null }),
    });
    me = user; pendingVoice = undefined;
    renderVoiceEditor(); voiceNote(t().voiceDeleted);
  } catch { voiceNote(t().chatFailed); }
  finally { $('deleteVoiceBtn').disabled = false; }
};
$('recordVoiceBtn').onclick = async () => {
  if (mediaRecorder?.state === 'recording') { mediaRecorder.stop(); return; }
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    voiceNote(t().voiceUnsupported); return;
  }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { voiceNote(t().voiceDenied); return; }
  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
    .find(m => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } });
  try {
    mediaRecorder = new MediaRecorder(stream, {
      ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 32000,
    });
  } catch { stream.getTracks().forEach(tr => tr.stop()); voiceNote(t().voiceUnsupported); return; }
  voiceChunks = [];
  mediaRecorder.ondataavailable = e => { if (e.data.size) voiceChunks.push(e.data); };
  mediaRecorder.onstop = () => {
    clearInterval(voiceTimer);
    stream.getTracks().forEach(tr => tr.stop());
    $('recordVoiceBtn').textContent = t().voiceRecord;
    const blob = new Blob(voiceChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      if (dataUrl.length > 300_000) { voiceNote(t().voiceTooLarge); return; }
      pendingVoice = dataUrl;
      renderVoiceEditor();
      voiceNote(t().voiceRecorded);
    };
    reader.readAsDataURL(blob);
  };
  mediaRecorder.start();
  $('recordVoiceBtn').textContent = t().voiceStop;
  let secs = 0;
  voiceNote(t().voiceRecording(0));
  voiceTimer = setInterval(() => {
    secs++;
    voiceNote(t().voiceRecording(secs));
    if (secs >= 10 && mediaRecorder?.state === 'recording') mediaRecorder.stop();
  }, 1000);
};

boot();

async function refreshBlocked() {
  try {
    const { blocked } = await api('/api/blocks');
    $('blockedTitle').hidden = !blocked.length;
    $('blockedTitle').textContent = t().blockedTitle || 'Blocked';
    $('blockedList').innerHTML = blocked.map((b, i) => `
      <div class="chat-row">
        <img class="person-photo" src="${b.photo_url || '/logo.svg'}" alt="">
        <div class="chat-row-main"><div class="person-name">${escapeHtml(b.name)}${completeBadge(b)}</div></div>
        <button class="handle-chip" data-unblock="${i}">${t().unblock || 'Unblock'}</button>
      </div>`).join('');
    $('blockedList').querySelectorAll('[data-unblock]').forEach(btn => {
      btn.onclick = async () => {
        btn.disabled = true;
        await api(`/api/chats/${blocked[Number(btn.dataset.unblock)].chat}/unblock`,
          { method: 'POST', body: '{}' }).catch(() => {});
        refreshChats();
      };
    });
  } catch { /* chat may not be set up yet */ }
}


/* ---------- college search / autocomplete ---------- */
(function collegeSearch() {
  const input = $('campusInput'), box = $('collegeSuggestions'), mail = $('collegeMailLink');
  if (!input || !box) return;
  const list = window.VIBZI_COLLEGES || [];
  function updateMail() {
    const typed = input.value.trim();
    const body = typed ? `Please add my college to Vibzi:\n\n${typed}` : 'Please add my college to Vibzi:';
    mail.href = 'mailto:vibzi2025@gmail.com?subject=' +
      encodeURIComponent('Vibzi: Add my college') + '&body=' + encodeURIComponent(body);
  }
  function hide() { box.hidden = true; box.innerHTML = ''; }
  input.addEventListener('input', () => {
    updateMail();
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) return hide();
    const matches = list.filter(c => c.toLowerCase().includes(q)).slice(0, 8);
    if (!matches.length) return hide();
    box.innerHTML = matches.map(c =>
      `<button type="button" class="college-option">${escapeHtml(c)}</button>`).join('');
    box.hidden = false;
    box.querySelectorAll('.college-option').forEach((btn, i) => {
      btn.onclick = () => { input.value = matches[i]; hide(); updateMail(); input.focus(); };
    });
  });
  input.addEventListener('blur', () => setTimeout(hide, 200));
  updateMail();
})();
