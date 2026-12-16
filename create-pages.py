from pathlib import Path
root = Path(__file__).parent / 'dist'
icons = {
 'calendar': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/>',
 'clock': '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 'pin': '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
}
bow = '''<svg class="bow-loop" viewBox="0 0 200 145" aria-hidden="true"><defs><linearGradient id="fold-ID" x1="0" y1="0" x2=".9" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" style="stop-color:var(--ribbon-dark)"/><stop offset=".22" style="stop-color:var(--ribbon-light)"/><stop offset=".44" style="stop-color:var(--ribbon)"/><stop offset=".72" style="stop-color:var(--ribbon-light)"/><stop offset="1" style="stop-color:var(--ribbon-dark)"/></linearGradient><linearGradient id="inside-ID"><stop style="stop-color:var(--ribbon-dark)"/><stop offset="1" style="stop-color:var(--ribbon)"/></linearGradient></defs><path d="M193 111C153 37 68 3 22 15C-10 22 9 96 39 112C70 131 136 106 193 111Z" fill="url(#fold-ID)"/><path d="M193 111C135 78 52 82 22 40C24 76 32 99 50 104C91 117 145 103 193 111Z" fill="url(#inside-ID)" opacity=".8"/><path d="M24 19C67 3 145 40 190 104" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.5"/><path d="M36 108C79 128 146 103 188 110" fill="none" stroke="#fff" stroke-opacity=".22"/></svg>'''
themes = {
 'monochrome': {'name':'Monochrome Sculptural','num':'12','top':'A little ceremony. A lasting impression.','title':'An invitation.<em>A moment.</em>','desc':'Some moments deserve a beautiful beginning. This one is yours.','type':'PAPER / INK / INTENTION','quote':'Great ideas begin with curiosity.<br><em>Great occasions begin with you.</em>'},
 'aurora': {'name':'Aurora Night','num':'09','top':'An invitation to what comes next.','title':'A new light.<em>A new idea.</em>','desc':'Step into a celebration of the people and possibilities that move us forward.','type':'LIGHT / COLOUR / POSSIBILITY','quote':'A spark of curiosity.<br><em>A universe of possibilities.</em>'},
 'pearl': {'name':'Pearl Glass','num':'06','top':'An occasion, beautifully unfolded.','title':'A warm welcome.<em>A bright beginning.</em>','desc':'A thoughtful invitation to share in something extraordinary.','type':'GLASS / LIGHT / WELCOME','quote':'Every new possibility starts<br><em>with a shared moment.</em>'},
}
themes = {'aurora': themes['aurora']}
for key,t in themes.items():
    ribbon = ''.join(f'<div class="ribbon-half {side}"><div class="ribbon-band"></div><div class="ribbon-tail"></div>{bow.replace("ID",side)}</div>' for side in ['left','right'])
    details = ''.join(f'''<div class="event-detail"><div class="detail-label"><svg viewBox="0 0 24 24" aria-hidden="true">{icons[icon]}</svg>{label}</div><div class="event-value" data-event="{field}">{sub}</div></div>''' for icon,label,field,sub in [('calendar','The date','date','18 December 2026'),('clock','The time','time','1:15 PM'),('pin','The venue','venue','Department of Artificial Intelligence')])
    html = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="{'#090e19' if key=='aurora' else '#eeede9'}"><meta name="description" content="A personal invitation to the 1st Alumni Meet. Open, explore, and leave your signature."><title>1st Alumni Meet — {t['name']}</title><link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="themes.css"><script src="portraits.js" defer></script><script src="frame-art.js" defer></script><script src="app.js" defer></script></head>
<body data-theme="{key}" data-paper="ivory">
<div class="ambient" aria-hidden="true"></div><div class="page-progress" aria-hidden="true"></div>
<a class="skip-link" href="#open-invitation">Skip to invitation</a>
<header class="site-header"><a class="brand" href="index.html" aria-label="1st Alumni Meet invitation"><span class="brand-icon" aria-hidden="true">‹›</span>1st Alumni Meet</a><nav class="header-actions" aria-label="Invitation controls"><button class="text-button" id="organizer-trigger" aria-haspopup="dialog">Edit guest &amp; event</button></nav><div class="header-line"></div></header>
<section class="guest-setup" id="guest-setup" aria-labelledby="setup-title"><div class="setup-card"><span class="eyebrow">1st Alumni Meet</span><h1 id="setup-title">A personal welcome.</h1><p>Select your guest, then prepare their sealed invitation.</p><div class="opening-guest"><label for="opening-guest-select">Invite a guest</label><select id="opening-guest-select" aria-label="Invite a guest"></select><button class="text-button" id="opening-edit" aria-haspopup="dialog">Add guest or edit details</button></div><label class="paper-label">Card theme<select class="paper-choice" aria-label="Card theme"></select></label><button class="primary-button" id="prepare-invitation">Next <span aria-hidden="true">→</span></button></div></section>
<section class="gate stationery" aria-label="Invitation" hidden inert>
 <div class="folio">
  <canvas class="art-frame" aria-hidden="true" hidden></canvas>
  <div class="corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <header class="card-title">
   <span>Special Invitation</span>
   <h1>1st Alumni Meet</h1>
   <div class="ornament" aria-hidden="true">✦</div>
  </header>
  <div class="wrapping">
  <div class="ribbon" aria-hidden="true">{ribbon}</div><div class="cut-beam" aria-hidden="true"></div>
  <button class="open-seal" id="open-invitation" aria-label="Split the ribbon and open your invitation"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 13M8 16 21 3m-9 9 2 2"/></svg><span>OPEN</span></button>
   <p>Tap the seal to open your invitation</p>
  </div>
  <main id="invitation" tabindex="-1" hidden inert>
   <div class="recipient">
    <div class="portrait" aria-hidden="true"><img alt="" hidden><span></span></div>
    <div><h2 data-guest-name></h2><p data-guest-role hidden></p></div>
   </div>
   <p class="wording">The <strong>Department of Artificial Intelligence</strong> at St. Vincent Pallotti College of Engineering &amp; Technology, Nagpur, cordially invites you to our <strong>1st Alumni Meet</strong>.</p>
   <section class="schedule" aria-label="Event details">{details}</section>
   <p class="wish" data-event="message">Your presence will make the occasion more special!</p>
   <div class="contacts">
   <div><strong>Mrs. Snehal Awachat</strong><span>Alumni Meet Faculty Coordinator</span><a href="tel:+918237776796">+91 82377 76796</a></div>
   <div><strong>Dr. Vikas Bhowate</strong><span>HOD AI</span></div>
  </div><button class="signature-slot" id="signature" aria-haspopup="dialog" aria-controls="signature-dialog"><span class="signature-preview"><img id="signature-preview" alt="Your saved signature" hidden><span id="signature-prompt">Sign invitation <span aria-hidden="true">↗</span></span></span><span class="slot-caption" id="slot-caption"></span></button>
  </main>
 </div>
 <nav class="card-actions" aria-label="Card controls">
  <button id="change-guest">← Change guest</button>
  <select class="paper-choice" aria-label="Card theme"></select><button id="skip-animation">Skip animation</button>
  <button id="replay" hidden>↶ Replay</button>
 </nav>
</section>
<dialog class="signature-dialog" id="signature-dialog" aria-labelledby="signature-title"><div class="signature-dialog-head"><div><span class="eyebrow">A mark to remember</span><h2 id="signature-title">Your signature.</h2><p data-guest-name></p></div><button class="secondary-button" id="close-signature" aria-label="Close signature board">Close ×</button></div>
   <div class="signature-area"><div class="canvas-card"><div class="canvas-topline"><span><i class="pen-dot"></i>Signature board</span><span>Finger · stylus · mouse</span></div><div class="canvas-wrap"><canvas class="signature-canvas" id="signature-canvas" tabindex="0" aria-label="Draw your signature with a finger, stylus, or mouse. Alternatively use Type signature below."></canvas></div><div class="baseline"><span>YOUR SIGNATURE</span><span>1st Alumni Meet</span></div></div>
   <div class="signature-controls"><div class="signature-tools"><button class="secondary-button" id="undo-signature" disabled>↶ Undo</button><button class="secondary-button" id="clear-signature" disabled>Clear pad</button></div><button class="primary-button" id="save-signature" disabled>Done</button></div>
   <button class="text-button" id="type-signature" style="font-size:10px;margin-top:10px">Prefer to type your signature?</button>
   <form id="typed-signature-form" hidden><div class="field"><label for="typed-signature">Type your name</label><input id="typed-signature" maxlength="80" autocomplete="name"></div><button type="submit" class="secondary-button">Use typed signature</button></form>
   <div class="signature-status" id="signature-status" role="status" aria-live="polite"></div>
   <p class="signature-note">Tap Done to return to the card. Your signature stays in this browser.</p>
   <div class="saved-panel" id="saved-panel" hidden><h3>A moment, remembered.</h3><p>Thank you, <span data-guest-name></span>. Your signature has been saved on this device.</p><div class="saved-actions"><button id="download-signature">Download signature ↓</button><button id="download-invitation">Download signed invitation ↓</button><button id="delete-signature" type="button">Delete saved signature</button><button id="next-guest">Next guest ↗</button></div></div>
   </div>
</dialog>
<dialog class="organizer-dialog" id="organizer-dialog" aria-labelledby="organizer-title"><div class="dialog-head"><div><span class="eyebrow">Make it personal</span><h2 id="organizer-title">Guest & event settings</h2></div><button class="close-dialog" id="close-organizer" aria-label="Close settings">×</button></div><div class="dialog-content"><p class="dialog-note">Select a guest or add a name manually. Settings and signatures are saved on this device.</p><form id="organizer-form">
<div class="field"><label for="guest-select">Management member / guest</label><select id="guest-select"></select></div>
<div class="two-fields"><div class="field"><label for="guest-name">Full name</label><input id="guest-name" maxlength="80" required autocomplete="off"></div><div class="field"><label for="guest-role">Designation</label><input id="guest-role" maxlength="100" autocomplete="off"></div></div>
<div class="field"><label for="guest-photo">Guest photo (this browser only)</label><input type="file" id="guest-photo" accept="image/jpeg,image/png,image/webp"></div>
<label id="remove-photo-label" hidden><input type="checkbox" id="remove-photo"> Remove saved photo</label>
<details><summary>Edit event details & invitation message</summary><div class="two-fields"><div class="field"><label for="event-date">Date</label><input id="event-date" maxlength="70"></div><div class="field"><label for="event-time">Time</label><input id="event-time" maxlength="70"></div></div><div class="field"><label for="event-venue">Venue</label><input id="event-venue" maxlength="140"></div><div class="field"><label for="event-message">Invitation message</label><textarea id="event-message" maxlength="1000"></textarea></div></details>
<section class="signature-storage"><h3>Signatures on this browser</h3>
<p id="signature-count"></p><p>Each guest’s signature stays here after refresh. Open their signed card to download or delete it. Clearing browser data also removes saved signatures.</p>
<button type="button" id="reset-signatures" class="secondary-button">Delete all signatures</button></section><div class="dialog-actions"><button type="button" class="secondary-button" id="apply-settings">Update invitation</button><button type="submit" class="primary-button">Present invitation <span class="arrow" aria-hidden="true">↗</span></button></div><p class="status-line" id="settings-status" role="status"></p>
</form></div></dialog><div class="toast" role="status" hidden></div>
<noscript><div style="position:fixed;inset:0;z-index:100;background:#fff;color:#222;padding:40px">1st Alumni Meet · 18 December 2026 · 1:15 PM · Department of Artificial Intelligence, St. Vincent Pallotti College of Engineering &amp; Technology, Nagpur</div></noscript>
</body></html>'''
    (root/f'{key}.html').write_text(html, encoding='utf-8')

(root/'index.html').write_text(html, encoding='utf-8')
(root/'favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#242421"/><path d="M5 26 32 13 59 26 32 39Z M16 32V45Q32 56 48 45V32 M57 27V44" fill="none" stroke="#f2f0e8" stroke-width="3"/></svg>')
print('Created the Aurora invitation and home page.')
