// ClipKey - an icon on the keyboard that opens the list of ClipLog (part of jinsb, by 34306).
// The list and the pasting are ClipLog's; this only puts a button above the keyboard and, when tapped, sends
// ClipLog's panel the message its own edge swipe sends (cl_swiped:). It also hides ClipLog's edge strip so nothing
// opens the list by swiping.
const TAG = 0x434C47;
const app = cls("UIApplication").sharedApplication();
let win = null, button = null, shown = false, said = "";

function say(what) { if (what !== said) { said = what; log(what); } }
function num(key, other) { const n = Number(pref(key)); return n > 0 ? n : other; }
function scene() { try { return app.windowSceneManager().activeDisplayWindowScene(); } catch (e) { return null; } }

// Keyboard up, upright, phone unlocked (the history must not open over the lock screen).
function keyboardUp(s) {
  if (!s || Number(app.activeInterfaceOrientation()) !== 1) return false;
  if (cls("SBLockScreenManager").sharedInstance().isUILocked()) return false;
  const screen = s.screen(), b = screen.bounds();
  const kb = app.systemUIScenesCoordinator().inputUISceneController();
  return !!kb && !!kb.call("pointInScreenFixedCoordinateSpace:isInsideKeyboardContentOnDisplay:", [b[2] / 2, b[3] - 110], screen.displayIdentity());
}

function place(s) {
  const b = s.screen().bounds(), d = num("size", 40);
  const x = Math.min(b[2] - d, Math.max(0, b[2] * num("x", 50) / 100 - d / 2));
  const y = Math.min(b[3] - d, b[3] - num("y", 46) - d / 2);
  win.setFrame_([Math.round(x), Math.round(y), d, d]); button.setFrame_([0, 0, d, d]);
}

// Built once, as soon as ClipLog's panel exists, so the first show is instant (no lag).
function build(s) {
  const panels = views("CLPanel");
  if (!panels.length) { say("ClipLog is off, or its swipe is set to Off: nothing to open"); return false; }
  win = cls("UIWindow").alloc().call("initWithWindowScene:", s);
  whenGone(win, "setHidden:", 1);
  win.setWindowLevel_(1100); win.setBackgroundColor_(cls("UIColor").clearColor()); win.setHidden_(true);
  button = cls("UIButton").call("buttonWithType:", 1);
  button.call("setImage:forState:", cls("UIImage").call("systemImageNamed:", "doc.on.clipboard"), 0);
  button.setTintColor_(cls("UIColor").systemGrayColor());
  button.call("addTarget:action:forControlEvents:", panels[panels.length - 1], "cl_swiped:", 64);
  win.addSubview_(button); say("icon ready"); return true;
}

function strips() {
  const out = [];
  for (const w of cls("UIWindow").call("allWindowsIncludingInternalWindows:onlyVisibleWindows:", true, false)) {
    if (Number(w.tag()) !== TAG) continue; const f = w.frame(); if (Math.min(f[2], f[3]) <= 20) out.push(w);
  }
  return out;
}
function setStrips(hidden) { if (pref("noswipe") || !hidden) for (const w of strips()) if (w.isHidden() !== hidden) w.setHidden_(hidden); }

function hide() { if (shown && win) { win.setHidden_(true); shown = false; } }

let on = true, built = false;
function tick() {
  const s = scene();
  if (!s || !keyboardUp(s)) { hide(); return; }            // keyboard gone / app switched / locked -> hide at once
  if (!built) { if (!build(s)) return; built = true; }
  if (String(win.windowScene()) !== String(s)) win.setWindowScene_(s);
  place(s);
  if (!shown) { win.setHidden_(false); shown = true; if (pref("noswipe")) setStrips(true); }
}
function safely(fn) { try { fn(); } catch (e) { say("error: " + e); } }

every(0.12, () => { if (on) safely(tick); });                 // fast enough that show/hide track the keyboard
after(3, () => safely(() => setStrips(!!pref("noswipe"))));   // ClipLog makes its strip ~2 s in
onPrefs(() => safely(() => { if (shown) place(scene()); setStrips(!!pref("noswipe")); }));
onSwitch(state => safely(() => { on = state; if (!on) { hide(); setStrips(false); } }));
