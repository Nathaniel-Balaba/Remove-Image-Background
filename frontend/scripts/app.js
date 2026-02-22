/* =====================================================
   app.js — Core Upload, Processing & Preview Logic
   ===================================================== */
(() => {
  'use strict';

  const API_BASE = '';  // Same origin (Flask serves frontend)

  /* ── DOM References ── */
  const dropZone         = document.getElementById('dropZone');
  const fileInput        = document.getElementById('fileInput');
  const dropZoneInner    = document.getElementById('dropZoneInner');
  const processingOverlay= document.getElementById('processingOverlay');
  const previewSection   = document.getElementById('previewSection');
  const originalImg      = document.getElementById('originalImg');
  const resultImg        = document.getElementById('resultImg');
  const resultCanvas     = document.getElementById('resultCanvas');
  const resultImgWrap    = document.getElementById('resultImgWrap');
  const downloadBtn      = document.getElementById('downloadBtn');
  const newImageBtn      = document.getElementById('newImageBtn');
  const resetBtn         = document.getElementById('resetBtn');
  const heroUploadBtn    = document.getElementById('heroUploadBtn');
  const learnMoreBtn     = document.getElementById('learnMoreBtn');
  const processingBarFill= document.getElementById('processingBarFill');
  const colorSwatches    = document.querySelectorAll('.color-swatch[data-color]');
  const customColorPicker= document.getElementById('customColorPicker');

  /* State */
  let originalDataUrl  = null;
  let resultDataUrl    = null;   // transparent PNG base64
  let currentBgColor   = 'transparent';
  let progressInterval = null;

  /* ── Navbar scroll effect ── */
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 10);
  });

  /* ── Hamburger Menu ── */
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');
  hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    if (!navbar.contains(e.target)) navLinks.classList.remove('open');
  });

  /* ── Dark Mode Toggle ── */
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon   = document.getElementById('themeIcon');
  const savedTheme  = localStorage.getItem('theme') || 'light';
  applyTheme(savedTheme);

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('theme', next);
  });

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeIcon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  }

  /* ── Hero CTA → scroll to upload ── */
  heroUploadBtn.addEventListener('click', () => {
    document.getElementById('uploadSection').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => fileInput.click(), 600);
  });
  learnMoreBtn.addEventListener('click', () => {
    document.getElementById('features').scrollIntoView({ behavior: 'smooth' });
  });

  /* ── Drag & Drop ── */
  ;['dragenter','dragover'].forEach(evt =>
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.add('drag-over');
    })
  );
  ;['dragleave','drop'].forEach(evt =>
    dropZone.addEventListener(evt, () => dropZone.classList.remove('drag-over'))
  );
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  });
  dropZone.addEventListener('click', (e) => {
    if (e.target.tagName !== 'LABEL' && e.target.tagName !== 'INPUT') {
      fileInput.click();
    }
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files[0]) processFile(fileInput.files[0]);
  });

  /* ── File Validation ── */
  function validateFile(file) {
    const allowed = ['image/jpeg', 'image/png'];
    if (!allowed.includes(file.type)) {
      return 'Invalid file type. Only JPG and PNG are accepted.';
    }
    if (file.size > 5 * 1024 * 1024) {
      return 'File size exceeds 5MB. Please choose a smaller image.';
    }
    return null;
  }

  /* ── Main Process Flow ── */
  async function processFile(file) {
    const error = validateFile(file);
    if (error) { showToast('error', 'Invalid File', error); return; }

    // Show original preview
    originalDataUrl = await readFileAsDataURL(file);
    originalImg.src = originalDataUrl;

    // Show loading
    showLoading(true);

    // Fake progress bar
    let progress = 0;
    processingBarFill.style.width = '0%';
    progressInterval = setInterval(() => {
      progress = Math.min(progress + Math.random() * 8, 90);
      processingBarFill.style.width = progress + '%';
    }, 150);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = localStorage.getItem('token');
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE}/api/remove-bg`, {
        method: 'POST',
        headers,
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403) {
          showToast('warning', 'Limit Reached', data.error || 'Upgrade to Pro for unlimited access.');
        } else {
          showToast('error', 'Processing Failed', data.error || 'Something went wrong.');
        }
        showLoading(false);
        return;
      }

      // Success
      resultDataUrl = data.image;
      clearInterval(progressInterval);
      processingBarFill.style.width = '100%';
      setTimeout(() => {
        showLoading(false);
        showPreview();
        showToast('success', 'Done!', 'Background removed successfully.');
        // Update usage if logged in
        window.dispatchEvent(new Event('usageUpdated'));
      }, 300);

    } catch (err) {
      clearInterval(progressInterval);
      showLoading(false);
      showToast('error', 'Network Error', 'Could not connect to the server. Make sure Flask is running.');
    }
  }

  function showLoading(show) {
    dropZoneInner.classList.toggle('hidden', show);
    processingOverlay.classList.toggle('hidden', !show);
    previewSection.classList.add('hidden');
  }

  function showPreview() {
    resultImg.src = resultDataUrl;
    currentBgColor = 'transparent';
    updateActiveSwatch('transparent');
    dropZoneInner.classList.add('hidden');
    processingOverlay.classList.add('hidden');
    previewSection.classList.remove('hidden');
    document.getElementById('uploadSection').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ── New Image / Reset ── */
  newImageBtn.addEventListener('click', resetToUpload);
  resetBtn.addEventListener('click', resetToUpload);
  function resetToUpload() {
    originalDataUrl = null;
    resultDataUrl = null;
    currentBgColor = 'transparent';
    fileInput.value = '';
    originalImg.src = '';
    resultImg.src = '';
    dropZoneInner.classList.remove('hidden');
    previewSection.classList.add('hidden');
    processingOverlay.classList.add('hidden');
  }

  /* ── Background Color Replacement ── */
  colorSwatches.forEach(swatch => {
    swatch.addEventListener('click', () => {
      const color = swatch.dataset.color;
      applyBgColor(color);
      updateActiveSwatch(color);
    });
  });

  customColorPicker.addEventListener('input', () => {
    const color = customColorPicker.value;
    applyBgColor(color);
    updateActiveSwatch('__custom__');
  });

  function updateActiveSwatch(color) {
    colorSwatches.forEach(s => s.classList.remove('active'));
    const target = document.querySelector(`.color-swatch[data-color="${color}"]`);
    if (target) target.classList.add('active');
  }

  function applyBgColor(color) {
    if (!resultDataUrl) return;
    currentBgColor = color;

    if (color === 'transparent') {
      resultImg.src = resultDataUrl;
      resultImg.classList.remove('hidden');
      resultCanvas.classList.add('hidden');
      return;
    }

    const img = new Image();
    img.onload = () => {
      resultCanvas.width  = img.naturalWidth;
      resultCanvas.height = img.naturalHeight;
      const ctx = resultCanvas.getContext('2d');
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, resultCanvas.width, resultCanvas.height);
      ctx.drawImage(img, 0, 0);
      resultImg.classList.add('hidden');
      resultCanvas.classList.remove('hidden');
      // show in wrap
      resultImgWrap.querySelector('img, canvas').style.maxHeight = '380px';
    };
    img.src = resultDataUrl;
  }

  /* ── Download ── */
  downloadBtn.addEventListener('click', () => {
    if (!resultDataUrl) return;

    if (currentBgColor === 'transparent') {
      triggerDownload(resultDataUrl, 'background-removed.png');
    } else {
      const dataUrl = resultCanvas.toDataURL('image/png');
      triggerDownload(dataUrl, 'background-removed.png');
    }
    showToast('success', 'Downloaded!', 'Your image has been saved.');
  });

  function triggerDownload(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  /* ── Helpers ── */
  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload  = e => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /* ── Toast System ── */
  const TOAST_ICONS = {
    success: 'fa-solid fa-circle-check',
    error:   'fa-solid fa-circle-xmark',
    warning: 'fa-solid fa-triangle-exclamation',
    info:    'fa-solid fa-circle-info',
  };

  window.showToast = function(type = 'info', title = '', message = '', duration = 4000) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i class="toast-icon ${TOAST_ICONS[type] || TOAST_ICONS.info}"></i>
      <div class="toast-body">
        ${title ? `<div class="toast-title">${title}</div>` : ''}
        ${message ? `<div class="toast-msg">${message}</div>` : ''}
      </div>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  };

  /* ── Scroll-reveal for sections ── */
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.feature-card, .step-card, .pricing-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    observer.observe(el);
  });

})();
