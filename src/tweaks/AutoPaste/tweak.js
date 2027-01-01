// AutoPaste - presses "Allow Paste" in iOS's paste prompt, and touches no other alert.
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
const ok1 = hook("UIAlertController", "viewWillAppear:", (self, orig, animated) => {
  orig();
  if (!pref("invisible") || !ours(self)) return;
  const view = curtain(self);
  // SpringBoard itself shows it again after 1.5 s (nil = NO), also if jinsb is closed in this moment.
  view.call("performSelector:withObject:afterDelay:", "setHidden:", null, 1.5);
  view.setHidden_(true); hidden = view;
  after(1.5, () => { if (hidden === view) hidden = null; });
});

const ok2 = hook("UIAlertController", "viewDidAppear:", (self, orig, animated) => {
  orig();
  if (!allowAction(self)) return;
  const view = hidden;
  if (excepted(self)) { log("paste prompt left alone (exception)"); return; }
  // not inside the callback: UIKit is still finishing the presentation
  after(0.02, () => {
    let done = false;
    try { done = self.isBeingDismissed() || press(self, allowAction(self)); } catch (e) { log("press: " + e); }
    if (!done) reveal(view);
    log(done ? "paste allowed" : "the button could not be pressed: the prompt is shown");
  });
});
log(ok1 && ok2 ? "ready" : "the alert could not be hooked");
