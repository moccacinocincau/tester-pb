/* ══════════════════════════════════
   FRAME CONFIG — edit here only
══════════════════════════════════ */
const FRAME_CONFIG = {
  url: 'https://cdn.corenexis.com/files/c/2376437720.png',
  frameW: 1600,
  frameH: 2560,
  slots: [
    { x: 509, y: 143,  w: 634, h: 444 },
    { x: 509, y: 684,  w: 634, h: 444 },
    { x: 509, y: 1222, w: 634, h: 443 },
    { x: 509, y: 1762, w: 634, h: 442 },
  ]
};

const TOTAL = 4;
let currentShot = 0;
let shots       = [null, null, null, null];
let frameImg    = null;
let counting    = false;

const CANVAS_W = FRAME_CONFIG.frameW;
const CANVAS_H = FRAME_CONFIG.frameH;

const video         = document.getElementById('video');
const retakeCanvas  = document.getElementById('retakeCanvas');
const captureCanvas = document.getElementById('capture-canvas');
const stripCanvas   = document.getElementById('strip-canvas');
const stripCtx      = stripCanvas.getContext('2d');

stripCanvas.width  = CANVAS_W;
stripCanvas.height = CANVAS_H;

/* ── CAMERA ── */
async function initCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false
    });
    video.srcObject = stream;
    video.style.display = 'block';
    retakeCanvas.style.display = 'none';
    document.getElementById('no-cam-msg').style.display = 'none';
  } catch (e) {
    video.style.display = 'none';
    document.getElementById('no-cam-msg').style.display = 'flex';
    setStatus('Camera not found — allow access and reload.');
  }
}

/* ── LOAD FRAME FROM CONFIG ── */
function loadFrameFromConfig() {
  frameImg = new Image();
  frameImg.crossOrigin = 'anonymous';
  frameImg.onload = () => {
    document.getElementById('frame-overlay').src = FRAME_CONFIG.url;
    document.getElementById('frame-overlay').style.display = 'block';
    drawStrip();
  };
  frameImg.onerror = () => {
    console.warn('Frame load failed.');
    frameImg = null;
    drawStrip();
  };
  frameImg.src = FRAME_CONFIG.url;
}

/* ── UI HELPERS ── */
function setStatus(msg) { document.getElementById('status-bar').textContent = msg; }

function updateLabel() {
  document.getElementById('shot-badge').textContent = `Shot ${currentShot + 1} / ${TOTAL}`;
}

function renderDots() {
  const wrap = document.getElementById('progress-dots');
  wrap.innerHTML = '';
  for (let i = 0; i < TOTAL; i++) {
    const d = document.createElement('div');
    d.className = 'prog-dot';
    if (shots[i])               d.classList.add('done');
    else if (i === currentShot) d.classList.add('active');
    wrap.appendChild(d);
  }
}

function updateThumbs() {
  for (let i = 0; i < TOTAL; i++)
    document.getElementById(`thumb-${i}`).classList.toggle('active-shot', i === currentShot);
}

function setBtn(name, disabled) {
  document.getElementById(`btn-${name}`).disabled = disabled;
}

/* ── DRAW STRIP ── */
function drawStrip() {
  stripCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  stripCtx.fillStyle = '#000';
  stripCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  let pendingImages = 0;

  FRAME_CONFIG.slots.forEach((slot, i) => {
    if (shots[i]) {
      pendingImages++;
      const img = new Image();
      img.onload = () => {
        stripCtx.save();
        stripCtx.beginPath();
        stripCtx.rect(slot.x, slot.y, slot.w, slot.h);
        stripCtx.clip();

        const imgAspect  = img.width / img.height;
        const slotAspect = slot.w / slot.h;
        let sx, sy, sw, sh;
        if (imgAspect > slotAspect) {
          sh = slot.h; sw = sh * imgAspect;
          sy = slot.y; sx = slot.x - (sw - slot.w) / 2;
        } else {
          sw = slot.w; sh = sw / imgAspect;
          sx = slot.x; sy = slot.y - (sh - slot.h) / 2;
        }
        stripCtx.drawImage(img, sx, sy, sw, sh);
        stripCtx.restore();

        pendingImages--;
        if (pendingImages === 0) drawFrameOverlay();
      };
      img.src = shots[i];
    } else {
      stripCtx.fillStyle = 'rgba(255,255,255,.04)';
      stripCtx.fillRect(slot.x, slot.y, slot.w, slot.h);
      stripCtx.fillStyle = 'rgba(255,255,255,.12)';
      stripCtx.font = `bold ${Math.floor(slot.h * 0.45)}px Caveat, cursive`;
      stripCtx.textAlign    = 'center';
      stripCtx.textBaseline = 'middle';
      stripCtx.fillText(`0${i + 1}`, slot.x + slot.w / 2, slot.y + slot.h / 2);
    }
  });

  if (pendingImages === 0) drawFrameOverlay();
}

function drawFrameOverlay() {
  if (frameImg && frameImg.complete && frameImg.naturalWidth > 0)
    stripCtx.drawImage(frameImg, 0, 0, CANVAS_W, CANVAS_H);
}

/* ── COUNTDOWN ── */
function startCountdown() {
  if (counting) return;
  counting = true;
  setBtn('shoot', true); setBtn('retake', true); setBtn('next', true);

  let n = 3;
  const display = document.getElementById('countdown-display');
  const numEl   = document.getElementById('countdown-num');
  display.classList.add('show');
  showNum(numEl, n);

  const tick = setInterval(() => {
    n--;
    if (n > 0) { showNum(numEl, n); }
    else {
      numEl.textContent = '📸';
      numEl.style.animation = 'none'; void numEl.offsetWidth;
      numEl.style.animation = 'pop .4s ease';
      clearInterval(tick);
      setTimeout(() => { display.classList.remove('show'); capturePhoto(); counting = false; }, 500);
    }
  }, 1000);
}

function showNum(el, n) {
  el.textContent = n;
  el.style.animation = 'none'; void el.offsetWidth;
  el.style.animation = 'pop .6s ease';
}

/* ── CAPTURE ── */
function capturePhoto() {
  const flash = document.getElementById('flash');
  flash.classList.add('go');
  setTimeout(() => flash.classList.remove('go'), 180);

  captureCanvas.width  = video.videoWidth  || 1280;
  captureCanvas.height = video.videoHeight || 960;
  const ctx2 = captureCanvas.getContext('2d');
  ctx2.save();
  ctx2.translate(captureCanvas.width, 0);
  ctx2.scale(-1, 1);
  ctx2.drawImage(video, 0, 0);
  ctx2.restore();

  shots[currentShot] = captureCanvas.toDataURL('image/jpeg', 0.92);

  const thumb = document.getElementById(`thumb-${currentShot}`);
  thumb.innerHTML = `<img src="${shots[currentShot]}" style="width:100%;height:100%;object-fit:cover;"><div class="thumb-num">#${currentShot + 1}</div>`;
  thumb.classList.add('captured');

  retakeCanvas.width  = captureCanvas.width;
  retakeCanvas.height = captureCanvas.height;
  retakeCanvas.getContext('2d').drawImage(captureCanvas, 0, 0);
  video.style.display = 'none';
  retakeCanvas.style.display = 'block';

  setBtn('retake', false); setBtn('shoot', true);
  const isLast = currentShot === TOTAL - 1;
  setBtn('next', false);
  document.getElementById('btn-next').textContent = isLast ? '✓ Finish' : 'Next →';
  setStatus(isLast ? 'All shots done! Retake or click Finish.' : `Shot ${currentShot + 1} saved. Retake or go Next.`);

  renderDots();
  drawStrip();
}

/* ── RETAKE ── */
function retake() {
  shots[currentShot] = null;
  const thumb = document.getElementById(`thumb-${currentShot}`);
  thumb.innerHTML = `<div class="thumb-empty">0${currentShot + 1}</div><div class="thumb-num">#${currentShot + 1}</div>`;
  thumb.classList.remove('captured');
  video.style.display = 'block'; retakeCanvas.style.display = 'none';
  setBtn('shoot', false); setBtn('retake', true); setBtn('next', true);
  document.getElementById('btn-next').textContent = 'Next →';
  setStatus(`Retaking shot ${currentShot + 1} — strike a pose!`);
  renderDots(); drawStrip();
}

/* ── NEXT ── */
function nextShot() {
  if (currentShot === TOTAL - 1) { showDone(); return; }
  currentShot++;
  video.style.display = 'block'; retakeCanvas.style.display = 'none';
  setBtn('shoot', false); setBtn('retake', true); setBtn('next', true);
  document.getElementById('btn-next').textContent = 'Next →';
  updateLabel(); updateThumbs(); renderDots();
  setStatus(`Shot ${currentShot + 1} — ready? Shoot!`);
}

/* ── DONE ── */
function showDone() {
  const fc   = document.getElementById('final-canvas');
  fc.width   = CANVAS_W; fc.height = CANVAS_H;
  const fctx = fc.getContext('2d');
  fctx.drawImage(stripCanvas, 0, 0);
  if (frameImg && frameImg.complete) fctx.drawImage(frameImg, 0, 0, CANVAS_W, CANVAS_H);
  document.getElementById('done-screen').classList.add('show');
}

function downloadStrip() {
  const a    = document.createElement('a');
  a.download = `photobooth_${Date.now()}.jpg`;
  a.href     = document.getElementById('final-canvas').toDataURL('image/jpeg', 0.92);
  a.click();
}

function resetSession() {
  shots = [null, null, null, null]; currentShot = 0;
  document.getElementById('done-screen').classList.remove('show');
  for (let i = 0; i < TOTAL; i++) {
    const t = document.getElementById(`thumb-${i}`);
    t.innerHTML = `<div class="thumb-empty">0${i + 1}</div><div class="thumb-num">#${i + 1}</div>`;
    t.classList.remove('captured', 'active-shot');
    if (i === 0) t.classList.add('active-shot');
  }
  video.style.display = 'block'; retakeCanvas.style.display = 'none';
  setBtn('shoot', false); setBtn('retake', true); setBtn('next', true);
  document.getElementById('btn-next').textContent = 'Next →';
  updateLabel(); renderDots(); setStatus('Ready — strike a pose!'); drawStrip();
}

/* ── BOOT ── */
window.addEventListener('DOMContentLoaded', () => {
  initCamera();
  loadFrameFromConfig();
  renderDots();
  updateLabel();
  drawStrip();
  setInterval(drawStrip, 800);
});
