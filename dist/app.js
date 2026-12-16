(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const STORE = 'svpcet.ai.alumniMeet2026.v1';
  // Verified against SVPCET's About Us directory and September 2026 SWAGATAM report.
  const guestRoles = [
    'Director, SVPCET', 'Financial Administrator, SVPCET', 'Management Member',
    'HoD – Computer Science & Engineering', 'HoD – Information Technology',
    'HoD – Mechanical Engineering', 'HoD – Electronics & Telecommunication Engineering',
    'HoD – Electrical Engineering', 'HoD – Civil Engineering', 'HoD – Artificial Intelligence',
    'HoD – Robotics & Artificial Intelligence', 'HoD – Computer Science & Engineering (Data Science)',
    'HoD – Computer Science & Engineering (Cyber Security)', 'HoD – Computer Science & Business Systems',
    'HoD – Industrial Internet of Things (IIoT)', 'Principal, SVPCET',
    'Head – Administration Department; Coordinator – Incubation & Entrepreneurship Development',
    'Dean Academics, SVPCET',
  ];
  const invitedGuests = ['Fr. Dr. Paul Chandrankunnel', 'Fr. Siju Jose', 'Fr. Dr. Stanley Wilson', 'Dr. Manoj Bramhe', 'Dr. Shabana Pathan', 'Dr. Sushant Satputaley', 'Dr. Harish Rajurkar', 'Dr. Jyoti Rothe', 'Dr. Abhay Hirekhan', 'Dr. Vikas Bhowate', 'Dr. Amit Bhende', 'Dr. Manish Gudadhe', 'Dr. Abhishek Pathak', 'Dr. Pravin Sen', 'Dr. Shriraghavan Madhubushi', 'Dr. Prashant Maheshwary', 'Dr. Homeshwar Nagpure', 'Dr. Pramod Lanjewar'].map((name, i) => ({ id: `invited-${i + 1}`, name, role: '' }));
  invitedGuests.forEach((guest, index) => { guest.role = guestRoles[index]; });
  const defaults = () => ({
    guestId: invitedGuests[0].id,
    guests: invitedGuests.map(g => ({ ...g })),
    event: {
      date: '18 December 2026',
      time: '1:15 PM',
      venue: 'Department of Artificial Intelligence',
      message: 'Your presence will make the occasion more special!',
    },
    signatureVersion: 2, signatures: {},
  });
  let storageAvailable = true;
  function readStore() {
    const fallback = defaults();
    try {
      const raw = localStorage.getItem(STORE);
      // Reuse locally edited guests, keeping the previous event and signatures separate.
      const previous = raw ? null : JSON.parse(localStorage.getItem('codekshetra.invitation.v1'));
      const data = raw ? JSON.parse(raw) : { ...fallback, guests: previous?.guests, guestId: previous?.guestId };
      if (!data || !Array.isArray(data.guests) || !data.guests.length) return fallback;
      data.guests = data.guests.filter(g => g && typeof g.id === 'string' && typeof g.name === 'string' && typeof g.role === 'string');
      if (!data.guests.length) return fallback;
      data.event = Object.fromEntries(Object.keys(fallback.event).map(k => [k, typeof data.event?.[k] === 'string' ? data.event[k] : fallback.event[k]]));
      if (data.event.time === '2:15 PM – 4:15 PM') data.event.time = fallback.event.time;
      // Update only the previous default titles, preserving edits and guest IDs.
      for (const guest of data.guests) {
        const updated = invitedGuests.find(g => g.id === guest.id && g.name.startsWith('Fr. Dr. '));
        if (!updated) continue;
        const oldName = updated.name.replace('Fr. Dr. ', 'Fr. ');
        if (guest.name === oldName) guest.name = updated.name;
        const snapshot = data.signatures?.[guest.id]?.guest;
        if (snapshot?.name === oldName) snapshot.name = updated.name;
      }
      for (const guest of invitedGuests) {
        const existing = data.guests.find(g => g.name.trim().replace(/\s+/g, ' ').toLowerCase() === guest.name.toLowerCase());
        if (existing) {
          if (!existing.role.trim()) existing.role = guest.role;
        } else if (!data.guests.some(g => g.id === guest.id)) data.guests.push({ ...guest });
      }
      // Retire pre-event test signatures once, without resetting recipients or settings.
      if (data.signatureVersion !== 2) {
        data.signatures = {};
        data.signatureVersion = 2;
        try { localStorage.setItem(STORE, JSON.stringify(data)); }
        catch { storageAvailable = false; }
      }
      data.signatures = data.signatures && typeof data.signatures === 'object' && !Array.isArray(data.signatures) ? data.signatures : {};
      if (!data.guests.some(g => g.id === data.guestId)) data.guestId = data.guests[0].id;
      return data;
    } catch { storageAvailable = false; return fallback; }
  }
  let data = readStore();
  let strokes = [];
  let typed = '';
  let activeStroke = null;
  let activePointer = null;
  let saved = false;
  let dirty = false;
  const drafts = new Map();
  const gate = $('.gate');
  const invitation = $('#invitation');
  const dialog = $('#organizer-dialog');
  const canvas = $('#signature-canvas');
  const context = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const timers = [];
  let opening = false;
  let opened = false;
  let toastTimer;
  let canvasWidth = 1;
  let canvasHeight = 1;

  function currentGuest() { return data.guests.find(g => g.id === data.guestId) || data.guests[0]; }
  function safeName(value) { return value.replace(/[^a-z0-9_-]/gi, '-').replace(/-+/g, '-').slice(0, 65) || 'guest'; }
  function persist() {
    try {
      localStorage.setItem(STORE, JSON.stringify(data));
      storageAvailable = true;
      return true;
    } catch { storageAvailable = false; return false; }
  }
  function toast(message) {
    const el = $('.toast');
    el.textContent = message; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 4000);
  }
  function setSignatureStatus(message, isError = false) {
    const el = $('#signature-status');
    el.textContent = message; el.classList.toggle('error', isError);
  }
  const papers = {ivory:'Ivory Gold', sage:'Sage', blue:'Porcelain', rose:'Rose', night:'Aurora',
    scroll:'A · Gilded', leaf:'B · Botanical', deco:'C · Art Deco', jaali:'D · Jaali'};
  // Source rectangles on the original 1536 x 1024 comparison board.
  // Use just the printed borders, leaving all lettering and portraits live.
  const frames = {
    scroll:[16,100,362,861,31,32],
    leaf:[395,100,362,861,36,29],
    deco:[777,100,361,861,27,28],
    jaali:[1157,100,360,861,29,28]
  };
  const artwork = new Image();
  const border = $('.art-frame');
  function drawFrame(ctx, width, height, key, exporting = false) {
    const [x,y,w,h,left,right] = frames[key];
    const scale = Math.min(width / w, height / h * 1.35);
    const top = Math.round(Math.min(103*scale, height*(exporting ? .087 : .119)));
    const bottom = Math.round(Math.min(85*scale, height*(exporting ? .075 : .099)));
    const edge = Math.min(width/w, scale);
    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    function patch(sx,sy,sw,sh,dx,dy,dw,dh) {
      ctx.drawImage(artwork,x+sx,y+sy,sw,sh,dx,dy,dw,dh);
    }
    // Follow each ornament beyond the main band, stopping before the sample type.
    const [tl,tr,bl,br] = {
      scroll:[52,52,80,80], leaf:[68,30,75,77],
      deco:[65,64,68,68], jaali:[60,60,62,62]
    }[key];
    const band = Math.round(edge*98);
    for (const [sy,sh,dy,dh] of [[0,103,0,top],[h-85,85,height-bottom,bottom]]) {
      patch(0,sy,98,sh,0,dy,band,dh);
      patch(98,sy,w-196,sh,band,dy,width-2*band,dh);
      patch(w-98,sy,98,sh,width-band,dy,band,dh);
    }
    const stripHeight = height-top-bottom;
    function side(rightSide, from, to, size) {
      const start = Math.round((from-103)*stripHeight/(h-188));
      const end = Math.round((to-103)*stripHeight/(h-188));
      const span = Math.round(size*band/98);
      patch(rightSide ? w-size : 0,from,size,to-from,rightSide ? width-span : 0,top+start,span,end-start);
    }
    for (const isRight of [true,false]) {
      const lower = key === 'leaf' && isRight ? 651 : key === 'deco' ? 654 : 710;
      side(isRight,103,160,isRight ? tr : tl);
      side(isRight,160,lower,isRight ? right : left);
      side(isRight,lower,h-85,isRight ? br : bl);
    }
    ctx.restore();
  }
  function renderFrame() {
    const key = document.body.dataset.paper;
    border.hidden = !frames[key];
    if (border.hidden || !artwork.naturalWidth || !sheet.clientWidth) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    border.width = Math.round(sheet.clientWidth*ratio);
    border.height = Math.round(sheet.clientHeight*ratio);
    drawFrame(border.getContext('2d'),border.width,border.height,key);
  }
  artwork.onload = renderFrame;
  artwork.src = frameArtwork;

  function selectPaper(value) {
    document.body.dataset.paper = Object.hasOwn(papers,value) ? value : 'ivory';
    document.body.classList.toggle('illustrated', !!frames[document.body.dataset.paper]);
    renderFrame();
    $$('.paper-choice').forEach(el => el.value = document.body.dataset.paper);
    $('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue('--paper').trim();
    fitInvitation();
  }
  function portraitFor(guest) {
    if (guest.photo) return guest.photo;
    const match = invitedGuests.find(g => g.name.toLowerCase() === guest.name.trim().toLowerCase());
    return match && guestPortraits[match.id];
  }
  function personalize() {
    const guest = currentGuest();
    const photo = $('.portrait img');
    const source = portraitFor(guest);
    photo.hidden = !source;
    if (source) photo.src = source;
    else photo.removeAttribute('src');
    const names = guest.name.replace(/^(?:(?:Fr|Dr|Prof|Mr|Mrs|Ms)\.\s*)+/i, '').split(/\s+/);
    $('.portrait span').textContent = source ? '' : (names[0][0] + (names.length > 1 ? names.at(-1)[0] : '')).toUpperCase();
    $$('[data-guest-name]').forEach(el => { el.textContent = guest.name; });
    $$('[data-guest-role]').forEach(el => { el.textContent = guest.role; el.hidden = !guest.role; });
    $$('[data-event]').forEach(el => {
      const field = el.dataset.event;
      el.textContent = data.event[field];
      (el.closest('.event-detail') || el).hidden = !data.event[field];
    });
    document.title = '1st Alumni Meet — Your invitation';
    populateOpeningSelect();
  }

  // Account for wrapped guest titles and signed cards on smaller displays.
  const sheet = $('.folio');
  function fitInvitation() {
    if (invitation.hidden) return;
    const style = getComputedStyle(sheet);
    const available = sheet.clientHeight - parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom) - $('.card-title').offsetHeight;
    invitation.style.zoom = 1;
    if (invitation.getBoundingClientRect().height <= available) return;
    // Scaling can change line breaks. Find the largest size that still fits.
    let low = 0.1, high = 1;
    for (let i = 0; i < 7; i++) {
      const scale = (low + high) / 2;
      invitation.style.zoom = scale;
      if (invitation.getBoundingClientRect().height <= available - 2) low = scale;
      else high = scale;
    }
    invitation.style.zoom = low;
  }
  if ('ResizeObserver' in window) new ResizeObserver(() => { renderFrame(); fitInvitation(); }).observe(sheet);
  window.addEventListener('resize', fitInvitation);
  document.fonts.ready.then(fitInvitation);
  function setCardOpen(isOpen) {
    gate.hidden = false;
    gate.inert = false;
    renderFrame();
    gate.classList.remove('opening');
    gate.classList.toggle('unwrapped', isOpen);
    $('.wrapping').hidden = isOpen;
    $('.site-header').hidden = true;
    $('#skip-animation').hidden = isOpen;
    $('#replay').hidden = !isOpen;
    invitation.hidden = !isOpen;
    invitation.inert = !isOpen;
  }
  function finishOpening() {
    $('#guest-setup').hidden = true;
    timers.forEach(clearTimeout); timers.length = 0;
    setCardOpen(true);
    fitInvitation();
    opened = true; opening = false;
    $('#organizer-trigger').hidden = true;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (location.hash !== '#invitation') history.replaceState(null, '', '#invitation');
    $('.skip-link').href = '#signature';
    $('.skip-link').textContent = 'Skip to signature board';
    invitation.focus({ preventScroll: true });
    requestAnimationFrame(resizeCanvas);
  }
  function openInvitation(instant = false) {
    if (opened) return;
    if (instant || reduced.matches) { finishOpening(); return; }
    if (opening) return;
    opening = true;
    $('#open-invitation').disabled = true;
    gate.classList.add('opening');
    timers.push(setTimeout(finishOpening, 1050));
  }
  function replay() {
    timers.forEach(clearTimeout); timers.length = 0;
    opening = false; opened = false;
    $('#organizer-trigger').hidden = true;
    $('#guest-setup').hidden = true;
    setCardOpen(false);
    $('#open-invitation').disabled = false;
    $('.skip-link').href = '#open-invitation';
    $('.skip-link').textContent = 'Skip to invitation';
    $('.page-progress').style.transform = 'scaleX(0)';
    history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('#open-invitation').focus({ preventScroll: true });
  }
  $('#open-invitation').addEventListener('click', () => openInvitation());
  $('#skip-animation').addEventListener('click', () => openInvitation(true));
  $('#replay').addEventListener('click', replay);
  $('#prepare-invitation').addEventListener('click', () => {
    replay();
    if (!reduced.matches) gate.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.22,1,.36,1)' });
  });
  function showGuestSetup() {
    replay(); $('.site-header').hidden = false; gate.hidden = true; gate.inert = true;
    $('#guest-setup').hidden = false; $('#organizer-trigger').hidden = false;
    $('.skip-link').href = '#opening-guest-select'; $('.skip-link').textContent = 'Skip to guest selection';
    $('#opening-guest-select').focus({ preventScroll: true });
  }
  $('#change-guest').addEventListener('click', showGuestSetup);

  let scrollQueued = false;
  window.addEventListener('scroll', () => {
    if (!opened || scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      const total = document.documentElement.scrollHeight - innerHeight;
      $('.page-progress').style.transform = `scaleX(${total > 0 ? Math.min(1, scrollY / total) : 0})`;
      scrollQueued = false;
    });
  }, { passive: true });
  reduced.addEventListener('change', () => { if (opening) finishOpening(); });

  // Settings use stable guest IDs; editing a name does not detach a signature.
  function populateSelect() {
    const select = $('#guest-select'); select.replaceChildren();
    data.guests.forEach(guest => {
      const option = document.createElement('option');
      option.value = guest.id; option.textContent = `${guest.name}${guest.role ? ' · ' + guest.role : ''}`;
      select.append(option);
    });
    const add = document.createElement('option'); add.value = '__new__'; add.textContent = '+ Add another guest'; select.append(add);
    select.value = data.guestId;
  }
  function populateOpeningSelect() {
    const select = $('#opening-guest-select');
    select.replaceChildren();
    data.guests.forEach(guest => {
      const option = document.createElement('option');
      option.value = guest.id; option.textContent = `${guest.name}${guest.role ? ' · ' + guest.role : ''}`; select.append(option);
    });
    const add = document.createElement('option'); add.value = '__new__'; add.textContent = '+ Add a guest manually'; select.append(add);
    select.value = data.guestId;
    let description = $('#opening-guest-role');
    if (!description) {
      description = document.createElement('p'); description.id = 'opening-guest-role';
      description.className = 'selected-guest-role'; description.setAttribute('aria-live', 'polite');
      select.after(description); select.setAttribute('aria-describedby', description.id);
    }
    description.textContent = currentGuest().role;
    description.hidden = !currentGuest().role;
  }
  $('#opening-guest-select').addEventListener('change', event => {
    const id = event.target.value;
    if (id === '__new__') {
      showSettings(); $('#guest-select').value = '__new__'; fillGuestFields();
      event.target.value = data.guestId; $('#guest-name').focus(); return;
    }
    saveDraft(); data.guestId = id; personalize(); loadGuestSignature();
    if (!persist()) toast('Guest selected for this visit. Browser storage is unavailable.');
  });
  $('#opening-edit').addEventListener('click', showSettings);
  function fillGuestFields() {
    const guest = data.guests.find(g => g.id === $('#guest-select').value);
    $('#guest-name').value = guest?.name || '';
    $('#guest-role').value = guest?.role || '';
    $('#guest-photo').value = '';
    $('#remove-photo').checked = false;
    $('#remove-photo-label').hidden = !guest?.photo;
  }
  function showSettings() {
    populateSelect(); fillGuestFields();
    ['date', 'time', 'venue', 'message'].forEach(key => { $(`#event-${key}`).value = data.event[key]; });
    $('#settings-status').textContent = '';
    updateStorageSummary();
    dialog.showModal();
  }
  function cloneStrokes(items) { return items.map(stroke => stroke.map(p => ({ x: p.x, y: p.y }))); }
  function saveDraft() { drafts.set(data.guestId, { strokes: cloneStrokes(strokes), typed, saved, dirty }); }
  async function cropPortrait(file) {
    const image = await createImageBitmap(file);
    const size = Math.min(image.width, image.height);
    const out = document.createElement('canvas');
    out.width = out.height = 320;
    out.getContext('2d').drawImage(image, (image.width-size)/2, (image.height-size)/2, size, size, 0, 0, 320, 320);
    image.close();
    return out.toDataURL('image/jpeg', 0.87);
  }
  async function applySettings(present) {
    const form = $('#organizer-form');
    if (!form.reportValidity()) return;
    const name = $('#guest-name').value.trim();
    if (!name) { $('#settings-status').textContent = 'Please enter a guest name.'; $('#guest-name').focus(); return; }
    let id = $('#guest-select').value;
    const file = $('#guest-photo').files[0];
    let photo;
    if (file) {
      try { photo = await cropPortrait(file); }
      catch { $('#settings-status').textContent = 'Choose a readable JPG, PNG or WebP image.'; return; }
      if (!dialog.open || id !== $('#guest-select').value || file !== $('#guest-photo').files[0]) return;
    }
    saveDraft();
    const role = $('#guest-role').value.trim();
    if (id === '__new__') {
      id = globalThis.crypto?.randomUUID?.() || `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      data.guests.push({ id, name, role });
    } else {
      const guest = data.guests.find(g => g.id === id); guest.name = name; guest.role = role;
    }
    data.guestId = id;
    if (photo) currentGuest().photo = photo;
    else if ($('#remove-photo').checked) delete currentGuest().photo;
    ['date', 'time', 'venue', 'message'].forEach(key => { data.event[key] = $(`#event-${key}`).value.trim(); });
    const stored = persist();
    personalize(); loadGuestSignature(); dialog.close();
    if (present) replay();
    toast(stored ? (present ? 'Your guest’s invitation is ready.' : 'Invitation updated.') : 'Updated for this visit. Browser storage is unavailable.');
  }
  $('#organizer-trigger').addEventListener('click', showSettings);
  $('#close-organizer').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  $('#guest-select').addEventListener('change', () => { fillGuestFields(); if ($('#guest-select').value === '__new__') $('#guest-name').focus(); });
  $('#organizer-form').addEventListener('submit', event => { event.preventDefault(); applySettings(true); });
  $('#apply-settings').addEventListener('click', () => applySettings(false));
  $('#next-guest').addEventListener('click', () => { closeSignature(); showGuestSetup(); });

  // Normalized points survive resize/orientation changes without losing strokes.
  function hasSignature() { return strokes.length > 0 || typed.length > 0; }
  function updateSignatureControls() {
    $('#undo-signature').disabled = !hasSignature();
    $('#clear-signature').disabled = !hasSignature();
    $('#save-signature').disabled = !hasSignature() || (saved && !dirty);
    $('#saved-panel').hidden = !saved || dirty;
    $('#delete-signature').hidden = !data.signatures[data.guestId];
  }
  function markEdited() {
    dirty = true; saved = false;
    setSignatureStatus('Tap Done to keep your signature in this browser.');
    updateSignatureControls();
  }
  function paintSignature(ctx, width, height, points, text, background = true) {
    ctx.clearRect(0, 0, width, height);
    if (background) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, width, height); }
    ctx.strokeStyle = '#202734'; ctx.fillStyle = '#202734';
    ctx.lineWidth = Math.max(1.8, width / 240); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (text) {
      let fontSize = Math.min(width * .085, height / 4);
      ctx.font = `italic ${fontSize}px Georgia, serif`;
      const textWidth = ctx.measureText(text).width;
      if (textWidth > width - 50) { fontSize *= (width - 50) / textWidth; ctx.font = `italic ${fontSize}px Georgia, serif`; }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, width / 2, height / 2);
    }
    for (const stroke of points) {
      if (!stroke.length) continue;
      if (stroke.length === 1) {
        ctx.beginPath(); ctx.arc(stroke[0].x * width, stroke[0].y * height, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); continue;
      }
      ctx.beginPath(); ctx.moveTo(stroke[0].x * width, stroke[0].y * height);
      for (let i = 1; i < stroke.length - 1; i++) {
        const p = stroke[i], n = stroke[i + 1];
        ctx.quadraticCurveTo(p.x * width, p.y * height, (p.x + n.x) * width / 2, (p.y + n.y) * height / 2);
      }
      const last = stroke[stroke.length - 1]; ctx.lineTo(last.x * width, last.y * height); ctx.stroke();
    }
  }
  function renderSignature() { paintSignature(context, canvasWidth, canvasHeight, strokes, typed); }
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    canvasWidth = rect.width; canvasHeight = rect.height;
    const ratio = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(canvasWidth * ratio); canvas.height = Math.round(canvasHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0); renderSignature();
  }
  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) };
  }
  let drawQueued = false;
  function requestDraw() {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => { renderSignature(); drawQueued = false; });
  }
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0) || activePointer !== null) return;
    event.preventDefault();
    activePointer = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    activeStroke = [point(event)]; strokes.push(activeStroke);
    markEdited(); requestDraw();
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== activePointer || !activeStroke) return;
    event.preventDefault();
    const events = event.getCoalescedEvents?.() || [];
    (events.length ? events : [event]).forEach(e => activeStroke.push(point(e)));
    requestDraw();
  });
  function stopDrawing(event) {
    if (event.pointerId !== activePointer) return;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    activePointer = null; activeStroke = null; renderSignature();
  }
  canvas.addEventListener('pointerup', stopDrawing);
  canvas.addEventListener('pointercancel', stopDrawing);
  canvas.addEventListener('lostpointercapture', () => { activePointer = null; activeStroke = null; });
  $('#undo-signature').addEventListener('click', () => {
    if (strokes.length) strokes.pop(); else typed = '';
    markEdited(); renderSignature();
    if (!hasSignature()) setSignatureStatus('Signature board cleared.');
  });
  $('#clear-signature').addEventListener('click', () => {
    strokes = []; typed = ''; activeStroke = null; activePointer = null;
    markEdited(); renderSignature(); setSignatureStatus('Board cleared. A previously saved copy is kept until you save a replacement.');
  });
  $('#type-signature').addEventListener('click', () => {
    $('#typed-signature-form').hidden = !$('#typed-signature-form').hidden;
    if (!$('#typed-signature-form').hidden) { $('#typed-signature').value = typed; $('#typed-signature').focus(); }
  });
  $('#typed-signature-form').addEventListener('submit', event => {
    event.preventDefault(); const value = $('#typed-signature').value.trim();
    if (!value) { setSignatureStatus('Please type your name first.', true); return; }
    typed = value; markEdited(); renderSignature(); $('#typed-signature-form').hidden = true;
  });
  function validStrokes(value) {
    if (!Array.isArray(value)) return [];
    return value.filter(Array.isArray).map(stroke => stroke.filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y)).map(p => ({ x: Math.max(0, Math.min(1, p.x)), y: Math.max(0, Math.min(1, p.y)) }))).filter(stroke => stroke.length);
  }
  function loadGuestSignature() {
    const draft = drafts.get(data.guestId), record = data.signatures[data.guestId];
    activeStroke = null; activePointer = null;
    if (draft) {
      strokes = cloneStrokes(draft.strokes); typed = draft.typed; saved = draft.saved; dirty = draft.dirty;
    } else if (record) {
      strokes = validStrokes(record.strokes); typed = typeof record.typed === 'string' ? record.typed : ''; saved = hasSignature(); dirty = false;
    } else { strokes = []; typed = ''; saved = false; dirty = false; }
    $('#typed-signature-form').hidden = true;
    $('#typed-signature').value = '';
    restoreSavedMessage();
    setSignatureStatus(saved ? 'Your saved signature is ready.' : (hasSignature() ? 'Your unsaved draft is ready.' : ''));
    updateSignatureControls(); renderSignature(); updateSignaturePreview();
  }
  function restoreSavedMessage() {
    $('#saved-panel h3').textContent = 'A moment, remembered.';
    const name = document.createElement('span'); name.dataset.guestName = ''; name.textContent = currentGuest().name;
    $('#saved-panel p').replaceChildren(document.createTextNode('Thank you, '), name, document.createTextNode('. Your signature has been saved on this device.'));
  }
  $('#save-signature').addEventListener('click', () => {
    if (!hasSignature()) return;
    renderSignature();
    const exactSignature = document.createElement('canvas');
    exactSignature.width = canvas.width; exactSignature.height = canvas.height;
    exactSignature.getContext('2d').drawImage(canvas, 0, 0);
    const previous = data.signatures[data.guestId];
    data.signatures[data.guestId] = { strokes: cloneStrokes(strokes), typed, savedAt: new Date().toISOString(), image: exactSignature.toDataURL('image/png'), guest: { ...currentGuest() }, event: { ...data.event } };
    if (persist()) {
      saved = true; dirty = false; drafts.delete(data.guestId);
      restoreSavedMessage();
      setSignatureStatus('Signature saved in this browser.');
      captureSignature();
    } else {
      if (previous) data.signatures[data.guestId] = previous; else delete data.signatures[data.guestId];
      setSignatureStatus('Browser storage is unavailable or full. Your signature is still here; download a copy below.', true);
      $('#saved-panel').hidden = false;
      $('#saved-panel h3').textContent = 'Keep a copy of your signature.';
      $('#saved-panel p').textContent = 'The signature could not be saved in this browser. Download it before leaving.';
    }
  });

  const signatureDialog = $('#signature-dialog');
  let capturing = false;
  function signatureImage(record) {
    if (record.image) return record.image;
    const image = document.createElement('canvas'); image.width = 1200; image.height = 500;
    paintSignature(image.getContext('2d'), image.width, image.height, validStrokes(record.strokes), record.typed || '', false);
    return image.toDataURL('image/png');
  }
  function updateSignaturePreview() {
    const record = data.signatures[data.guestId];
    const present = record && (validStrokes(record.strokes).length || record.typed);
    $('#signature-preview').hidden = !present;
    $('#signature-prompt').hidden = !!present;
    if (present) $('#signature-preview').src = signatureImage(record);
    else $('#signature-preview').removeAttribute('src');
    $('#slot-caption').textContent = present ? 'Saved · Download or manage' : '';
    fitInvitation();
  }
  function updateStorageSummary() {
    const count = Object.keys(data.signatures).length;
    $('#signature-count').textContent = count + (count === 1 ? ' saved signature' : ' saved signatures');
    $('#reset-signatures').disabled = !count && !dirty && ![...drafts.values()].some(d => d.dirty);
  }
  function eraseSignatures(all) {
    const target = all ? 'all guest signatures and drafts' : 'the signature for ' + currentGuest().name;
    if (!confirm('Delete ' + target + ' from this browser? Downloaded files will remain. This cannot be undone.')) return;
    const previous = data.signatures;
    data.signatures = all ? {} : { ...previous };
    if (!all) delete data.signatures[data.guestId];
    if (!persist()) {
      data.signatures = previous;
      const error = 'Could not delete the saved data. Check browser storage and try again.';
      if (all) $('#settings-status').textContent = error;
      else setSignatureStatus(error, true);
      return;
    }
    if (all) drafts.clear();
    else drafts.delete(data.guestId);
    $('#typed-signature').value = '';
    loadGuestSignature();
    updateStorageSummary();
    if (all) $('#settings-status').textContent = 'All signatures and drafts deleted. Guest details are unchanged.';
    else setSignatureStatus('Saved signature deleted.');
  }
  $('#delete-signature').addEventListener('click', () => eraseSignatures(false));
  $('#reset-signatures').addEventListener('click', () => eraseSignatures(true));
  window.addEventListener('storage', event => {
    if (event.key !== STORE && event.key !== null) return;
    const fresh = readStore();
    const changed = JSON.stringify(data.signatures[data.guestId]) !== JSON.stringify(fresh.signatures[data.guestId]);
    data.signatures = fresh.signatures;
    for (const [id, draft] of drafts) if (!draft.dirty) drafts.delete(id);
    if (changed && !dirty) loadGuestSignature();
    updateStorageSummary();
  });
  function closeSignature() {
    if (capturing) return;
    signatureDialog.close();
  }
  $('#signature').addEventListener('click', () => {
    if (capturing) return;
    if (saved && !dirty) updateSignatureControls();
    signatureDialog.showModal(); signatureDialog.scrollTop = 0; document.body.classList.add('signing');
    resizeCanvas();
    if (!reduced.matches) signatureDialog.animate([{ opacity: 0, transform: 'translateY(28px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
  $('#close-signature').addEventListener('click', closeSignature);
  signatureDialog.addEventListener('cancel', event => { if (capturing) event.preventDefault(); });
  signatureDialog.addEventListener('close', () => { document.body.classList.remove('signing'); $('#signature').focus({ preventScroll: true }); });
  async function captureSignature() {
    if (capturing) return;
    capturing = true;
    const area = $('.signature-area'); area.inert = true;
    $('#close-signature').disabled = true;
    const rect = canvas.getBoundingClientRect();
    const snapshot = document.createElement('img');
    snapshot.src = canvas.toDataURL('image/png'); snapshot.alt = ''; snapshot.className = 'signature-snapshot';
    Object.assign(snapshot.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
    signatureDialog.append(snapshot);
    try {
      if (!reduced.matches) {
        await snapshot.animate([{ opacity: 0, filter: 'brightness(1.3)', transform: 'scale(1.02)' }, { opacity: 1, filter: 'brightness(1)', transform: 'scale(1)' }], { duration: 280, fill: 'forwards' }).finished;
      }
      signatureDialog.close(); document.body.append(snapshot);
      const target = $('.signature-preview').getBoundingClientRect();
      if (!reduced.matches) {
        await snapshot.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${target.left - rect.left}px,${target.top - rect.top}px) scale(${target.width / rect.width},${target.height / rect.height})`, opacity: 1 }], { duration: 780, easing: 'cubic-bezier(.22,.8,.22,1)', fill: 'forwards' }).finished;
      }
    } finally {
      snapshot.remove(); updateSignaturePreview(); capturing = false; area.inert = false;
      $('#close-signature').disabled = false;
      if (!reduced.matches) $('#signature').animate([{ boxShadow: '0 0 0 5px var(--line)' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 550 });
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  function downloadCanvas(imageCanvas, filename) {
    imageCanvas.toBlob(blob => { if (blob) downloadBlob(blob, filename); else setSignatureStatus('Download could not be prepared. Please try again.', true); }, 'image/png');
  }
  $('#download-signature').addEventListener('click', async () => {
    const record = data.signatures[data.guestId];
    const guestName = record?.guest?.name || currentGuest().name;
    if (record?.image && saved && !dirty) {
      const image = new Image(); image.src = record.image;
      try {
        await image.decode();
        const out = document.createElement('canvas'); out.width = image.naturalWidth; out.height = image.naturalHeight;
        out.getContext('2d').drawImage(image, 0, 0);
        downloadCanvas(out, `alumni-meet-${safeName(guestName)}-signature.png`);
      } catch { setSignatureStatus('Could not read the saved signature. Please try again.', true); }
    } else { renderSignature(); downloadCanvas(canvas, `alumni-meet-${safeName(currentGuest().name)}-signature.png`); }
  });
  function wrappedText(ctx, text, x, y, width, lineHeight) {
    let line = '';
    for (const word of text.split(/\s+/)) {
      const test = line ? line + ' ' + word : word;
      if (line && ctx.measureText(test).width > width) { ctx.fillText(line, x, y); y += lineHeight; line = word; }
      else line = test;
    }
    if (line) { ctx.fillText(line, x, y); y += lineHeight; }
    return y;
  }
  $('#download-invitation').addEventListener('click', async () => {
    const record = data.signatures[data.guestId];
    if (record?.image && saved && !dirty) {
      const image = new Image(); image.src = record.image;
      try { await image.decode(); downloadInvitation(image, record); }
      catch { setSignatureStatus('Could not read the saved signature. Please try again.', true); }
    } else {
      renderSignature(); downloadInvitation(canvas);
    }
  });
  function downloadInvitation(signatureSource, record = null) {
    const guest = record?.guest || { ...currentGuest() };
    const eventDetails = {...(record?.event || data.event)};
    if (eventDetails.time === '2:15 PM – 4:15 PM') eventDetails.time = defaults().event.time;
    // A self-contained keepsake export, without any server or image dependencies.
    const out = document.createElement('canvas'); out.width = 1200; out.height = 1900;
    const ctx = out.getContext('2d');
    const palette = getComputedStyle(document.body);
    const frame = document.body.dataset.paper;
    const decorated = frames[frame] && artwork.naturalWidth;
    const ink = palette.getPropertyValue('--print').trim();
    const bg = palette.getPropertyValue('--paper').trim();
    ctx.fillStyle = bg; ctx.fillRect(0, 0, out.width, out.height);
    ctx.strokeStyle = palette.getPropertyValue('--trim').trim();
    if (!decorated) {
      ctx.lineWidth = 3;
      ctx.strokeRect(42, 42, 1116, 1816);
      ctx.lineWidth = 1;
      ctx.strokeRect(52, 52, 1096, 1796);
    }
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = '18px Arial'; ctx.fillText('SPECIAL INVITATION', 600, decorated ? 198 : 125);
    ctx.font = '82px Georgia'; ctx.fillText('1st Alumni Meet', 600, decorated ? 285 : 235);
    ctx.font = 'italic 32px Georgia'; ctx.fillText('Department of Artificial Intelligence', 600, 330, 980);
    const portrait = $('.portrait img');
    const withPhoto = portrait.src === portraitFor(guest) && portrait.naturalWidth;
    if (withPhoto) {
      ctx.save();
      ctx.lineWidth = 2; ctx.strokeRect(105,380,140,140);
      ctx.drawImage(portrait, 110, 385, 130, 130);
      ctx.restore();
    }
    const nameX = withPhoto ? 695 : 600;
    const nameWidth = withPhoto ? 810 : 960;
    let nameSize = 46; ctx.font = `${nameSize}px Georgia`;
    while (ctx.measureText(guest.name).width > nameWidth && nameSize > 16) { nameSize--; ctx.font = `${nameSize}px Georgia`; }
    ctx.fillText(guest.name, nameX, 440, nameWidth);
    ctx.font = '22px Arial'; ctx.fillText(guest.role, nameX, 490, nameWidth);
    ctx.textAlign = 'left'; ctx.font = '26px Georgia';
    let y = wrappedText(ctx, 'The Department of Artificial Intelligence at St. Vincent Pallotti College of Engineering & Technology, Nagpur, warmly invites you to our 1st Alumni Meet.', 120, 600, 960, 43);
    if (eventDetails.message) y = wrappedText(ctx, eventDetails.message, 120, y + 30, 960, 43);
    // Event fields occupy fixed positions and long values wrap safely.
    y = Math.max(1000, y + 35);
    ['date','time','venue'].forEach(key => {
      if (!eventDetails[key]) return;
      ctx.font = '16px Arial'; ctx.fillText(key.toUpperCase(), 120, y);
      ctx.font = '26px Georgia'; y = wrappedText(ctx, eventDetails[key], 120, y + 38, 960, 34) + 25;
    });
    // Grow a long-content export rather than clipping its signature.
    if (y > 1330) {
      const resized = document.createElement('canvas'); resized.width = 1200; resized.height = y + 560;
      const large = resized.getContext('2d'); large.fillStyle = bg; large.fillRect(0,0,resized.width,resized.height);
      large.drawImage(out,0,0); large.fillStyle = bg; large.fillRect(0,1800,1200,resized.height-1800);
      large.strokeStyle = ctx.strokeStyle; if (!decorated) large.strokeRect(50,50,1100,resized.height-100);
      addExportSignature(large, y + 30, ink, signatureSource); downloadCanvas(resized, `alumni-meet-${safeName(guest.name)}-invitation.png`); return;
    }
    addExportSignature(ctx, 1390, ink, signatureSource); downloadCanvas(out, `alumni-meet-${safeName(guest.name)}-invitation.png`);
  }
  function addExportSignature(ctx, y, ink, sig) {
    const frame = document.body.dataset.paper;
    if (frames[frame] && artwork.naturalWidth) {
      drawFrame(ctx,ctx.canvas.width,ctx.canvas.height,frame,true);
      y = Math.min(y,ctx.canvas.height - 580);
    }
    // Uniform scaling preserves the actual signature, regardless of tablet orientation.
    const width = sig.naturalWidth || sig.width, height = sig.naturalHeight || sig.height;
    const scale = Math.min(960 / width, 280 / height);
    ctx.drawImage(sig, 120 + (960 - width * scale) / 2, y + (280 - height * scale) / 2, width * scale, height * scale);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = '14px Arial';
    ctx.font = 'italic 23px Georgia';
    ctx.fillText('With warm regards,', 600, y + 325);
    ctx.font = 'bold 28px Georgia';
    ctx.fillText('Department of Artificial Intelligence', 600, y + 365);
    ctx.font = '22px Georgia';
    ctx.fillText('St. Vincent Pallotti College of Engineering & Technology, Nagpur', 600, y + 403, 960);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe($('.canvas-wrap'));
  else window.addEventListener('resize', resizeCanvas);
  window.addEventListener('beforeunload', event => {
    const pendingDraft = [...drafts.values()].some(d => d.dirty && (d.strokes.length || d.typed));
    if ((dirty && hasSignature()) || pendingDraft) { event.preventDefault(); event.returnValue = ''; }
  });
  $$('.paper-choice').forEach(select => {
    for (const [id,label] of Object.entries(papers)) select.add(new Option(label,id));
    select.onchange = () => { data.paper = select.value; selectPaper(data.paper); persist(); };
  });
  selectPaper(data.paper);
  personalize(); loadGuestSignature();
  $('.skip-link').href = '#opening-guest-select'; $('.skip-link').textContent = 'Skip to guest selection';
  if (!storageAvailable) toast('Browser storage is unavailable. You can still download your signature.');
  if (location.hash === '#invitation' || location.hash === '#signature') {
    const goToSignature = location.hash === '#signature'; finishOpening();
    if (goToSignature) requestAnimationFrame(() => $('#signature').click());
  }
})();
