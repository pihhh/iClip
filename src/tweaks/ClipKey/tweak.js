// ClipKey - a history of what was copied, opened with a button in the empty strip at the bottom of the keyboard.
// The history, the panel and the paste are those of ClipLog by 34306 (jinsb, tweak_sources/ClipLog/stay.js); the button is new.
if (typeof newClass !== "function" || typeof onPost !== "function" || typeof __jinsb === "undefined") throw new Error("ClipKey needs \"Stay without jinsb\" (the gear on the Log tab) switched on");
const app = () => cls("UIApplication").sharedApplication(), files = cls("NSFileManager").defaultManager(), TAG = 0x434B59;
const safe = (what, fn) => { try { return fn(); } catch (e) { log(what + ": " + e); } };

// ---- where the list is kept ---- (a script from a source is not told jinsb's own folder: the first place SpringBoard may write to)
const folder = ["/var/mobile/Library/ClipKey", "/var/mobile/Library/SpringBoard/ClipKey", "/var/mobile/Library/Caches/ClipKey"].find(f => {
  try { return files.createDirectoryAtPath_withIntermediateDirectories_attributes_error_(f, true, null, null) && files.isWritableFileAtPath_(f); } catch (e) { return false; }
});
if (!folder) throw new Error("no folder for the list can be written from here");
const LIST = folder + "/history.plist"; log("the list is in " + folder);

// ---- the list ---- an entry: { text, date } or { file, type, size, date }
const stored = cls("NSDictionary").dictionaryWithContentsOfFile_(LIST) || {};
let recent = stored.recents || [], kept = stored.favorites || [];
const pathOf = e => folder + "/" + String(e.file).split("/").pop(), drop = e => { if (e.file) files.removeItemAtPath_error_(pathOf(e), null); };
function save() {
  const d = cls("NSPropertyListSerialization").dataWithPropertyList_format_options_error_({ recents: recent, favorites: kept }, 200, 0, null);
  if (!d || !d.writeToFile_atomically_(LIST, true)) log("the list could not be written");
}
function trim() {
  const most = Number(pref("items")) >= 10 ? Number(pref("items")) : 100; let images = 0;
  recent = recent.filter((e, i) => { if (e.file) images++; if (i < most && !(e.file && images > 40)) return true; drop(e); return false; });
}
const same = (a, b) => a.file ? !!b.file && Number(a.size) === Number(b.size) && files.contentsEqualAtPath_andPath_(pathOf(a), pathOf(b)) : !b.file && a.text === b.text;
function add(e) {
  if (kept.some(k => same(e, k))) { drop(e); return; }
  recent = recent.filter(k => { if (!same(e, k)) return true; drop(k); return false; });
  e.date = new Date(); recent.unshift(e); trim(); save(); if (open) table.reloadData();
}

// ---- the pasteboard ----
// Its contents may only be promised, and iOS may ask the user first: they are read on an operation queue, never on the main thread.
const KINDS = [["com.compuserve.gif", "gif"], ["public.png", "png"], ["public.jpeg", "jpg"], ["public.heic", "heic"], ["org.webmproject.webp", "webp"], ["public.tiff", "tiff"]];
const board = () => cls("UIPasteboard").generalPasteboard(), queue = cls("NSOperationQueue").alloc().init(); queue.setMaxConcurrentOperationCount_(3);
let seen = -1;
function fetch(selector, argument, use) {
  const op = cls("NSInvocationOperation").alloc().initWithTarget_selector_object_(board(), selector, argument), change = seen; let left = 480; queue.addOperation_(op);
  const wait = () => after(0.25, () => {
    if (change !== seen) return;
    if (!op.isFinished()) { if (left-- > 0) wait(); else log("nothing came: the app that copied did not hand it over, or iOS still asks"); return; }
    safe("pasteboard", () => use(op.result()));
  });
  wait();
}
function takeImage(type, ending) {
  fetch("dataForPasteboardType:", type, data => {
    const e = { file: Date.now() + "." + ending, type, size: data ? Number(data.length()) : 0 };
    if (!e.size || e.size > 30000000 || !data.writeToFile_atomically_(pathOf(e), true)) { log("image left out (" + e.size + " bytes)"); return; }
    add(e);
  });
}
function look() {
  safe("pasteboard", () => {
    const pb = board(), n = pb.changeCount(); if (n === seen) return; seen = n;
    const types = pb.pasteboardTypes() || []; if (!types.length) return;
    if (types.some(t => /(Concealed|Transient)Type$/.test(t))) return;            // a password manager asks not to keep it
    const image = pref("images") && KINDS.find(k => types.includes(k[0]));
    if (image) takeImage(...image); else fetch("string", null, s => { if (typeof s === "string" && s.length && s.length < 100000) add({ text: s }); });
  });
}
// The word of a change can come before SpringBoard's pasteboard knows of it (the count is still the old one).
function lookAgain(was, turn) { if (turn < 3) after([0.3, 0.7, 2][turn], () => { if (seen !== was) return; look(); if (seen === was) lookAgain(was, turn + 1); }); }

// ---- the display ----
const color = name => cls("UIColor")[name](), sizeOf = b => [b[2], b[3]];
function sceneNow() {                            // SpringBoard's scene on the display in use
  try { const s = app().windowSceneManager().activeDisplayWindowScene(); if (s) return s; } catch (e) { }
  const all = (app().connectedScenes().allObjects() || []).filter(s => s.isKindOfClass_(cls("UIWindowScene")));
  return all.find(s => s.activationState() === 0) || all[0] || null;
}
function orientation() { let o = 1; try { o = Number(app().activeInterfaceOrientation()); } catch (e) { } return o >= 1 && o <= 4 ? o : 1; }
const missing = new Set();
function ask(what, fn, otherwise) { try { return fn(); } catch (e) { if (!missing.has(what)) { missing.add(what); log(what + " is not known here: " + e); } return otherwise; } }
const locked = () => ask("the lock", () => !!cls("SBLockScreenManager").sharedInstance().isUILocked(), false);
const lit = () => ask("the backlight", () => !!cls("SBBacklightController").sharedInstance().screenIsOn(), true);
// A window made here does not turn with the interface: its frame is that of the upright display.
function fixed([x, y, w, h], s, o) {
  const dx = x + w / 2 - s[0] / 2, dy = y + h / 2 - s[1] / 2, side = o >= 3, [cx, cy] = o === 2 ? [-dx, -dy] : o === 3 ? [-dy, dx] : o === 4 ? [dy, -dx] : [dx, dy], [W, H] = side ? [s[1], s[0]] : s, [a, b] = side ? [h, w] : [w, h];
  return [W / 2 + cx - a / 2, H / 2 + cy - b / 2, a, b];
}

// ---- the panel ----
let window = null, panel = null, table = null, open = false, screen = [0, 0], turned = 1, turn = 0;
const thumbs = cls("NSCache").alloc().init(); thumbs.setCountLimit_(60);
const entries = section => section ? recent : kept;
const measure = () => [Math.min(screen[0], 480), Math.round(screen[1] * 0.55)];
const place = shown => { const [W, H] = measure(); return fixed([(screen[0] - W) / 2, screen[1] - (shown ? H : 0), W, H], screen, turned); };
function lay() {                                 // the panel in its window, turned as the interface is
  const [W, H] = measure(), side = turned >= 3, angle = [0, 0, Math.PI, Math.PI / 2, -Math.PI / 2][turned], c = Math.cos(angle), s = Math.sin(angle);
  panel.setTransform_([1, 0, 0, 1, 0, 0]); panel.setBounds_([0, 0, W, H]); panel.setCenter_(side ? [H / 2, W / 2] : [W / 2, H / 2]); panel.setTransform_([c, s, -s, c, 0, 0]);
}
function slide(frame, seconds) { const V = cls("UIView"); V.beginAnimations_context_(null, null); V.setAnimationDuration_(seconds); window.setFrame_(frame); V.commitAnimations(); }
function close() { if (!open) return; open = false; slide(place(false), 0.25); after(0.3, () => { if (!open) window.setHidden_(true); }); }
function watch(mine) {                           // while it is open the phone may be turned, or locked
  after(0.4, () => {
    if (!open || mine !== turn) return;
    safe("turn", () => {
      const s = sceneNow(), now = s ? sizeOf(s.screen().bounds()) : screen, o = orientation();
      if (locked() || s && !s.isEqual_(window.windowScene())) { open = false; window.setHidden_(true); return; }
      if (o !== turned || now[0] !== screen[0] || now[1] !== screen[1]) { screen = now; turned = o; window.setFrame_(place(true)); lay(); }
    });
    watch(mine);
  });
}
function build(scene) {
  const [W, H] = measure();
  window = cls("UIWindow").alloc().initWithWindowScene_(scene); window.setWindowLevel_(1101); window.setTag_(TAG); window.setBackgroundColor_(color("clearColor")); window.setClipsToBounds_(true); window.layer().setCornerRadius_(22);
  panel = Panel.alloc().initWithFrame_([0, 0, W, H]); window.addSubview_(panel);
  const back = cls("UIVisualEffectView").alloc().initWithEffect_(cls("UIBlurEffect").effectWithStyle_(8)); back.setFrame_([0, 0, W, H]); back.setAutoresizingMask_(18); panel.addSubview_(back);
  const header = cls("UIView").alloc().initWithFrame_([0, 0, W, 54]); header.setAutoresizingMask_(2); panel.addSubview_(header);
  const grip = cls("UIView").alloc().initWithFrame_([W / 2 - 20, 7, 40, 5]); grip.setBackgroundColor_(color("tertiaryLabelColor")); grip.layer().setCornerRadius_(2.5); grip.setAutoresizingMask_(5); header.addSubview_(grip);
  const title = cls("UILabel").alloc().initWithFrame_([18, 18, 200, 28]); title.setText_("剪贴板"); title.setFont_(cls("UIFont").boldSystemFontOfSize_(20)); header.addSubview_(title);
  const x = cls("UIButton").buttonWithType_(7); x.setFrame_([W - 46, 16, 30, 30]); x.setAutoresizingMask_(1); x.addTarget_action_forControlEvents_(panel, "ck_close:", 64); header.addSubview_(x);
  const down = cls("UISwipeGestureRecognizer").alloc().initWithTarget_action_(panel, "ck_close:"); down.setDirection_(8); header.addGestureRecognizer_(down);
  table = cls("UITableView").alloc().initWithFrame_style_([0, 54, W, H - 54], 0); table.setAutoresizingMask_(18); table.setBackgroundColor_(color("clearColor")); table.setRowHeight_(64); table.setLayoutMargins_([0, 18, 0, 18]); table.setDataSource_(panel); table.setDelegate_(panel); panel.addSubview_(table);
}
function ready(scene) {
  if (panel) return; screen = sizeOf(scene.screen().bounds()); turned = orientation(); build(scene); window.setFrame_(place(false));
}
function show() {
  if (open) { close(); return; } if (locked()) return;
  look(); const scene = sceneNow(); if (!scene) { log("no scene for the panel"); return; } ready(scene);
  screen = sizeOf(scene.screen().bounds()); turned = orientation(); if (!scene.isEqual_(window.windowScene())) window.setWindowScene_(scene);
  window.setFrame_(place(false)); lay(); table.reloadData(); window.setHidden_(false); open = true; watch(++turn); slide(place(true), 0.3);
}

// ---- an entry is chosen ----
const C = __jinsb.tools.C; let client = 0n;
function key(usage, down) {                      // Command-V from SpringBoard into the field that still has the keyboard
  const allocator = C("CFAllocatorGetDefault"); if (!client) client = C("IOHIDEventSystemClientCreate", allocator); if (!client) return;
  const e = C("IOHIDEventCreateKeyboardEvent", allocator, C("mach_absolute_time"), 7n, BigInt(usage), BigInt(down), 0n); if (!e) { log("no key event"); return; }
  C("IOHIDEventSetSenderID", e, 0x8000000817319375n); C("IOHIDEventSystemClientDispatchEvent", client, e); C("CFRelease", e);
}
const paste = () => [[0xE3, 1], [0x19, 1], [0x19, 0], [0xE3, 0]].forEach(([usage, down], i) => after(0.02 + i * 0.04, () => safe("paste", () => key(usage, down))));
function pick(e) {
  const pb = board(); if (!e.file) pb.setString_(e.text);
  else {
    const path = pathOf(e), data = cls("NSData").dataWithContentsOfFile_(path), n = data ? Number(data.length()) : 0;
    if (n && n <= 0x40000) pb.setData_forPasteboardType_(data, e.type);
    else if (e.type !== "com.compuserve.gif") { const image = cls("UIImage").imageWithContentsOfFile_(path); if (image) pb.setImage_(image); }
    else pb.setItemProviders_([cls("NSItemProvider").alloc().initWithContentsOfURL_(cls("NSURL").fileURLWithPath_(path))]);
  }
  seen = pb.changeCount();
}
function thumb(e) {
  let t = thumbs.objectForKey_(e.file); if (t) return t; const full = cls("UIImage").imageWithContentsOfFile_(pathOf(e)); if (!full) return null;
  const [w, h] = full.size(), k = w > 0 && h > 0 ? Math.min(1, 52 / Math.max(w, h)) : 1;
  t = full.imageByPreparingThumbnailOfSize_([w * k, h * k]) || full; thumbs.setObject_forKey_(t, e.file); return t;
}
// The two buttons under a row: the row that was swiped last is the one they are about.
let swiped = null;
const act = fn => callback(() => { const at = swiped; swiped = null; if (at && entries(at[0])[at[1]] === at[2]) { fn(at); save(); } table.reloadData(); });
const remove = act(([section, row, e]) => { entries(section).splice(row, 1); drop(e); }), star = act(([section, row, e]) => { entries(section).splice(row, 1); entries(section ? 0 : 1).unshift(e); });

const Panel = newClass("JinsbClipKeyPanel", "UIView", {
  "ck_close:": ["v24@0:8@16", () => safe("panel", close)], "ck_button:": ["v24@0:8@16", () => safe("panel", show)],
  "numberOfSectionsInTableView:": ["q24@0:8@16", () => 2], "tableView:numberOfRowsInSection:": ["q32@0:8@16q24", (self, orig, t, section) => entries(section).length],
  "tableView:titleForHeaderInSection:": ["@32@0:8@16q24", (self, orig, t, section) => section ? (recent.length ? "最近" : "还没有复制过内容") : kept.length ? "★ 收藏" : null],
  "tableView:cellForRowAtIndexPath:": ["@32@0:8@16@24", (self, orig, t, at) => {
    const e = entries(at.section())[at.row()] || { text: "" }, kind = e.file ? "image" : "text";
    const c = t.dequeueReusableCellWithIdentifier_(kind) || cls("UITableViewCell").alloc().initWithStyle_reuseIdentifier_(3, kind), line = c.textLabel(), sub = c.detailTextLabel();
    c.setBackgroundColor_(color("clearColor")); line.setNumberOfLines_(2); line.setFont_(cls("UIFont").systemFontOfSize_(15)); sub.setTextColor_(color("secondaryLabelColor"));
    const when = cls("NSDateFormatter").localizedStringFromDate_dateStyle_timeStyle_(e.date || new Date(), 1, 1);
    if (e.file) { c.imageView().setImage_(safe("picture", () => thumb(e)) || null); line.setText_("图片"); sub.setText_(cls("NSByteCountFormatter").stringFromByteCount_countStyle_(Number(e.size) || 0, 0) + ", " + when); }
    else { line.setText_(String(e.text).slice(0, 300)); sub.setText_(when); }
    return c;
  }],
  "tableView:didSelectRowAtIndexPath:": ["v32@0:8@16@24", (self, orig, t, at) => {
    const e = entries(at.section())[at.row()]; if (!e) return;
    t.deselectRowAtIndexPath_animated_(at, true); safe("pick", () => pick(e)); close(); if (pref("paste")) after(0.15, paste);
  }],
  "tableView:trailingSwipeActionsConfigurationForRowAtIndexPath:": ["@32@0:8@16@24", (self, orig, t, at) => {
    const section = at.section(), e = entries(section)[at.row()], A = cls("UIContextualAction"); if (!e) return null; swiped = [section, at.row(), e];
    return cls("UISwipeActionsConfiguration").configurationWithActions_([A.contextualActionWithStyle_title_handler_(1, "删除", remove), A.contextualActionWithStyle_title_handler_(0, section ? "★" : "☆", star)]);
  }],
});

// ---- the button ----
// The keyboard belongs to another process, so the button is a small window of SpringBoard above it: only its own 60 x 40 points
// take touches. Whether the keyboard is there is asked eight times a second, of the same object ClipLog asks about a swipe.
const WIDTH = 60, HEIGHT = 40; let dock = null, button = null, shown = false, styled = "";
function keyboardAt(s, [W, H]) {                 // on both sides, in the rows of letters: no small floating keyboard, no bar of an app
  const keyboard = app().systemUIScenesCoordinator().inputUISceneController(), display = s.displayIdentity();
  return [0.25, 0.75].every(x => keyboard.pointInScreenFixedCoordinateSpace_isInsideKeyboardContentOnDisplay_([W * x, H - 150], display));
}
function make(scene) {                          // once, before the first keyboard: the button then shows without a delay
  if (dock) return; ready(scene);                // (the panel is the button's target)
  dock = cls("UIWindow").alloc().initWithWindowScene_(scene); dock.setWindowLevel_(1100); dock.setTag_(TAG); dock.setBackgroundColor_(color("clearColor")); dock.setHidden_(true);
  button = cls("UIButton").buttonWithType_(1); button.setFrame_([0, 0, WIDTH, HEIGHT]); button.setTintColor_(color("systemGrayColor")); button.setAccessibilityLabel_("剪贴板");
  button.addTarget_action_forControlEvents_(panel, "ck_button:", 64); dock.addSubview_(button);
}
function hide() { if (shown) { shown = false; dock.setHidden_(true); } }
function tick() {
  if (open || !lit() || orientation() !== 1 || locked()) { hide(); return; }
  const scene = sceneNow(); if (!scene) { hide(); return; }
  const s = scene.screen(), size = sizeOf(s.bounds()), [W, H] = size;
  if (!pref("force") && H / W < 1.9 || !keyboardAt(s, size)) { hide(); return; }       // (iPad, iPhone SE: keys down to the edge, no empty strip)
  make(scene);
  if (!scene.isEqual_(dock.windowScene())) { dock.setWindowScene_(scene); styled = ""; }
  const look = [W, H, pref("x"), pref("y"), pref("icon")].join();
  if (look !== styled) {
    styled = look; const x = W * (Number(pref("x")) || 50) / 100, y = H - (Number(pref("y")) || 46);
    dock.setFrame_([Math.max(0, Math.min(W - WIDTH, x - WIDTH / 2)), Math.min(H - HEIGHT, y - HEIGHT / 2), WIDTH, HEIGHT]);
    button.setImage_forState_(cls("UIImage").systemImageNamed_withConfiguration_("doc.on.clipboard", cls("UIImageSymbolConfiguration").configurationWithPointSize_(Number(pref("icon")) || 21)), 0);
  }
  if (!shown) { shown = true; dock.setHidden_(false); }
}
let failures = 0;
const stop = every(0.12, () => {
  try { tick(); failures = 0; } catch (e) { try { hide(); } catch (x) { } if (!failures++) log("button: " + e); if (failures >= 200) { log("the button is given up"); stop(); } }
});

after(1, () => safe("button", () => { const scene = sceneNow(); if (scene) make(scene); }));
const now = () => safe("pasteboard", () => { seen = board().changeCount(); });
now(); onPost("com.apple.pasteboard.notify.changed", () => { if (pref("late")) return; look(); lookAgain(seen, 0); });
onSwitch(on => { if (on) { now(); return; } open = false; if (window) window.setHidden_(true); hide(); });

// ---- the paste prompt ---- (was the tweak AutoPaste)
// Presses "Allow Paste" in iOS's paste prompt, and touches no other alert.
// The prompt is an alert that SpringBoard shows. Its button is found by its exact system label, so that the
// "Don't Allow" button or another permission's "Allow" can never match.
const LABELS = ["允许粘贴", "允許貼上", "Allow Paste", "Autoriser le collage", "Autoriser l’action Coller"];

function text(v) { return v === null || v === undefined ? "" : String(v).trim(); }

function allowAction(alert) {
  for (const action of alert.actions() || []) if (LABELS.includes(text(action.title()))) return action;
  return null;
}

function excepted(alert) {
  const shown = (text(alert.title()) + " " + text(alert.message())).toLowerCase();
  return text(pref("except")).split(/[,，、;；\n]/).map(s => s.trim().toLowerCase()).some(s => s && shown.includes(s));
}

// What UIKit does for a tap on the button: closes the alert and runs the button's handler.
function press(alert, action) {
  if (alert.respondsToSelector_("_dismissWithAction:")) { alert.call("_dismissWithAction:", action); return true; }
  const long = "_dismissAnimated:triggeringAction:triggeredByPopoverDimmingView:dismissCompletion:";
  if (alert.respondsToSelector_(long)) { alert.call(long, true, action, false, null); return true; }
  return false;
}

// The whole prompt with its dimming, so that nothing of it is drawn.
function curtain(alert) {
  const c = alert.presentationController(), v = c ? c.containerView() : null;
  return v || alert.view();
}
function reveal(view) { if (view) try { view.setHidden_(false); } catch (e) { log("reveal: " + e); } }

let hidden = null;                                        // the view that is hidden now
function ours(alert) { return allowAction(alert) !== null && !excepted(alert); }

// Before the first frame: hide it. Whatever fails later, the prompt is shown again, so that it can be answered by hand.
const ok1 = safe("paste prompt", () => hook("UIAlertController", "viewWillAppear:", (self, orig, animated) => {
  orig();
  if (!pref("allow") || !pref("invisible") || !ours(self)) return;
  const view = curtain(self);
  // SpringBoard itself shows it again after 1.5 s (nil = NO), also if jinsb is closed in this moment.
  view.call("performSelector:withObject:afterDelay:", "setHidden:", null, 1.5);
  view.setHidden_(true); hidden = view;
  after(1.5, () => { if (hidden === view) hidden = null; });
}));

const ok2 = safe("paste prompt", () => hook("UIAlertController", "viewDidAppear:", (self, orig, animated) => {
  orig();
  if (!pref("allow") || !allowAction(self)) return;
  const view = hidden;
  if (excepted(self)) { log("paste prompt left alone (exception)"); return; }
  // not inside the callback: UIKit is still finishing the presentation
  after(0.02, () => {
    let done = false;
    try { done = self.isBeingDismissed() || press(self, allowAction(self)); } catch (e) { log("press: " + e); }
    if (!done) reveal(view);
    log(done ? "paste allowed" : "the button could not be pressed: the prompt is shown");
  });
}));
if (!ok1 || !ok2) log("the paste prompt could not be hooked");
