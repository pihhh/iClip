// ClipKey - an icon on the keyboard that opens the list of ClipLog (part of jinsb, by 34306).
// The list, its history and the pasting are ClipLog's. This only adds a small window with a button above the keyboard,
// and the button sends ClipLog's panel the message its own edge swipe sends (cl_swiped:).
const TAG = 0x434C47;                                     // ClipLog's windows
const app = cls("UIApplication").sharedApplication();
let win = null, button = null, shown = false, strips = [], said = "";

function say(what) { if (what !== said) { said = what; log(what); } }
function num(key, other) { const n = Number(pref(key)); return n > 0 ? n : other; }

function scene() { return app.windowSceneManager().activeDisplayWindowScene(); }

// The keyboard is up, upright, and the phone is not locked (the history must not open from the lock screen).
function wanted(s) {
  if (!s || Number(app.activeInterfaceOrientation()) !== 1) return false;
  const screen = s.screen(), b = screen.bounds();
  const keyboard = app.systemUIScenesCoordinator().inputUISceneController();
  if (!keyboard || !keyboard.call("pointInScreenFixedCoordinateSpace:isInsideKeyboardContentOnDisplay:", [b[2] / 2, b[3] - 110], screen.displayIdentity())) return false;
  return !cls("SBLockScreenManager").sharedInstance().isUILocked();
}

function place(s) {
  const b = s.screen().bounds(), d = num("size", 40);
  const x = Math.min(b[2] - d, Math.max(0, b[2] * num("x", 50) / 100 - d / 2)), y = b[3] - num("y", 46) - d / 2;
  win.setFrame_([Math.round(x), Math.round(Math.min(b[3] - d, y)), d, d]);
  button.setFrame_([0, 0, d, d]);
}

function build(s) {
  const panels = views("CLPanel");
  if (!panels.length) { say("ClipLog is off, or its swipe is set to Off: no list to open"); return false; }
  win = cls("UIWindow").alloc().call("initWithWindowScene:", s);
  whenGone(win, "setHidden:", 1);                         // no dead icon stays if jinsb is closed
  win.setWindowLevel_(1100);                              // above the keyboard, below ClipLog's list (1101)
  win.setBackgroundColor_(cls("UIColor").clearColor());
  button = cls("UIButton").call("buttonWithType:", 1);
  button.call("setImage:forState:", cls("UIImage").call("systemImageNamed:", "doc.on.clipboard"), 0);
  button.setTintColor_(cls("UIColor").systemGrayColor()); // readable on a light and on a dark keyboard
  button.setAccessibilityLabel_("剪贴板记录");
  button.call("addTarget:action:forControlEvents:", panels[panels.length - 1], "cl_swiped:", 64);
  win.addSubview_(button);
  say("icon ready");
  return true;
}

// ClipLog's strip at the edge of the screen: narrow, and without the list in it.
function findStrips() {
  strips = [];
  for (const w of cls("UIWindow").call("allWindowsIncludingInternalWindows:onlyVisibleWindows:", true, false)) {
    if (Number(w.tag()) !== TAG) continue;
    const f = w.frame(); if (Math.min(f[2], f[3]) <= 20) strips.push(w);
  }
}
function setStrips(hidden) { for (const w of strips) if (w.isHidden() !== hidden) w.setHidden_(hidden); }

function hide() { if (shown) { win.setHidden_(true); shown = false; } }

function tick() {
  const s = scene(), up = wanted(s);
  if (!up) { hide(); return; }
  if (shown) return;
  if (!win && !build(s)) return;
  if (String(win.windowScene()) !== String(s)) win.setWindowScene_(s);      // the iPhone Duo's other display
  place(s); win.setHidden_(false); shown = true;
  if (pref("noswipe")) { findStrips(); setStrips(true); }
}
// A failure is logged once and does not stop the next look.
function safely(fn) { try { fn(); } catch (e) { say("error: " + e); } }

let on = true;
every(0.4, () => { if (on) safely(tick); });
after(5, () => safely(() => { if (on && pref("noswipe")) { findStrips(); setStrips(true); } }));    // ClipLog makes its strip after 2 s
onPrefs(() => safely(() => { if (shown) place(scene()); if (!strips.length) findStrips(); setStrips(!!pref("noswipe")); }));
onSwitch(state => safely(() => { on = state; if (!on) { hide(); setStrips(false); } }));
