/* ==========================================================================
   EduVision AI – Classroom Companion Application Logic
   ========================================================================== */

// --------------------------------------------------------------------------
// API Client Configuration & Authentication
// --------------------------------------------------------------------------
const API_BASE = 'http://localhost:5000/api';
let AUTH_TOKEN = localStorage.getItem('eduvision_jwt') || null;
let IS_OFFLINE = false;

async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  if (AUTH_TOKEN) {
    headers['Authorization'] = `Bearer ${AUTH_TOKEN}`;
  }
  
  try {
    const res = await fetch(url, { ...options, headers });
    const data = await res.json();
    
    if (res.status === 401) {
      logoutUser();
      throw new Error(data.message || 'Session expired. Please sign in again.');
    }
    
    if (!res.ok) {
      throw new Error(data.message || 'API request failed.');
    }
    
    setOfflineStatus(false);
    return data;
  } catch (err) {
    console.warn(`API Connection error on ${endpoint}:`, err.message);
    if (err.message.includes('Failed to fetch') || err.message.includes('fetch') || err.message.includes('NetworkError')) {
      setOfflineStatus(true);
    }
    throw err;
  }
}

function setOfflineStatus(offline) {
  IS_OFFLINE = offline;
  const banner = document.getElementById('api-offline-indicator');
  if (banner) {
    banner.style.display = offline ? 'flex' : 'none';
  }
}

// --------------------------------------------------------------------------
// 1. Data Store / State Management
// --------------------------------------------------------------------------
const APP_STATE = {
  // Navigation
  currentView: 'view-home',
  
  // Accessibility Toggles
  accessibility: {
    voiceMode: false,
    largeText: false,
    highContrast: false,
    ttsSpeed: 1.0,
    voiceShutter: true
  },
  
  // Theme Settings
  theme: 'glass',

  // Current Active Study Note inside Reader
  activeNote: null,
  isReading: false,
  readingUtterance: null,
  currentWordIndex: 0,
  
  // Mock Database of Scanned Notes
  notes: [
    {
      id: 'phys-c3',
      subject: 'Physics',
      title: 'Chapter 3 – Electromagnetism',
      date: 'Uploaded Today',
      status: 'Completed',
      category: 'physics',
      content: 'Electromagnetism is a branch of physics involving the study of the electromagnetic force, a type of physical interaction that occurs between electrically charged particles. The electromagnetic force is carried by electromagnetic fields composed of electric fields and magnetic fields, and it is responsible for electromagnetic radiation such as light. It is one of the four fundamental interactions (commonly called forces) in nature, alongside the strong interaction, the weak interaction, and gravitation. The Lorentz Force Law describes the force F on a particle of charge q moving with velocity v in an electric field E and magnetic field B: F equals q times (E + v x B). This fundamental law explains how motors, generators, and transformers function.'
    },
    {
      id: 'bio-cell',
      subject: 'Biology',
      title: 'Cell Structure & Functions',
      date: 'Uploaded Yesterday',
      status: 'Completed',
      category: 'biology',
      content: 'The cell is the basic structural, functional, and biological unit of all known organisms. Cells are the smallest units of life, and hence are often referred to as the "building blocks of life". The study of cells is called cell biology, cellular biology, or cytology. Cytoplasm is a thick solution that fills each cell and is enclosed by the cell membrane. It is mainly composed of water, salts, and proteins. The Nucleus is a membrane-bound organelle found in eukaryotic cells. Eukaryotic cells usually have a single nucleus, which contains the cell\'s genetic material (DNA). Mitochondria are double-membrane-bound organelles found in most eukaryotic organisms. They generate most of the cell\'s supply of adenosine triphosphate (ATP), used as a source of chemical energy, and are thus referred to as the "powerhouse of the cell". Ribosomes are macromolecular machines, found within all living cells, that perform biological protein synthesis.'
    },
    {
      id: 'elec-gates',
      subject: 'Digital Electronics',
      title: 'Logic Gates & Boolean Algebra',
      date: 'Uploaded 2 days ago',
      status: 'Completed',
      category: 'electronics',
      content: 'A logic gate is an idealized or physical device implementing a Boolean function; that is, it performs a logical operation on one or more binary inputs and produces a single binary output. In digital electronics, there are several primary gates: AND, OR, NOT, NAND, NOR, XOR, and XNOR. The AND gate is a basic digital logic gate that implements logical conjunction. A high output (1) results only if all the inputs to the AND gate are high (1). If one or both inputs are low (0), a low output results. The truth table for a two-input AND gate with inputs A and B and output Y is: A=0, B=0 gives Y=0; A=0, B=1 gives Y=0; A=1, B=0 gives Y=0; A=1, B=1 gives Y=1. This logic is fundamental to computing processors.'
    }
  ],

  // Interactive Diagram Database
  diagrams: {
    biology: {
      nucleus: {
        indicator: '1',
        title: 'Cell Nucleus',
        description: 'The nucleus is the control center of the eukaryotic cell. It houses the cell\'s DNA (genetic material) and coordinates cell activities such as growth, metabolism, protein synthesis, and reproduction. Inside is the nucleolus, which produces ribosomes.'
      },
      mitochondria: {
        indicator: '2',
        title: 'Mitochondria',
        description: 'Mitochondria are the powerhouses of the cell. They perform cellular respiration, converting glucose and oxygen into chemical energy (ATP molecules) that the cell uses to fuel its metabolic activities.'
      },
      ribosomes: {
        indicator: '3',
        title: 'Ribosomes',
        description: 'Ribosomes are tiny, macromolecular structures. They act as protein factories, reading genetic blueprints (mRNA) and assembling amino acids into functional proteins required for cellular tasks.'
      },
      membrane: {
        indicator: '4',
        title: 'Cell Membrane',
        description: 'The cell membrane is a semi-permeable double layer of lipids and proteins. It defines cell boundaries and controls the entry and exit of molecules, protecting cell internal equilibrium.'
      }
    },
    electronics: {
      'input-a': {
        indicator: 'A',
        title: 'Gate Input A',
        description: 'First binary input channel. Can carry a low voltage representing logic state 0, or high voltage representing logic state 1.'
      },
      'input-b': {
        indicator: 'B',
        title: 'Gate Input B',
        description: 'Second binary input channel. Can carry a low voltage representing logic state 0, or high voltage representing logic state 1.'
      },
      'gate-body': {
        indicator: 'G',
        title: 'AND Gate Body',
        description: 'The logical processing region. It takes binary signals A and B, performing logical conjunction (A AND B). The output is high (1) only if inputs A AND B are simultaneously high.'
      },
      'output': {
        indicator: 'Y',
        title: 'Gate Output Y',
        description: 'The single output channel representing the result of the boolean AND logic. Formulated mathematically as: Y = A • B.'
      }
    },
    custom: {}
  },
  
  // Current active diagram details
  activeDiagramType: 'biology',
  activeDiagramSpot: null,

  // Chat message logs
  chatHistory: [
    { sender: 'tutor', text: 'Hello Alex! I am your AI Companion. 📚' },
    { sender: 'tutor', text: 'I can explain difficult concepts, summarize scanned notes, or answer homework questions. What topic should we study?' }
  ]
};

// --------------------------------------------------------------------------
// 2. Initial Setup & Event Listeners
// --------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', async () => {
  initClock();
  initNavigation();
  initAccessibilityPanel();
  initNoteReader();
  initLibrarySearch();
  initCameraScanner();
  initDiagramExplainer();
  initAITutorChat();
  initLoginForm();
  
  // Verify token session on startup
  if (AUTH_TOKEN) {
    try {
      switchView('view-home');
      await loadUserProfile();
      await loadNotesFromDB();
    } catch (e) {
      console.warn("Could not connect to API server on start. Session bypassed to local database.");
      renderNotesList();
    }
  } else {
    switchView('view-login');
  }
  
  // Announcement check
  announceToSR("EduVision AI loaded. Please sign in to access your study companion.");
});

// Real-time Status Clock
function initClock() {
  const clockEl = document.getElementById('status-clock');
  const updateTime = () => {
    const now = new Date();
    let hours = now.getHours();
    let minutes = now.getMinutes();
    minutes = minutes < 10 ? '0' + minutes : minutes;
    hours = hours < 10 ? '0' + hours : hours;
    clockEl.textContent = `${hours}:${minutes}`;
  };
  updateTime();
  setInterval(updateTime, 60000);
}

// --------------------------------------------------------------------------
// 3. Screen View Router
// --------------------------------------------------------------------------
function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      if (!AUTH_TOKEN) return; // Prevent navigation if logged out
      const targetViewId = item.getAttribute('data-target');
      switchView(targetViewId);
    });
  });

  // Short-circuits from Home view buttons
  document.getElementById('hero-cta').addEventListener('click', () => { if (AUTH_TOKEN) switchView('view-scan'); });
  document.getElementById('action-scan').addEventListener('click', () => { if (AUTH_TOKEN) switchView('view-scan'); });
  document.getElementById('action-read').addEventListener('click', () => {
    if (AUTH_TOKEN && APP_STATE.notes.length > 0) {
      openNoteReader(APP_STATE.notes[0].id);
    }
  });
  document.getElementById('action-diagram').addEventListener('click', () => {
    if (AUTH_TOKEN) openDiagramModal();
  });
  document.getElementById('action-tutor').addEventListener('click', () => { if (AUTH_TOKEN) switchView('view-tutor'); });
  document.getElementById('btn-see-all-library').addEventListener('click', () => { if (AUTH_TOKEN) switchView('view-library'); });
  document.getElementById('btn-profile-avatar').addEventListener('click', () => { if (AUTH_TOKEN) switchView('view-profile'); });
  
  // Minimal headers back navigation buttons
  document.getElementById('btn-scan-back').addEventListener('click', () => { if (AUTH_TOKEN) switchView('view-home'); });
}

function switchView(viewId) {
  if (APP_STATE.currentView === viewId) return;
  
  // Halt reading if active
  if (APP_STATE.isReading) {
    stopReading();
  }

  // Stop webcam if leaving scan screen
  if (APP_STATE.currentView === 'view-scan' && viewId !== 'view-scan') {
    stopWebcam();
  }

  // Start webcam if opening scan screen
  if (viewId === 'view-scan') {
    startWebcam();
  }

  // Display bottom nav bar based on login view status
  const bottomNav = document.querySelector('.bottom-nav');
  if (bottomNav) {
    const isLoginView = (viewId === 'view-login' || viewId === 'view-register' || viewId === 'view-forgot-password');
    bottomNav.style.display = isLoginView ? 'none' : 'flex';
  }

  // Update tabs active state
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    const isTarget = item.getAttribute('data-target') === viewId;
    item.classList.toggle('active', isTarget);
    if (isTarget) {
      item.setAttribute('aria-current', 'page');
    } else {
      item.removeAttribute('aria-current');
    }
  });

  // Update view visibility
  const views = document.querySelectorAll('.app-view');
  views.forEach(view => {
    if (view.id === viewId) {
      view.classList.add('active');
    } else {
      view.classList.remove('active');
    }
  });

  APP_STATE.currentView = viewId;
  
  if (viewId === 'view-tutor') {
    loadChatHistory();
  }
  
  // Voice notification of screen routing
  const screenNames = {
    'view-login': 'Sign In Screen',
    'view-forgot-password': 'Reset Password Keys Screen',
    'view-register': 'Student Registration Screen',
    'view-home': 'Home screen',
    'view-scan': 'AI Camera Scanner',
    'view-library': 'Study Library',
    'view-tutor': 'AI Tutor Chat',
    'view-profile': 'Student Profile Settings'
  };
  
  const announcementText = `Opened ${screenNames[viewId] || 'screen'}`;
  announceToSR(announcementText);
  speakFeedback(announcementText);
}

// --------------------------------------------------------------------------
// 4. Accessibility Mode Controls
// --------------------------------------------------------------------------
function initAccessibilityPanel() {
  const btnVoice = document.getElementById('toggle-voice');
  const btnText = document.getElementById('toggle-text');
  const btnContrast = document.getElementById('toggle-contrast');
  
  // Load initial settings
  updateAccessButtonState(btnVoice, APP_STATE.accessibility.voiceMode);
  updateAccessButtonState(btnText, APP_STATE.accessibility.largeText);
  updateAccessButtonState(btnContrast, APP_STATE.accessibility.highContrast);

  // Toggle Voice mode
  btnVoice.addEventListener('click', () => {
    APP_STATE.accessibility.voiceMode = !APP_STATE.accessibility.voiceMode;
    updateAccessButtonState(btnVoice, APP_STATE.accessibility.voiceMode);
    
    if (APP_STATE.accessibility.voiceMode) {
      announceToSR("Voice Feedback Mode activated. Elements will now read titles out loud when selected.");
      speakFeedback("Voice mode enabled.");
    } else {
      window.speechSynthesis.cancel();
      announceToSR("Voice Mode deactivated.");
    }
    syncPreferencesToBackend();
  });

  // Toggle Large Text
  btnText.addEventListener('click', () => {
    APP_STATE.accessibility.largeText = !APP_STATE.accessibility.largeText;
    updateAccessButtonState(btnText, APP_STATE.accessibility.largeText);
    document.body.classList.toggle('accessibility-large-text', APP_STATE.accessibility.largeText);
    
    const announcement = APP_STATE.accessibility.largeText ? "Large text enabled" : "Large text disabled";
    announceToSR(announcement);
    speakFeedback(announcement);
    syncPreferencesToBackend();
  });

  // Toggle High Contrast
  btnContrast.addEventListener('click', () => {
    APP_STATE.accessibility.highContrast = !APP_STATE.accessibility.highContrast;
    updateAccessButtonState(btnContrast, APP_STATE.accessibility.highContrast);
    document.body.classList.toggle('accessibility-high-contrast', APP_STATE.accessibility.highContrast);
    
    const announcement = APP_STATE.accessibility.highContrast ? "High contrast enabled" : "High contrast disabled";
    announceToSR(announcement);
    speakFeedback(announcement);
    syncPreferencesToBackend();
  });

  // Voice narration triggers on elements hovered or clicked
  setupVoiceNarrationHoverTriggers();
  
  // Select Settings handlers in Profile
  const ttsSpeedSelect = document.getElementById('tts-speed-select');
  ttsSpeedSelect.addEventListener('change', (e) => {
    APP_STATE.accessibility.ttsSpeed = parseFloat(e.target.value);
    speakFeedback(`Reading speed adjusted to ${e.target.options[e.target.selectedIndex].text}`);
    syncPreferencesToBackend();
  });

  const voiceShutterToggle = document.getElementById('voice-shutter-toggle');
  voiceShutterToggle.addEventListener('change', (e) => {
    APP_STATE.accessibility.voiceShutter = e.target.checked;
    speakFeedback(APP_STATE.accessibility.voiceShutter ? "Voice command scan enabled." : "Voice command scan disabled.");
  });

  const themeSelect = document.getElementById('theme-select');
  themeSelect.addEventListener('change', (e) => {
    APP_STATE.theme = e.target.value;
    updateAppTheme(APP_STATE.theme);
  });
}

function updateAccessButtonState(element, active) {
  element.setAttribute('aria-pressed', active ? "true" : "false");
}

function updateAppTheme(theme) {
  // Reset themes
  document.body.classList.remove('theme-dark', 'theme-light', 'theme-glass');
  
  if (theme === 'dark') {
    document.documentElement.style.setProperty('--color-bg-app', '#0F172A');
    document.documentElement.style.setProperty('--color-card', '#1E293B');
    document.documentElement.style.setProperty('--color-text-main', '#F8FAFC');
    document.documentElement.style.setProperty('--color-text-sub', '#94A3B8');
    document.documentElement.style.setProperty('--color-border', '#334155');
    document.documentElement.style.setProperty('--glass-bg', 'rgba(15, 23, 42, 0.85)');
    document.documentElement.style.setProperty('--glass-border', 'rgba(15, 23, 42, 0.7)');
  } else if (theme === 'light') {
    document.documentElement.style.setProperty('--color-bg-app', '#F1F5F9');
    document.documentElement.style.setProperty('--color-card', '#FFFFFF');
    document.documentElement.style.setProperty('--color-text-main', '#0F172A');
    document.documentElement.style.setProperty('--color-text-sub', '#475569');
    document.documentElement.style.setProperty('--color-border', '#CBD5E1');
    document.documentElement.style.setProperty('--glass-bg', 'rgba(255, 255, 255, 0.9)');
    document.documentElement.style.setProperty('--glass-border', 'rgba(241, 245, 249, 0.9)');
  } else {
    // Glassmorphism default
    document.documentElement.style.setProperty('--color-bg-app', '#F8FAFC');
    document.documentElement.style.setProperty('--color-card', '#FFFFFF');
    document.documentElement.style.setProperty('--color-text-main', '#0F172A');
    document.documentElement.style.setProperty('--color-text-sub', '#475569');
    document.documentElement.style.setProperty('--color-border', '#E2E8F0');
    document.documentElement.style.setProperty('--glass-bg', 'rgba(255, 255, 255, 0.75)');
    document.documentElement.style.setProperty('--glass-border', 'rgba(255, 255, 255, 0.6)');
  }
  
  speakFeedback(`Theme changed to ${theme}`);
}

// --------------------------------------------------------------------------
// 5. Accessible Screen-reader Simulation (Web Speech API)
// --------------------------------------------------------------------------
function speakFeedback(text) {
  if (!APP_STATE.accessibility.voiceMode) return;
  
  // Cancel current speech
  window.speechSynthesis.cancel();
  
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = APP_STATE.accessibility.ttsSpeed;
  window.speechSynthesis.speak(utterance);
}

function announceToSR(text) {
  const srEl = document.getElementById('sr-announcement');
  srEl.textContent = '';
  // Let browser digest DOM change to announce properly
  setTimeout(() => {
    srEl.textContent = text;
  }, 50);
}

function speakAloud(text) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = APP_STATE.accessibility.ttsSpeed || 1.0;
  window.speechSynthesis.speak(utterance);
  announceToSR(text);
}

function showToast(text, duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.style.position = 'absolute';
    container.style.bottom = '80px';
    container.style.left = '50%';
    container.style.transform = 'translateX(-50%)';
    container.style.zIndex = '9999';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '8px';
    container.style.pointerEvents = 'none';
    const parentEl = document.querySelector('.phone-screen') || document.body;
    parentEl.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'app-toast';
  toast.textContent = text;
  toast.style.background = 'rgba(15, 23, 42, 0.95)';
  toast.style.color = '#FFFFFF';
  toast.style.padding = '12px 20px';
  toast.style.borderRadius = '30px';
  toast.style.fontSize = '12px';
  toast.style.fontWeight = '600';
  toast.style.boxShadow = '0 8px 30px rgba(0, 0, 0, 0.3)';
  toast.style.border = '1px solid rgba(255, 255, 255, 0.08)';
  toast.style.backdropFilter = 'blur(10px)';
  toast.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
  toast.style.opacity = '0';
  toast.style.transform = 'translateY(10px)';
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
  }, 10);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, duration);
}

function showWelcomeModal(title, message, callback) {
  // Create overlay container
  const overlay = document.createElement('div');
  overlay.id = 'welcome-modal-overlay';
  overlay.style.position = 'absolute';
  overlay.style.top = '0';
  overlay.style.left = '0';
  overlay.style.width = '100%';
  overlay.style.height = '100%';
  overlay.style.background = 'rgba(15, 23, 42, 0.85)';
  overlay.style.backdropFilter = 'blur(12px)';
  overlay.style.webkitBackdropFilter = 'blur(12px)';
  overlay.style.zIndex = '10000';
  overlay.style.display = 'flex';
  overlay.style.alignItems = 'center';
  overlay.style.justifyContent = 'center';
  overlay.style.padding = '24px';
  overlay.style.transition = 'all 0.3s ease';
  overlay.style.opacity = '0';

  const modal = document.createElement('div');
  modal.style.background = 'rgba(30, 41, 59, 0.9)';
  modal.style.border = '1px solid rgba(255, 255, 255, 0.1)';
  modal.style.borderRadius = '24px';
  modal.style.padding = '28px';
  modal.style.width = '100%';
  modal.style.maxWidth = '300px';
  modal.style.boxShadow = '0 20px 50px rgba(0, 0, 0, 0.4)';
  modal.style.textAlign = 'center';
  modal.style.transform = 'scale(0.85)';
  modal.style.transition = 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
  modal.style.color = '#F8FAFC';

  modal.innerHTML = `
    <div style="font-size: 48px; margin-bottom: 12px; animation: bounce 1s infinite alternate;">👋</div>
    <h3 style="font-family: 'Outfit', sans-serif; font-size: 20px; font-weight: 800; margin-bottom: 8px; background: linear-gradient(135deg, var(--color-primary) 0%, #EC4899 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">${title}</h3>
    <p style="font-size: 13px; color: #94A3B8; line-height: 1.5; margin-bottom: 22px;">${message}</p>
    <button id="btn-welcome-modal-ok" class="btn btn-primary" style="width: 100%; border-radius: 12px; height: 46px; font-weight: 700; background: linear-gradient(135deg, var(--color-primary) 0%, #EC4899 100%); border: none; color: #FFFFFF; box-shadow: 0 4px 12px rgba(99, 102, 241, 0.25); cursor: pointer;">
      Get Started
    </button>
  `;

  overlay.appendChild(modal);
  const parent = document.querySelector('.phone-screen') || document.body;
  parent.appendChild(overlay);

  setTimeout(() => {
    overlay.style.opacity = '1';
    modal.style.transform = 'scale(1)';
  }, 50);

  const btn = modal.querySelector('#btn-welcome-modal-ok');
  btn.addEventListener('click', () => {
    overlay.style.opacity = '0';
    modal.style.transform = 'scale(0.85)';
    setTimeout(() => {
      overlay.remove();
      if (callback) callback();
    }, 300);
  });
}

function setupVoiceNarrationHoverTriggers() {
  // Elements that speak descriptions
  const clickableSelector = 'button, .action-card, .note-card, .nav-item, input, select';
  
  document.body.addEventListener('focusin', (e) => {
    if (!APP_STATE.accessibility.voiceMode) return;
    const target = e.target.closest(clickableSelector);
    if (target) {
      const description = target.getAttribute('aria-label') || target.innerText || target.placeholder;
      if (description) {
        speakFeedback(description);
      }
    }
  });

  document.body.addEventListener('mouseenter', (e) => {
    if (!APP_STATE.accessibility.voiceMode) return;
    const target = e.target.closest(clickableSelector);
    if (target) {
      const description = target.getAttribute('aria-label') || target.innerText || target.placeholder;
      if (description) {
        speakFeedback(description);
      }
    }
  }, true);
}

// --------------------------------------------------------------------------
// 6. Notes Reader & TTS Engine (Word Highlighting)
// --------------------------------------------------------------------------
function initNoteReader() {
  const modal = document.getElementById('note-reader-modal');
  const btnClose = document.getElementById('btn-close-reader');
  const btnPlay = document.getElementById('btn-audio-play');
  const btnBack = document.getElementById('btn-audio-back');
  const btnForward = document.getElementById('btn-audio-forward');
  const btnSummarize = document.getElementById('btn-summarize-note');
  const btnAskAI = document.getElementById('btn-explain-concept');
  
  btnClose.addEventListener('click', closeNoteReader);
  
  btnPlay.addEventListener('click', () => {
    if (APP_STATE.isReading) {
      pauseReading();
    } else {
      startReading();
    }
  });
  
  btnBack.addEventListener('click', () => {
    skipReadingTime(-15);
  });
  
  btnForward.addEventListener('click', () => {
    skipReadingTime(15);
  });
  
  btnSummarize.addEventListener('click', () => {
    if (APP_STATE.activeNote) {
      closeNoteReader();
      switchView('view-tutor');
      sendTutorPrompt(`Summarize note: ${APP_STATE.activeNote.title}`);
    }
  });

  btnAskAI.addEventListener('click', () => {
    if (APP_STATE.activeNote) {
      closeNoteReader();
      switchView('view-tutor');
      sendTutorPrompt(`Explain the main formula or core concepts inside the note "${APP_STATE.activeNote.title}"`);
    }
  });
}

function renderNotesList() {
  const containers = [
    document.getElementById('recent-notes-container'),
    document.getElementById('library-notes-container')
  ];

  containers.forEach(container => {
    if (!container) return;
    container.innerHTML = '';
    
    // Recent lists top 3, library lists all
    const notesToRender = container.id === 'recent-notes-container' 
      ? APP_STATE.notes.slice(0, 3) 
      : APP_STATE.notes;
      
    notesToRender.forEach(note => {
      const card = document.createElement('div');
      card.className = 'note-card';
      card.setAttribute('data-note-id', note.id);
      
      card.innerHTML = `
        <div class="note-info">
          <span class="note-subject">${note.subject}</span>
          <h4 class="note-title">${note.title}</h4>
          <div class="note-meta">
            <span class="note-date">${note.date}</span>
            <span class="badge badge-success">${note.status}</span>
          </div>
        </div>
        <button class="btn btn-secondary btn-sm" aria-label="Open ${note.subject} ${note.title} notes">Open</button>
      `;
      
      // Register click to open
      card.querySelector('button').addEventListener('click', () => openNoteReader(note.id));
      container.appendChild(card);
    });
  });



  // Library count label
  const libCount = document.getElementById('lib-count');
  if (libCount) {
    libCount.textContent = `${APP_STATE.notes.length} scanned documents digitized`;
  }
}

async function openNoteReader(noteId) {
  const note = APP_STATE.notes.find(n => n.id === noteId);
  if (!note) return;
  
  APP_STATE.activeNote = note;
  
  const modal = document.getElementById('note-reader-modal');
  document.getElementById('reader-note-subject').textContent = note.subject;
  document.getElementById('reader-note-title').textContent = note.title;
  
  // Format the text into words wrapped in spans for highlighting
  const textContainer = document.getElementById('reader-text-container');
  const words = note.content.split(' ');
  textContainer.innerHTML = words.map((word, idx) => `<span id="word-${idx}">${word}</span>`).join(' ');
  
  // Reset audio controls visual
  resetAudioPlayerUI();
  
  // Load reading progress from database if authenticated
  let startingWordIdx = 0;
  if (AUTH_TOKEN && AUTH_TOKEN !== 'mock_jwt_token') {
    try {
      const progressData = await apiRequest(`/notes/${note.id}/progress`);
      if (progressData && progressData.data) {
        startingWordIdx = progressData.data.currentWordIndex || 0;
      }
    } catch (err) {
      console.warn("Could not retrieve note progress from database:", err.message);
    }
  }
  APP_STATE.currentWordIndex = startingWordIdx;
  
  modal.classList.add('active');
  modal.setAttribute('aria-hidden', 'false');
  
  // Auto-focus scroll to saved word index
  if (startingWordIdx > 0) {
    setTimeout(() => {
      const startWordEl = document.getElementById(`word-${startingWordIdx}`);
      if (startWordEl) {
        startWordEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        startWordEl.classList.add('word-highlight');
      }
    }, 400);
  }
  
  // Narrate loading if Voice Mode active
  announceToSR(`Opened note reader for ${note.title}. Reading panel is ready.`);
  if (startingWordIdx > 0) {
    speakFeedback(`Resuming ${note.title} from word index ${startingWordIdx}. Double tap play to listen.`);
  } else {
    speakFeedback(`Opened ${note.title}. Double tap play icon to listen.`);
  }
}

function closeNoteReader() {
  const modal = document.getElementById('note-reader-modal');
  modal.classList.remove('active');
  modal.setAttribute('aria-hidden', 'true');
  
  stopReading();
  APP_STATE.activeNote = null;
  announceToSR("Closed note reader.");
}

function resetAudioPlayerUI() {
  const playBtn = document.getElementById('btn-audio-play');
  const icon = document.getElementById('play-pause-icon');
  
  // Play symbol
  icon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
  playBtn.setAttribute('aria-label', 'Play Note Audio Text to Speech');
  
  const progressFill = document.getElementById('reader-audio-progress-fill');
  progressFill.style.width = '0%';
  
  // Clear highlighted words
  const textContainer = document.getElementById('reader-text-container');
  const highlighted = textContainer.querySelectorAll('.speaking-word');
  highlighted.forEach(span => span.className = '');
}

function startReading() {
  if (!APP_STATE.activeNote) return;
  
  window.speechSynthesis.cancel();
  
  const textContainer = document.getElementById('reader-text-container');
  const text = APP_STATE.activeNote.content;
  const words = text.split(' ');
  
  // Slice the text to start from the current progress word index
  const startWordIdx = APP_STATE.currentWordIndex || 0;
  const remainingText = words.slice(startWordIdx).join(' ');
  
  const utterance = new SpeechSynthesisUtterance(remainingText);
  utterance.rate = APP_STATE.accessibility.ttsSpeed;
  
  APP_STATE.readingUtterance = utterance;
  APP_STATE.isReading = true;
  
  // Toggle Play Button visual to Pause
  const playBtn = document.getElementById('btn-audio-play');
  const icon = document.getElementById('play-pause-icon');
  icon.innerHTML = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
  playBtn.setAttribute('aria-label', 'Pause audio reading');
  
  // Real-time word highlighting on boundary events
  utterance.onboundary = (event) => {
    if (event.name !== 'word') return;
    
    const charIndex = event.charIndex;
    const textUpToChar = remainingText.substring(0, charIndex);
    const wordIndexOffset = Math.max(0, textUpToChar.split(' ').length - 1);
    const wordIndex = startWordIdx + wordIndexOffset;
    
    // Save active position to local state
    APP_STATE.currentWordIndex = wordIndex;
    
    // Apply visual styling focus to the active word
    const span = document.getElementById(`word-${wordIndex}`);
    if (span) {
      const highlighted = textContainer.querySelectorAll('.speaking-word');
      highlighted.forEach(el => el.classList.remove('speaking-word'));
      
      span.classList.add('speaking-word');
      span.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      
      // Update progress bar
      const progressPercent = (wordIndex / words.length) * 100;
      document.getElementById('reader-audio-progress-fill').style.width = `${progressPercent}%`;
    }
  };
  
  utterance.onend = () => {
    resetAudioPlayerUI();
    APP_STATE.isReading = false;
    APP_STATE.currentWordIndex = 0; // Reset index upon completing note reading
    syncReadingProgressToDB();
    announceToSR("Finished reading document.");
  };

  utterance.onerror = (e) => {
    console.error("Speech Synthesis error", e);
    resetAudioPlayerUI();
    APP_STATE.isReading = false;
  };
  
  window.speechSynthesis.speak(utterance);
  announceToSR("Starting text to speech playback.");
}

function pauseReading() {
  window.speechSynthesis.pause();
  APP_STATE.isReading = false;
  
  // Toggle Play Button visual
  const playBtn = document.getElementById('btn-audio-play');
  const icon = document.getElementById('play-pause-icon');
  icon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
  playBtn.setAttribute('aria-label', 'Resume note audio reading');
  
  announceToSR("Speech playback paused.");
  syncReadingProgressToDB();
}

function stopReading() {
  window.speechSynthesis.cancel();
  APP_STATE.isReading = false;
  resetAudioPlayerUI();
  syncReadingProgressToDB();
}

function skipReadingTime(seconds) {
  if (!APP_STATE.activeNote) return;
  
  // Skip 15 words ahead or behind
  const skipWordsCount = seconds > 0 ? 15 : -15;
  const words = APP_STATE.activeNote.content.split(' ');
  
  let newIndex = APP_STATE.currentWordIndex + skipWordsCount;
  newIndex = Math.max(0, Math.min(words.length - 1, newIndex));
  
  APP_STATE.currentWordIndex = newIndex;
  
  speakFeedback(seconds > 0 ? "Skipping forward." : "Skipping backward.");
  
  // Highlight new position
  const span = document.getElementById(`word-${newIndex}`);
  if (span) {
    const textContainer = document.getElementById('reader-text-container');
    const highlighted = textContainer.querySelectorAll('.speaking-word');
    highlighted.forEach(el => el.classList.remove('speaking-word'));
    span.classList.add('speaking-word');
    span.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  if (APP_STATE.isReading) {
    startReading(); // restart stream from new index
  } else {
    syncReadingProgressToDB(); // save index
  }
}

async function syncReadingProgressToDB() {
  if (!APP_STATE.activeNote || !AUTH_TOKEN || AUTH_TOKEN === 'mock_jwt_token') return;
  try {
    await apiRequest(`/notes/${APP_STATE.activeNote.id}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({
        currentWordIndex: APP_STATE.currentWordIndex
      })
    });
    console.log(`TTS Progress saved at index ${APP_STATE.currentWordIndex}`);
  } catch (err) {
    console.warn("Failed to sync reading progress to database:", err.message);
  }
}

// --------------------------------------------------------------------------
// 7. Library Search & Filters
// --------------------------------------------------------------------------
function initLibrarySearch() {
  const searchInput = document.getElementById('library-search');
  const tabButtons = document.querySelectorAll('.cat-tab');
  
  if (!searchInput) return;

  const performFilter = () => {
    const query = searchInput.value.toLowerCase();
    const activeTab = document.querySelector('.cat-tab.active');
    const category = activeTab ? activeTab.getAttribute('data-cat') : 'all';
    
    const noteCards = document.getElementById('library-notes-container').querySelectorAll('.note-card');
    
    noteCards.forEach(card => {
      const noteId = card.getAttribute('data-note-id');
      const note = APP_STATE.notes.find(n => n.id === noteId);
      
      const matchesSearch = note.title.toLowerCase().includes(query) || note.subject.toLowerCase().includes(query);
      const matchesCategory = category === 'all' || note.category === category;
      
      if (matchesSearch && matchesCategory) {
        card.style.display = 'flex';
      } else {
        card.style.display = 'none';
      }
    });
  };

  searchInput.addEventListener('input', performFilter);

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      performFilter();
      speakFeedback(`Viewing ${btn.textContent} notes category.`);
    });
  });
}

// --------------------------------------------------------------------------
// 8. Camera Scan Simulator
// --------------------------------------------------------------------------
function initCameraScanner() {
  const shutter = document.getElementById('btn-shutter');
  const btnGallery = document.getElementById('btn-gallery');
  const fileInput = document.getElementById('scanner-file-input');
  const cameraInput = document.getElementById('camera-file-input');
  
  // Shutter button captures photo from live webcam
  shutter.addEventListener('click', () => {
    capturePhotoFromWebcam();
  });
  
  // Shutter button long-press forces mock simulation
  let shutterTimer;
  shutter.addEventListener('mousedown', () => {
    shutterTimer = setTimeout(() => {
      triggerCameraCapture(); // Run mock simulation directly
    }, 800);
  });
  shutter.addEventListener('mouseup', () => {
    clearTimeout(shutterTimer);
  });
  shutter.addEventListener('touchstart', () => {
    shutterTimer = setTimeout(() => {
      triggerCameraCapture(); // Run mock simulation directly
    }, 800);
  });
  shutter.addEventListener('touchend', () => {
    clearTimeout(shutterTimer);
  });
  
  // Gallery button opens file explorer
  if (btnGallery) {
    btnGallery.addEventListener('click', () => {
      fileInput.click();
    });
  }
  
  // Handlers for selected files
  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handleScannedFile(e.target.files[0]);
      }
    });
  }
  
  if (cameraInput) {
    cameraInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handleScannedFile(e.target.files[0]);
      }
    });
  }
  
  // Simple Voice Command simulation (Web Speech Recognition fallback)
  if (APP_STATE.accessibility.voiceShutter) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      
      recognition.onresult = (event) => {
        const lastResult = event.results[event.results.length - 1][0].transcript.toLowerCase();
        if (lastResult.includes('scan') || lastResult.includes('capture') || lastResult.includes('take picture')) {
          if (APP_STATE.currentView === 'view-scan') {
            cameraInput.click();
          }
        }
      };
      
      // Auto-start voice triggers in background
      recognition.start();
    }
  }
}

function triggerCameraCapture() {
  const successOverlay = document.getElementById('scan-success-msg');
  const bg = document.getElementById('scanner-bg');
  
  // 1. Play synthesis shutter feedback/click sound (using HTML5 synthesised beep if no audio asset)
  playShutterSound();
  
  // 2. Play white flash animation
  bg.style.filter = 'brightness(3) contrast(0.5)';
  setTimeout(() => {
    bg.style.filter = 'none';
  }, 150);
  
  // 3. Display Scanning Progress bar
  announceToSR("Analyzing note contents with computer vision. Please hold steady.");
  
  setTimeout(async () => {
    // 4. Trigger OCR complete and show overlay message
    successOverlay.classList.add('active');
    announceToSR("Scan completed successfully! Chapter text digitized and added to study library.");
    speakFeedback("Scan completed successfully! Note added to library.");
    
    // 5. Injects new note to APP state database list
    addNewNoteToState();
    
    // Sync note scanning to backend if authenticated
    if (AUTH_TOKEN && AUTH_TOKEN !== 'mock_jwt_token') {
      const chemNote = APP_STATE.notes[0];
      await saveNoteToDB(chemNote.title, chemNote.subject, chemNote.content, chemNote.category);
      await loadNotesFromDB(); // Reload list to fetch real objectId
    }
    
    // 6. Return back to Home view after success display
    setTimeout(() => {
      successOverlay.classList.remove('active');
      switchView('view-home');
      renderNotesList();
    }, 3000);
    
  }, 1200);
}

async function handleScannedFile(file) {
  if (!file) return;
  
  const successOverlay = document.getElementById('scan-success-msg');
  const bg = document.getElementById('scanner-bg');
  
  // 1. Play synthesis shutter feedback/click sound
  playShutterSound();
  
  // 2. Play white flash animation
  bg.style.filter = 'brightness(3) contrast(0.5)';
  setTimeout(() => {
    bg.style.filter = 'none';
  }, 150);
  
  // 3. Display Scanning Progress bar
  announceToSR("Analyzing note file with computer vision OCR. Please hold steady.");
  speakFeedback("Uploading file for text recognition...");
  
  // Create Form Data to send to the backend OCR multipart endpoint
  const formData = new FormData();
  const ext = file.name.split('.').pop().toLowerCase();
  const subjectName = ext === 'pdf' ? 'Syllabus PDF' : 'Gallery Scan';
  const categoryName = ext === 'pdf' ? 'physics' : 'chemistry'; // defaults
  
  formData.append('title', `Scan - ${file.name}`);
  formData.append('subject', subjectName);
  formData.append('category', categoryName);
  formData.append('file', file);
  
  try {
    let response;
    // Check if authenticated
    if (AUTH_TOKEN && AUTH_TOKEN !== 'mock_jwt_token') {
      const res = await fetch(`${API_BASE}/notes`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${AUTH_TOKEN}`
        },
        body: formData
      });
      
      if (!res.ok) {
        throw new Error('OCR API failed');
      }
      response = await res.json();
      
      // Reload notes list from database
      await loadNotesFromDB();
    } else {
      // Mock local fallback scanning if offline/no token
      const newNote = {
        id: `local-scan-${Date.now()}`,
        subject: subjectName,
        title: `Scan - ${file.name}`,
        date: 'Uploaded Just Now',
        status: 'Completed',
        category: categoryName,
        content: `[Local Simulation OCR] Extracted contents from ${file.name}. Electromagnetism principles discuss forces F = q(E + v x B) and logical AND gate truth tables.`
      };
      APP_STATE.notes.unshift(newNote);
    }
    
    // 4. Trigger OCR complete and show overlay message
    successOverlay.classList.add('active');
    announceToSR("Scan completed successfully! Chapter text digitized and added to study library.");
    speakFeedback("Scan completed successfully! Note added to library.");
    
    // 5. Return back to Home view after success display
    setTimeout(() => {
      successOverlay.classList.remove('active');
      switchView('view-home');
      renderNotesList();
      
      // Clear inputs
      document.getElementById('scanner-file-input').value = '';
      document.getElementById('camera-file-input').value = '';
    }, 3000);
    
  } catch (err) {
    console.error("OCR Upload failed:", err.message);
    alert(`OCR Upload failed: ${err.message}`);
    speakFeedback("Failed to extract text from the file.");
  }
}

function playShutterSound() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.15);
    
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.15);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.15);
  } catch (e) {
    console.log("AudioContext blocked or not supported.");
  }
}

function addNewNoteToState() {
  // Generate random chemistry note
  const isDuplicate = APP_STATE.notes.some(n => n.id === 'chem-acid');
  if (isDuplicate) return; // Only scan once in preview
  
  const newNote = {
    id: 'chem-acid',
    subject: 'Chemistry',
    title: 'Acids, Bases & pH Calculations',
    date: 'Uploaded Just Now',
    status: 'Completed',
    category: 'chemistry',
    content: 'Acids and bases are chemical species that donate and accept protons respectively. The pH of a solution is a logarithmic measure of its hydrogen ion concentration, defined mathematically as pH equals minus log base 10 of H plus concentration. Water at room temperature has a pH of 7, indicating neutrality. Acids have a pH lower than 7, while bases have a pH greater than 7. Calculations of pH are critical in understanding enzyme kinetics and industrial manufacturing.'
  };
  
  // Add to front of notes list
  APP_STATE.notes.unshift(newNote);
}

// --------------------------------------------------------------------------
// 9. Interactive Diagram Explainer
// --------------------------------------------------------------------------
function initDiagramExplainer() {
  const dropdown = document.getElementById('diagram-sample-select');
  const closeBtn = document.getElementById('btn-close-diagram');
  const ttsBtn = document.getElementById('btn-read-diagram-explanation');
  const uploadBtn = document.getElementById('btn-upload-custom-diagram');
  const fileInput = document.getElementById('diagram-file-input');
  
  // Dropdown switcher
  dropdown.addEventListener('change', (e) => {
    const type = e.target.value;
    switchActiveDiagram(type);
  });
  
  closeBtn.addEventListener('click', closeDiagramModal);
  
  // Hotspot selection clicks
  const hotspots = document.querySelectorAll('.hotspot');
  hotspots.forEach(spot => {
    spot.addEventListener('click', (e) => {
      const spotKey = spot.getAttribute('data-spot');
      selectDiagramHotspot(spotKey, spot);
    });
  });

  // Upload custom diagram click
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => {
      fileInput.click();
    });
    
    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handleDiagramUpload(e.target.files[0]);
      }
    });
  }

  ttsBtn.addEventListener('click', () => {
    if (APP_STATE.activeDiagramSpot) {
      const data = APP_STATE.diagrams[APP_STATE.activeDiagramType][APP_STATE.activeDiagramSpot];
      if (data) {
        speakFeedback(`${data.title}. ${data.description}`);
      }
    } else {
      const activeType = APP_STATE.activeDiagramType;
      const DIAGRAM_OVERVIEWS = {
        biology: "This biology diagram represents a eukaryotic cell structure. It maps the spatial distribution of membrane-bound organelles suspended in cytogel, illustrating how metabolic transcription and ATP energy production are organized within cellular compartments.",
        electronics: "This digital schematic represents a logic gate circuit mapping binary input flows. It demonstrates boolean conjunction processing where terminal inputs are combined mathematically to evaluate a single output status equation.",
        custom: APP_STATE.activeDiagramCustomDescription || ""
      };
      const overviewText = DIAGRAM_OVERVIEWS[activeType];
      if (overviewText) {
        speakFeedback(`Overall Diagram Description: ${overviewText}`);
      } else {
        speakFeedback("Please select a hotspot target point to explain first.");
      }
    }
  });
}

function openDiagramModal() {
  const modal = document.getElementById('diagram-modal');
  modal.classList.add('active');
  modal.setAttribute('aria-hidden', 'false');
  
  // Reset selected hotspots
  document.querySelectorAll('.hotspot').forEach(s => s.classList.remove('active'));
  APP_STATE.activeDiagramSpot = null;
  APP_STATE.activeDiagramCustomDescription = "";
  document.getElementById('diag-spot-title').textContent = "Select a hotspot to analyze";
  document.getElementById('diag-spot-description').textContent = "Click any of the highlighted numbered target points on the diagram above. The AI will explain the component functions, structural relations, or mathematical formulations.";
  document.getElementById('diag-spot-indicator').textContent = "?";
  
  announceToSR("Opened interactive diagram explainer. Select a diagram structure to study.");
}

function closeDiagramModal() {
  const modal = document.getElementById('diagram-modal');
  modal.classList.remove('active');
  modal.setAttribute('aria-hidden', 'true');
  
  window.speechSynthesis.cancel();
  announceToSR("Closed diagram explainer.");
}

function switchActiveDiagram(type) {
  APP_STATE.activeDiagramType = type;
  APP_STATE.activeDiagramSpot = null;
  
  const bioRender = document.getElementById('diag-render-biology');
  const elecRender = document.getElementById('diag-render-electronics');
  const customRender = document.getElementById('diag-render-custom');
  
  bioRender.style.display = 'none';
  elecRender.style.display = 'none';
  if (customRender) customRender.style.display = 'none';
  
  if (type === 'biology') {
    bioRender.style.display = 'block';
  } else if (type === 'electronics') {
    elecRender.style.display = 'block';
  } else if (type === 'custom' && customRender) {
    customRender.style.display = 'block';
  }
  
  // Reset explanations
  document.querySelectorAll('.hotspot').forEach(s => s.classList.remove('active'));
  document.getElementById('diag-spot-title').textContent = "Select a hotspot to analyze";
  document.getElementById('diag-spot-description').textContent = "Click any of the highlighted numbered target points on the diagram above.";
  document.getElementById('diag-spot-indicator').textContent = "?";
  
  announceToSR(`Switched to ${type === 'biology' ? 'Cell Structure biology' : type === 'electronics' ? 'AND Gate logic electronics' : 'custom scanned'} diagram.`);
}

function selectDiagramHotspot(spotKey, element) {
  const type = APP_STATE.activeDiagramType;
  const data = APP_STATE.diagrams[type][spotKey];
  
  if (!data) return;
  
  APP_STATE.activeDiagramSpot = spotKey;
  
  // Toggle active hotspots
  document.querySelectorAll('.hotspot').forEach(s => s.classList.remove('active'));
  element.classList.add('active');
  
  // Update explanations
  document.getElementById('diag-spot-indicator').textContent = data.indicator;
  document.getElementById('diag-spot-title').textContent = data.title;
  document.getElementById('diag-spot-description').textContent = data.description;
  
  announceToSR(`Selected hotspot ${data.title}. ${data.description}`);
  speakFeedback(`${data.title}. ${data.description}`);
}

async function handleDiagramUpload(file) {
  if (!file) return;
  
  speakFeedback("Uploading diagram image for AI structure analysis...");
  announceToSR("Uploading diagram image. Analyzing hotspots.");
  
  // Read category directly from the dropdown selection, defaulting to biology
  const selectedDropdown = document.getElementById('diagram-sample-select');
  let category = selectedDropdown ? selectedDropdown.value : 'biology';
  if (category === 'custom' || category === 'all') {
    category = 'biology';
  }
  
  const formData = new FormData();
  formData.append('title', file.name.replace(/\.[^/.]+$/, ""));
  formData.append('category', category);
  formData.append('file', file);
  
  try {
    let diagramData;
    if (AUTH_TOKEN && AUTH_TOKEN !== 'mock_jwt_token') {
      // Live backend request
      const res = await fetch(`${API_BASE}/diagrams`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${AUTH_TOKEN}`
        },
        body: formData
      });
      
      if (!res.ok) {
        throw new Error('Diagram analysis failed on server');
      }
      const response = await res.json();
      diagramData = response.data;
    } else {
      // Mock local fallback scanning if offline
      const mockHotspots = [
        { spotId: 'custom-spot-1', indicator: 'A', title: 'Component A', description: 'Extracted custom structure target element A.', coords: { top: '30%', left: '40%' } },
        { spotId: 'custom-spot-2', indicator: 'B', title: 'Component B', description: 'Extracted custom structure target element B.', coords: { top: '60%', left: '70%' } }
      ];
      diagramData = {
        title: file.name,
        category,
        imageUrl: URL.createObjectURL(file),
        hotspots: mockHotspots
      };
    }
    
    // Cache hotspots into local state diagrams dictionary
    APP_STATE.diagrams.custom = {};
    diagramData.hotspots.forEach(spot => {
      APP_STATE.diagrams.custom[spot.spotId] = {
        indicator: spot.indicator,
        title: spot.title,
        description: spot.description
      };
    });
    
    // Set image source and reveal custom view
    const customImg = document.getElementById('custom-diagram-image');
    if (customImg) {
      customImg.src = diagramData.imageUrl.startsWith('blob:') ? diagramData.imageUrl : `http://localhost:5000${diagramData.imageUrl}`;
    }
    
    // Render Hotspots Buttons inside the container
    const hotspotsContainer = document.getElementById('custom-hotspots-container');
    if (hotspotsContainer) {
      hotspotsContainer.innerHTML = diagramData.hotspots.map(spot => `
        <button class="hotspot" style="top: ${spot.coords.top}; left: ${spot.coords.left};" data-spot="${spot.spotId}" aria-label="${spot.title} Hotspot. Click for information.">
          <span class="pulse-ring"></span>${spot.indicator}
        </button>
      `).join('');
      
      // Bind click events on new hotspots
      hotspotsContainer.querySelectorAll('.hotspot').forEach(spotBtn => {
        spotBtn.addEventListener('click', () => {
          const spotKey = spotBtn.getAttribute('data-spot');
          selectDiagramHotspot(spotKey, spotBtn);
        });
      });
    }
    
    // Update select options dropdown and switch active diagram view
    const optCustom = document.getElementById('opt-custom-diagram');
    if (optCustom) {
      optCustom.style.display = 'block';
      document.getElementById('diagram-sample-select').value = 'custom';
    }
    
    // Cache custom overview description in app state
    APP_STATE.activeDiagramCustomDescription = diagramData.description || "";

    // Display the list of identified components in the explanation card immediately
    const listHTML = diagramData.hotspots.map(spot => `
      <div style="margin-top: 10px; padding: 10px; border-radius: 8px; background: rgba(255,255,255,0.04); border-left: 4px solid var(--accent-color); text-align: left;">
        <strong style="color: var(--accent-color);">[${spot.indicator}] ${spot.title}</strong>
        <p style="margin: 4px 0 0 0; font-size: 0.9em; line-height: 1.4; color: var(--text-secondary);">${spot.description}</p>
      </div>
    `).join('');
    
    document.getElementById('diag-spot-indicator').textContent = "✓";
    document.getElementById('diag-spot-title').textContent = "Analysis Output Results";
    document.getElementById('diag-spot-description').innerHTML = `
      <div style="margin-bottom: 14px; padding: 12px; border-radius: 8px; background: rgba(99, 102, 241, 0.08); border-left: 4px solid var(--primary-color); text-align: left;">
        <strong style="color: var(--primary-color); display: block; margin-bottom: 4px;">🔬 Diagram Overview Explanation</strong>
        <p style="margin: 0; font-size: 0.95em; line-height: 1.5; color: var(--text-primary); font-style: italic;">${diagramData.description}</p>
      </div>
      <p style="margin: 0 0 8px 0; font-weight: bold;">Identified Component Hotspots:</p>
      <div style="max-height: 200px; overflow-y: auto; padding-right: 4px;">
        ${listHTML}
      </div>
    `;
    
    switchActiveDiagram('custom');
    speakFeedback("Diagram uploaded and analyzed successfully! Structured hotspots and output descriptions loaded.");
    
  } catch (err) {
    console.error("Diagram upload failed:", err.message);
    alert(`Failed to analyze diagram: ${err.message}`);
    speakFeedback("Failed to analyze diagram structure.");
  }
}

// --------------------------------------------------------------------------
// 10. AI Tutor Chat & Interactive Simulator
// --------------------------------------------------------------------------
function initAITutorChat() {
  const input = document.getElementById('chat-input');
  const btnSend = document.getElementById('chat-btn-send');
  const btnClear = document.getElementById('btn-clear-chat');
  const btnVoice = document.getElementById('chat-btn-voice-input');
  const btnAttachment = document.getElementById('chat-btn-attachment');
  const fileInputAttachment = document.getElementById('chat-file-input');
  const suggestions = document.querySelectorAll('.suggestion-chip');
  
  btnSend.addEventListener('click', handleUserMessageSend);

  if (btnAttachment && fileInputAttachment) {
    btnAttachment.addEventListener('click', () => {
      fileInputAttachment.click();
    });
    
    fileInputAttachment.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handleChatAttachmentUpload(e.target.files[0]);
      }
    });
  }
  
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      handleUserMessageSend();
    }
  });
  
  btnClear.addEventListener('click', async () => {
    const messagesArea = document.getElementById('chat-messages');
    messagesArea.innerHTML = `
      <div class="message tutor-msg">
        <div class="msg-avatar">🤖</div>
        <div class="msg-bubble">
          <p>Hello Alex! I am your AI Companion. What topic should we study?</p>
        </div>
      </div>
    `;
    
    if (AUTH_TOKEN) {
      try {
        await apiRequest('/chat', { method: 'DELETE' });
      } catch (err) {
        console.warn("Failed to clear chat on server:", err.message);
      }
    }
    
    APP_STATE.chatHistory = [{ sender: 'tutor', text: 'Hello Alex! I am your AI Companion. What topic should we study?' }];
    announceToSR("Chat history cleared.");
  });

  btnVoice.addEventListener('click', () => {
    // Simulate Microphone Speech to Text
    speakFeedback("Listening. Speak your question now.");
    announceToSR("Speech input listening simulation active...");
    
    // Visual indicator on microphone button
    btnVoice.style.backgroundColor = '#EF4444';
    btnVoice.style.color = '#FFFFFF';
    
    setTimeout(() => {
      btnVoice.style.backgroundColor = '';
      btnVoice.style.color = '';
      
      // Auto write random question
      const sampleQuestions = [
        "Explain the formula for Lorentz Force",
        "How does a mitochondria make energy?",
        "What is the truth table of an AND gate?",
        "Can you summarize Chapter 3 electromagnetism?"
      ];
      const selected = sampleQuestions[Math.floor(Math.random() * sampleQuestions.length)];
      input.value = selected;
      
      announceToSR(`Voice typing recognized: ${selected}`);
      speakFeedback(`Recognized question: ${selected}`);
    }, 2500);
  });

  suggestions.forEach(chip => {
    chip.addEventListener('click', () => {
      const text = chip.textContent;
      sendTutorPrompt(text);
    });
  });
}

function sendTutorPrompt(promptText) {
  const input = document.getElementById('chat-input');
  input.value = promptText;
  handleUserMessageSend();
}

async function handleUserMessageSend() {
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;
  
  // 1. Render User Message
  renderChatMessage('user', text);
  input.value = '';
  
  announceToSR("AI Tutor is formulating a response.");
  
  if (AUTH_TOKEN) {
    try {
      const response = await apiRequest('/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: text
        })
      });
      
      const reply = response.data.aiResponse;
      renderChatMessage('tutor', reply);
      announceToSR(`AI Tutor replied: ${reply}`);
      speakFeedback(reply);
    } catch (err) {
      console.error("Chat message send failed:", err.message);
      const fallback = "Sorry, I had trouble reaching the study server. Please check your connection.";
      renderChatMessage('tutor', fallback);
      speakFeedback(fallback);
    }
  } else {
    // Fallback mock responses if offline
    setTimeout(() => {
      const reply = getAITutorSmartReply(text);
      renderChatMessage('tutor', reply);
      announceToSR(`AI Tutor replied: ${reply}`);
      speakFeedback(reply);
    }, 1000);
  }
}

async function handleChatAttachmentUpload(file) {
  if (!file) return;
  
  renderChatMessage('user', `📁 Attached document: <strong>${file.name}</strong>`);
  
  const messagesArea = document.getElementById('chat-messages');
  const typingWrap = document.createElement('div');
  typingWrap.className = 'message tutor-msg';
  typingWrap.id = 'chat-typing-indicator';
  typingWrap.innerHTML = `
    <div class="msg-avatar">🤖</div>
    <div class="msg-bubble" style="font-style: italic; color: var(--text-secondary);">
      AI Tutor is analyzing your attachment...
    </div>
  `;
  messagesArea.appendChild(typingWrap);
  messagesArea.scrollTop = messagesArea.scrollHeight;
  
  speakFeedback("Uploading and analyzing your document attachment.");
  announceToSR("Analyzing attachment text.");
  
  const formData = new FormData();
  formData.append('title', `Chat Scan - ${file.name}`);
  
  const name = file.name.toLowerCase();
  let subject = 'Chemistry';
  let category = 'chemistry';
  if (name.includes('cell') || name.includes('biology') || name.includes('plant') || name.includes('animal')) {
    subject = 'Biology';
    category = 'biology';
  } else if (name.includes('force') || name.includes('field') || name.includes('physics') || name.includes('electromagnetism') || name.includes('lorentz')) {
    subject = 'Physics';
    category = 'physics';
  } else if (name.includes('gate') || name.includes('logic') || name.includes('circuit')) {
    subject = 'Digital Electronics';
    category = 'electronics';
  }
  formData.append('subject', subject);
  formData.append('category', category);
  formData.append('file', file);
  
  try {
    if (AUTH_TOKEN) {
      const response = await fetch(`${API_BASE}/notes`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${AUTH_TOKEN}`
        },
        body: formData
      });
      
      if (!response.ok) {
        throw new Error('Attachment processing failed on server');
      }
      
      const responseData = await response.json();
      
      await loadNotesFromDB();
      
      const indicator = document.getElementById('chat-typing-indicator');
      if (indicator) indicator.remove();
      
      // Use the OpenAI-generated content analysis if available, otherwise use fallback text
      const successReply = responseData.aiAnalysis || `I successfully scanned and digitized your document **"${responseData.data.title}"**! I've loaded it into your study library. Ask me any doubts regarding its content!`;
      renderChatMessage('tutor', successReply);
      speakFeedback("Successfully digitized your attachment and added to library.");
      
    } else {
      setTimeout(async () => {
        const mockNote = {
          id: 'mock-chat-note',
          subject: subject,
          title: file.name,
          date: 'Just Now',
          status: 'Completed',
          category: 'chemistry',
          content: 'This holds the simulated extracted text content of your uploaded chat attachment document.'
        };
        APP_STATE.notes.unshift(mockNote);
        
        const indicator = document.getElementById('chat-typing-indicator');
        if (indicator) indicator.remove();
        
        const successReply = `I successfully scanned and digitized your document **"${file.name}"**! Ask me any doubts regarding its content!`;
        renderChatMessage('tutor', successReply);
        speakFeedback("Successfully digitized your attachment.");
      }, 2000);
    }
  } catch (err) {
    console.error("Chat attachment upload failed:", err.message);
    const indicator = document.getElementById('chat-typing-indicator');
    if (indicator) indicator.remove();
    
    const failReply = "Sorry, I had trouble analyzing your attachment. Please check that it is a valid image or PDF document.";
    renderChatMessage('tutor', failReply);
    speakFeedback("Attachment upload failed.");
  }
}

async function loadChatHistory() {
  if (!AUTH_TOKEN) return;
  try {
    const response = await apiRequest('/chat');
    const messagesArea = document.getElementById('chat-messages');
    if (!messagesArea) return;
    
    // Clear chat area
    messagesArea.innerHTML = '';
    
    if (response.data && response.data.length > 0) {
      response.data.forEach(msg => {
        const sender = msg.sender === 'user' ? 'user' : 'tutor';
        renderChatMessage(sender, msg.text);
      });
    } else {
      // Default welcome
      messagesArea.innerHTML = `
        <div class="message tutor-msg">
          <div class="msg-avatar">🤖</div>
          <div class="msg-bubble">
            <p>Hello Alex! I am your AI Companion. 📚</p>
            <p>I can explain difficult concepts, summarize scanned notes, or answer homework questions. What topic should we study?</p>
          </div>
        </div>
      `;
    }
  } catch (err) {
    console.error("Failed to load chat history:", err.message);
  }
}

function renderChatMessage(sender, text) {
  const messagesArea = document.getElementById('chat-messages');
  const msgWrap = document.createElement('div');
  msgWrap.className = `message ${sender === 'user' ? 'user-msg' : 'tutor-msg'}`;
  
  const avatar = sender === 'user' ? '👤' : '🤖';
  
  msgWrap.innerHTML = `
    <div class="msg-avatar">${avatar}</div>
    <div class="msg-bubble">
      <p>${text}</p>
    </div>
  `;
  
  messagesArea.appendChild(msgWrap);
  
  // Auto-scroll messages container
  messagesArea.scrollTop = messagesArea.scrollHeight;
}

function getAITutorSmartReply(text) {
  const input = text.toLowerCase();
  
  if (input.includes('lorentz') || input.includes('electromagnetism') || input.includes('force')) {
    return "The Lorentz Force is the force exerted on a charged particle moving through an electric and magnetic field. It is formulated as: F = q(E + v x B). Here, F is force, q is particle charge, E is the electric field vector, v is particle velocity, and B is the magnetic field vector. This combines electric and magnetic forces in one equation!";
  }
  
  if (input.includes('cell') || input.includes('mitochondria') || input.includes('nucleus')) {
    return "Eukaryotic cells are highly structured. The Nucleus acts as the brain containing DNA blueprints. The Mitochondria is the powerhouse, converting food molecules into ATP energy via respiration. Ribosomes assemble proteins like little robots on an assembly line. They all work together inside the cytoplasm!";
  }
  
  if (input.includes('gate') || input.includes('logic') || input.includes('and')) {
    return "An AND Gate is a digital logic gate. Its output is High (1) only if all its input channels are High (1). If any input is Low (0), the output is Low (0). The mathematical symbol is a dot, like Y = A • B. Computors use millions of these gates combined to run calculations.";
  }
  
  if (input.includes('hello') || input.includes('hi') || input.includes('hey')) {
    return "Hello Alex! I am here to help you study. Ask me a question about Cell Structure, Electromagnetism, or Logic Gates, or scan a page to start!";
  }
  
  return "That is an excellent question! Studying this topic is fundamental. Let's break it down: we should look at key terms, review our scanned note summaries, or test ourselves on basic formulas. How can I help you detail this topic further?";
}

// --------------------------------------------------------------------------
// 11. Backend API Integration Operations
// --------------------------------------------------------------------------

async function loginUser(email, password) {
  try {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    
    AUTH_TOKEN = response.token;
    localStorage.setItem('eduvision_jwt', AUTH_TOKEN);
    
    // Fetch profile and study notes from database
    await loadUserProfile();
    await loadNotesFromDB();
    
    switchView('view-home');
    showToast("Welcome back!");
  } catch (err) {
    console.error("Login failed:", err.message);
    if (IS_OFFLINE) {
      AUTH_TOKEN = 'mock_jwt_token';
      localStorage.setItem('eduvision_jwt', AUTH_TOKEN);
      switchView('view-home');
      renderNotesList();
      showToast("Welcome back!");
    } else {
      alert(`Login failed: ${err.message}`);
      speakFeedback(`Login failed. ${err.message}`);
    }
  }
}

async function registerStudentUser(name, email, password) {
  try {
    speakFeedback("Registering student account...");
    const response = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name,
        email,
        password,
        accessibilitySettings: {
          voiceMode: APP_STATE.accessibility.voiceMode,
          largeText: APP_STATE.accessibility.largeText,
          highContrast: APP_STATE.accessibility.highContrast,
          ttsSpeed: APP_STATE.accessibility.ttsSpeed
        }
      })
    });
    
    AUTH_TOKEN = response.token;
    localStorage.setItem('eduvision_jwt', AUTH_TOKEN);
    
    await loadUserProfile();
    await loadNotesFromDB();
    
    switchView('view-home');
    showToast(`Welcome to EduVision AI, ${name}!`);
  } catch (err) {
    console.error("Registration failed:", err.message);
    if (IS_OFFLINE) {
      AUTH_TOKEN = 'mock_jwt_token';
      localStorage.setItem('eduvision_jwt', AUTH_TOKEN);
      switchView('view-home');
      renderNotesList();
      showToast(`Welcome to EduVision AI, ${name}!`);
    } else {
      alert(`Registration failed: ${err.message}`);
      speakFeedback(`Registration failed. ${err.message}`);
    }
  }
}

function logoutUser() {
  AUTH_TOKEN = null;
  localStorage.removeItem('eduvision_jwt');
  
  // Clear preferences styling
  document.body.classList.remove('accessibility-large-text', 'accessibility-high-contrast');
  APP_STATE.accessibility.voiceMode = false;
  APP_STATE.accessibility.largeText = false;
  APP_STATE.accessibility.highContrast = false;
  APP_STATE.accessibility.ttsSpeed = 1.0;
  
  updateAccessButtonState(document.getElementById('toggle-voice'), false);
  updateAccessButtonState(document.getElementById('toggle-text'), false);
  updateAccessButtonState(document.getElementById('toggle-contrast'), false);
  
  // Switch back to login
  switchView('view-login');
  speakFeedback("Signed out successfully.");
}

async function loadUserProfile() {
  if (!AUTH_TOKEN || AUTH_TOKEN === 'mock_jwt_token') return;
  try {
    const response = await apiRequest('/auth/profile');
    const settings = response.data.accessibilitySettings;
    
    // Populate profile inputs and titles
    const inputName = document.getElementById('profile-name');
    const inputEmail = document.getElementById('profile-email');
    const heroName = document.querySelector('.profile-hero-card h3');
    if (inputName) inputName.value = response.data.name;
    if (inputEmail) inputEmail.value = response.data.email;
    if (heroName) heroName.textContent = response.data.name;

    if (settings) {
      APP_STATE.accessibility.voiceMode = settings.voiceMode || false;
      APP_STATE.accessibility.largeText = settings.largeText || false;
      APP_STATE.accessibility.highContrast = settings.highContrast || false;
      APP_STATE.accessibility.ttsSpeed = settings.ttsSpeed || 1.0;
      
      // Update DOM components
      document.body.classList.toggle('accessibility-large-text', APP_STATE.accessibility.largeText);
      document.body.classList.toggle('accessibility-high-contrast', APP_STATE.accessibility.highContrast);
      
      updateAccessButtonState(document.getElementById('toggle-voice'), APP_STATE.accessibility.voiceMode);
      updateAccessButtonState(document.getElementById('toggle-text'), APP_STATE.accessibility.largeText);
      updateAccessButtonState(document.getElementById('toggle-contrast'), APP_STATE.accessibility.highContrast);
      
      const speedSelect = document.getElementById('tts-speed-select');
      if (speedSelect) speedSelect.value = APP_STATE.accessibility.ttsSpeed;
    }
  } catch (err) {
    console.error("Failed to load profile:", err.message);
  }
}

async function syncPreferencesToBackend() {
  if (!AUTH_TOKEN || AUTH_TOKEN === 'mock_jwt_token') return;
  try {
    await apiRequest('/auth/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        voiceMode: APP_STATE.accessibility.voiceMode,
        largeText: APP_STATE.accessibility.largeText,
        highContrast: APP_STATE.accessibility.highContrast,
        ttsSpeed: APP_STATE.accessibility.ttsSpeed
      })
    });
    console.log("Accessibility settings synced with MongoDB.");
  } catch (err) {
    console.warn("Failed to sync preferences:", err.message);
  }
}

async function loadNotesFromDB() {
  if (!AUTH_TOKEN) return;
  try {
    const response = await apiRequest('/notes');
    if (response.data && response.data.length > 0) {
      APP_STATE.notes = response.data.map(dbNote => ({
        id: dbNote._id,
        subject: dbNote.subject,
        title: dbNote.title,
        date: new Date(dbNote.createdAt).toLocaleDateString() === new Date().toLocaleDateString() ? 'Uploaded Today' : 'Uploaded Recently',
        status: dbNote.status,
        category: dbNote.category,
        content: dbNote.content
      }));
    } else {
      console.log("Database notes list empty. Seeding defaults...");
      await initDefaultNotesInDB();
    }
  } catch (err) {
    console.warn("Could not load notes from MongoDB. Falling back to local state database.");
  }
  renderNotesList();
}

async function initDefaultNotesInDB() {
  const defaults = [
    {
      subject: 'Physics',
      title: 'Chapter 3 – Electromagnetism',
      category: 'physics',
      content: 'Electromagnetism is a branch of physics involving the study of the electromagnetic force, a type of physical interaction that occurs between electrically charged particles. The electromagnetic force is carried by electromagnetic fields composed of electric fields and magnetic fields, and it is responsible for electromagnetic radiation such as light. It is one of the four fundamental interactions (commonly called forces) in nature, alongside the strong interaction, the weak interaction, and gravitation. The Lorentz Force Law describes the force F on a particle of charge q moving with velocity v in an electric field E and magnetic field B: F equals q times (E + v x B). This fundamental law explains how motors, generators, and transformers function.'
    },
    {
      subject: 'Biology',
      title: 'Cell Structure & Functions',
      category: 'biology',
      content: 'The cell is the basic structural, functional, and biological unit of all known organisms. Cells are the smallest units of life, and hence are often referred to as the "building blocks of life". The study of cells is called cell biology, cellular biology, or cytology. Cytoplasm is a thick solution that fills each cell and is enclosed by the cell membrane. It is mainly composed of water, salts, and proteins. The Nucleus is a membrane-bound organelle found in eukaryotic cells. Eukaryotic cells usually have a single nucleus, which contains the cell\'s genetic material (DNA). Mitochondria are double-membrane-bound organelles found in most eukaryotic organisms. They generate most of the cell\'s supply of adenosine triphosphate (ATP), used as a source of chemical energy, and are thus referred to as the "powerhouse of the cell". Ribosomes are macromolecular machines, found within all living cells, that perform biological protein synthesis.'
    },
    {
      subject: 'Digital Electronics',
      title: 'Logic Gates & Boolean Algebra',
      category: 'electronics',
      content: 'A logic gate is an idealized or physical device implementing a Boolean function; that is, it performs a logical operation on one or more binary inputs and produces a single binary output. In digital electronics, there are several primary gates: AND, OR, NOT, NAND, NOR, XOR, and XNOR. The AND gate is a basic digital logic gate that implements logical conjunction. A high output (1) results only if all the inputs to the AND gate are high (1). If one or both inputs are low (0), a low output results. The truth table for a two-input AND gate with inputs A and B and output Y is: A=0, B=0 gives Y=0; A=0, B=1 gives Y=0; A=1, B=0 gives Y=0; A=1, B=1 gives Y=1. This logic is fundamental to computing processors.'
    }
  ];
  
  for (const item of defaults) {
    try {
      await apiRequest('/notes', {
        method: 'POST',
        body: JSON.stringify(item)
      });
    } catch (e) {
      console.error("Failed to seed default note:", e.message);
    }
  }
  
  const response = await apiRequest('/notes');
  if (response.data) {
    APP_STATE.notes = response.data.map(dbNote => ({
      id: dbNote._id,
      subject: dbNote.subject,
      title: dbNote.title,
      date: 'Uploaded Recently',
      status: dbNote.status,
      category: dbNote.category,
      content: dbNote.content
    }));
  }
}

async function saveNoteToDB(title, subject, content, category) {
  if (!AUTH_TOKEN || AUTH_TOKEN === 'mock_jwt_token') return;
  try {
    await apiRequest('/notes', {
      method: 'POST',
      body: JSON.stringify({ title, subject, content, category })
    });
    console.log("Scanned note successfully saved in MongoDB.");
  } catch (err) {
    console.warn("Failed to sync scanned note to backend:", err.message);
  }
}

function initLoginForm() {
  const form = document.getElementById('login-form');
  const btnRegisterDemo = document.getElementById('btn-demo-register');
  const btnLogout = document.getElementById('btn-logout');

  // Register links
  const registerForm = document.getElementById('register-form');
  const btnRegisterBack = document.getElementById('btn-register-back');

  // Forgot Password links
  const forgotLink = document.getElementById('btn-forgot-password-link');
  const forgotBack = document.getElementById('btn-forgot-back');
  const forgotForm = document.getElementById('forgot-password-form');
  const btnRecoveryConfirm = document.getElementById('btn-recovery-confirm');

  // Edit Profile / Password change forms
  const profileEditForm = document.getElementById('profile-edit-form');
  const profilePasswordForm = document.getElementById('profile-password-form');

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value.trim();
      loginUser(email, password);
    });
  }

  if (btnRegisterDemo) {
    btnRegisterDemo.addEventListener('click', () => {
      switchView('view-register');
    });
  }

  if (btnRegisterBack) {
    btnRegisterBack.addEventListener('click', () => {
      switchView('view-login');
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('register-name').value.trim();
      const email = document.getElementById('register-email').value.trim();
      const password = document.getElementById('register-password').value.trim();
      registerStudentUser(name, email, password);
    });
  }

  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      logoutUser();
    });
  }

  if (forgotLink) {
    forgotLink.addEventListener('click', () => {
      switchView('view-forgot-password');
    });
  }

  if (forgotBack) {
    forgotBack.addEventListener('click', () => {
      switchView('view-login');
    });
  }

  if (forgotForm) {
    forgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('forgot-email').value.trim();
      try {
        speakFeedback("Requesting password reset...");
        const response = await apiRequest('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email })
        });
        
        // Show token values
        document.getElementById('recovery-token-value').textContent = response.resetToken;
        document.getElementById('reset-token-display-box').style.display = 'block';
        document.getElementById('reset-password-section').style.display = 'block';
        
        speakFeedback("Reset token generated. Enter new password below.");
      } catch (err) {
        alert(`Error: ${err.message}`);
        speakFeedback(`Forgot password failed. ${err.message}`);
      }
    });
  }

  if (btnRecoveryConfirm) {
    btnRecoveryConfirm.addEventListener('click', async () => {
      const token = document.getElementById('recovery-token-value').textContent;
      const newPass = document.getElementById('recovery-new-password').value;
      
      if (!newPass) {
        alert("Please specify a new password.");
        return;
      }
      
      try {
        speakFeedback("Confirming password reset...");
        await apiRequest(`/auth/reset-password/${token}`, {
          method: 'POST',
          body: JSON.stringify({ password: newPass })
        });
        
        document.getElementById('reset-token-display-box').style.display = 'none';
        document.getElementById('reset-password-section').style.display = 'none';
        document.getElementById('recovery-new-password').value = "";
        document.getElementById('forgot-email').value = "";
        
        alert("Password reset successful! You can now sign in.");
        switchView('view-login');
        speakFeedback("Password reset completed. Please log in.");
      } catch (err) {
        alert(`Error: ${err.message}`);
      }
    });
  }

  if (profileEditForm) {
    profileEditForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('profile-name').value.trim();
      const email = document.getElementById('profile-email').value.trim();
      
      try {
        speakFeedback("Saving profile settings...");
        const response = await apiRequest('/auth/update-profile', {
          method: 'PATCH',
          body: JSON.stringify({ name, email })
        });
        
        const heroName = document.querySelector('.profile-hero-card h3');
        if (heroName) heroName.textContent = response.data.name;
        
        alert("Student profile details saved!");
        speakFeedback("Profile details saved successfully.");
      } catch (err) {
        alert(`Failed to save details: ${err.message}`);
      }
    });
  }

  if (profilePasswordForm) {
    profilePasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPassword = document.getElementById('profile-current-pass').value;
      const newPassword = document.getElementById('profile-new-pass').value;
      
      try {
        speakFeedback("Updating account password...");
        const response = await apiRequest('/auth/update-password', {
          method: 'PATCH',
          body: JSON.stringify({ currentPassword, newPassword })
        });
        
        AUTH_TOKEN = response.token;
        localStorage.setItem('eduvision_jwt', AUTH_TOKEN);
        
        document.getElementById('profile-current-pass').value = "";
        document.getElementById('profile-new-pass').value = "";
        
        alert("Account password changed successfully!");
        speakFeedback("Password changed successfully.");
      } catch (err) {
        alert(`Failed to change password: ${err.message}`);
      }
    });
  }
}

// --------------------------------------------------------------------------
// 12. Webcam Stream Controllers (Laptop Camera Projection)
// --------------------------------------------------------------------------
let WEBCAM_STREAM = null;

async function startWebcam() {
  const video = document.getElementById('webcam-stream');
  const bg = document.getElementById('scanner-bg');
  if (!video) return;

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false
    });
    
    WEBCAM_STREAM = stream;
    video.srcObject = stream;
    video.style.display = 'block';
    if (bg) bg.style.display = 'none';
  } catch (err) {
    console.warn("Webcam access blocked or hardware unavailable. Falling back to mockup scanner mode.", err.message);
    if (bg) bg.style.display = 'flex';
    video.style.display = 'none';
  }
}

function stopWebcam() {
  const video = document.getElementById('webcam-stream');
  const bg = document.getElementById('scanner-bg');
  
  if (WEBCAM_STREAM) {
    WEBCAM_STREAM.getTracks().forEach(track => track.stop());
    WEBCAM_STREAM = null;
  }
  
  if (video) {
    video.srcObject = null;
    video.style.display = 'none';
  }
  if (bg) bg.style.display = 'flex';
}

async function capturePhotoFromWebcam() {
  const video = document.getElementById('webcam-stream');
  if (!video || !WEBCAM_STREAM) {
    // Fall back to standard simulator if webcam is not active
    triggerCameraCapture();
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth || 640;
  canvas.height = video.videoHeight || 480;
  
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  
  canvas.toBlob(async (blob) => {
    if (!blob) {
      triggerCameraCapture();
      return;
    }
    
    const file = new File([blob], `webcam-capture-${Date.now()}.png`, { type: 'image/png' });
    stopWebcam();
    await handleScannedFile(file);
  }, 'image/png');
}
