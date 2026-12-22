/** The site keeps Palo Alto hours: night from 5 PM to 5 AM Pacific. */
const ZONE = "America/Los_Angeles"
const NIGHT_STARTS = 17 * 60
const DAY_STARTS = 5 * 60
/** A visitor's own pick, stored as "dark|<expiry ms>" or "light|<expiry ms>". */
const CHOICE_KEY = "theme-choice"

const clock = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, hour: "numeric", minute: "2-digit", hourCycle: "h23" })
const display = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, hour: "numeric", minute: "2-digit" })

export const formatPaloAltoTime = (now: Date) => display.format(now)

function minutesIntoDay(now: Date) {
  const [hour, minute] = clock.format(now).split(":").map(Number)
  return (hour % 24) * 60 + minute
}

export function isNightInPaloAlto(now: Date) {
  const m = minutesIntoDay(now)
  return m >= NIGHT_STARTS || m < DAY_STARTS
}

/** When day next turns to night, or night to day. */
export function nextChange(now: Date) {
  const target = isNightInPaloAlto(now) ? DAY_STARTS : NIGHT_STARTS
  const minutes = (target - minutesIntoDay(now) + 1440) % 1440
  return Math.floor(now.getTime() / 60000) * 60000 + minutes * 60000
}

/** The visitor's pick if it hasn't run out, otherwise whatever Palo Alto is doing. */
export function shouldBeNight(now: Date) {
  try {
    const [choice, until] = (localStorage.getItem(CHOICE_KEY) ?? "").split("|")
    if (Number(until) > now.getTime()) return choice === "dark"
  } catch {
    // Storage blocked: follow the clock.
  }
  return isNightInPaloAlto(now)
}

/** Remember a pick until the next sunrise or sunset. */
export function rememberChoice(night: boolean, now: Date) {
  try {
    localStorage.setItem(CHOICE_KEY, `${night ? "dark" : "light"}|${nextChange(now)}`)
  } catch {
    // Private browsing: the pick lasts for this page view.
  }
}

/**
 * The same decision as shouldBeNight, inlined in <head> to run before first
 * paint. Also notes whether this visit has already watched the picture form.
 */
export const themeBootScript = `(function () {
  var night = false;
  try {
    var t = new Intl.DateTimeFormat('en-US', { timeZone: '${ZONE}', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':');
    var m = (t[0] % 24) * 60 + +t[1];
    night = m >= ${NIGHT_STARTS} || m < ${DAY_STARTS};
    var c = (localStorage.getItem('${CHOICE_KEY}') || '').split('|');
    if (+c[1] > Date.now()) night = c[0] === 'dark';
  } catch (e) {}
  document.documentElement.classList.toggle('dark', night);
  try {
    if (sessionStorage.getItem('scene-formed')) document.documentElement.classList.add('scene-formed');
  } catch (e) {}
})();`
