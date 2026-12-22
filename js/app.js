/**
 * Colegio Divina Providencia - Portal Institucional Frontend
 */

const app = {
  settings: null,
  currentUser: null,
  articles: [],
  events: [],
  documents: [],
  staff: [],
  gallery: [],
  programs: [],
  faqs: [],
  schedules: [],
  currentSchedule: null,
  lastEnrollment: null,

  // Calendar state
  calDate: new Date(),
  calCategoryFilter: 'all',
  staffDeptFilter: 'all',
  staffSearchQuery: '',
  galleryAlbumFilter: 'all',
  docsLevelFilter: 'all',

  async init() {
    await this.loadBootstrap();
    await this.checkAuth();

    const hash = window.location.hash.replace('#', '');
    if (hash && document.getElementById('tab-' + hash)) {
      this.showTab(hash);
    }
  },

  async loadBootstrap() {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (res.ok) {
        const data = await res.json();
        this.settings = data.settings || {};
        this.articles = data.articles || [];
        this.events = data.events || [];
        this.documents = data.documents || [];
        this.staff = data.staff || [];
        this.gallery = data.gallery || [];
        this.programs = data.programs || [];
        this.faqs = data.faqs || [];
        this.schedules = data.schedules || [];

        this.applySettings();
        this.renderPrograms();
        this.renderHomeNews();
        this.renderFullNews(this.articles);
        this.renderHomeUpcomingEvents();
        this.renderCalendar();
        this.renderDocuments();
        this.renderStaff();
        this.renderGallery();
        this.renderFaqs();
        this.populateScheduleFilters();
        if (this.schedules.length > 0) {
          this.renderSchedule(this.schedules[0]);
        }
      }
    } catch (e) {
      console.warn('Error cargando datos iniciales:', e);
    }
  },

  async loadSettings() {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        this.settings = await res.json();
        this.applySettings();
      }
    } catch (e) {
      console.warn('No se pudo cargar configuración:', e);
    }
  },

  applySettings() {
    if (!this.settings) return;
    const s = this.settings;

    document.title = (s.SchoolName || 'Colegio Divina Providencia') + ' | Portal Institucional';

    // Alert Ticker
    const alertBanner = document.getElementById('alert-banner');
    const alertText = document.getElementById('alert-banner-text');
    if (alertBanner) {
      alertBanner.style.display = (s.AlertBannerEnabled && s.AlertBannerText) ? 'flex' : 'none';
      if (alertText) alertText.textContent = s.AlertBannerText || '';
    }

    this.setText('brand-school-name', s.SchoolName);
    this.setText('brand-school-slogan', s.Slogan);
    this.setText('top-address', s.Address);
    this.setText('top-phone', s.Phone);
    this.setText('top-hours', s.OfficeHours);

    const topPill = document.getElementById('top-enrollment-pill');
    if (topPill) {
      topPill.textContent = s.EnrollmentOpen ? 'Inscripciones Abiertas' : 'Inscripciones Cerradas';
      topPill.className = s.EnrollmentOpen ? 'badge-academico' : 'badge-comunicado';
    }

    // Hero & Stats
    this.setText('hero-welcome-title', s.WelcomeTitle || 'Bienvenidos al ' + s.SchoolName);
    this.setText('hero-welcome-text', s.WelcomeText || s.Slogan);
    this.setText('hero-card-notice', s.EnrollmentNotice || 'Consulta de horarios e inscripciones disponible.');
    this.setText('stat-public-years', s.YearsTradition || '45+');
    this.setText('stat-public-students', s.StudentCountStat || '850+');
    this.setText('stat-public-teachers', s.TeacherCountStat || '54');
    this.setText('stat-public-levels', s.AcademicLevelsStat || 'Inicial • Primaria • Media');

    // Institution
    this.setText('inst-mission', s.Mission);
    this.setText('inst-vision', s.Vision);
    this.setText('inst-history', s.History);
    this.setText('inst-pastoral-title', s.PastoralTitle || 'Pastoral Educativa y Acción Social');
    this.setText('inst-pastoral-text', s.PastoralText);
    this.setText('inst-values', s.Values);
    this.setText('inst-principal', s.PrincipalName);

    // Enrollment lock state
    this.setText('enrollment-header-notice', s.EnrollmentNotice || 'Sigue los pasos del proceso de admisión.');
    const enrForm = document.getElementById('enrollment-form');
    const enrClosed = document.getElementById('enrollment-closed-box');
    if (enrForm && enrClosed) {
      enrForm.style.display = s.EnrollmentOpen ? 'block' : 'none';
      enrClosed.style.display = s.EnrollmentOpen ? 'none' : 'block';
    }

    // Schedule title
    this.setText('sched-school-title', (s.SchoolName || 'COLEGIO DIVINA PROVIDENCIA').toUpperCase());

    // Contact & Footer
    this.setText('contact-address', s.Address);
    this.setText('contact-phone', s.Phone);
    this.setText('contact-email', s.Email);
    this.setText('contact-hours', s.OfficeHours);
    const socials = document.getElementById('contact-socials-box');
    if (socials) {
      const parts = [];
      if (s.SocialInstagram) parts.push(`<span>📷 Instagram: <strong>${this.escapeHtml(s.SocialInstagram)}</strong></span>`);
      if (s.SocialFacebook) parts.push(`<span>📘 Facebook: <strong>${this.escapeHtml(s.SocialFacebook)}</strong></span>`);
      if (s.SocialWhatsapp) parts.push(`<span>💬 WhatsApp: <strong>${this.escapeHtml(s.SocialWhatsapp)}</strong></span>`);
      socials.innerHTML = parts.join(' &nbsp;|&nbsp; ') || 'Atención presencial en sede central.';
    }

    this.setText('footer-slogan', s.Slogan);
    this.setText('footer-address', '📍 ' + (s.Address || ''));
    this.setText('footer-phone', '📞 ' + (s.Phone || ''));
    this.setText('footer-email', '✉️ ' + (s.Email || ''));
    this.setText('footer-hours', '⏰ ' + (s.OfficeHours || ''));
  },

  setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '';
  },

  // ================= TAB & SUBTAB NAVIGATION =================
  showTab(tabId, subtabId = null) {
    document.querySelectorAll('.tab-view').forEach(t => t.style.display = 'none');

    const hero = document.getElementById('hero-section');
    const dock = document.getElementById('quick-dock-section');
    if (hero) hero.style.display = (tabId === 'inicio') ? 'block' : 'none';
    if (dock) dock.style.display = (tabId === 'inicio') ? 'block' : 'none';

    const target = document.getElementById('tab-' + tabId);
    if (target) {
      target.style.display = 'block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    const activeLink = document.querySelector(`.nav-link[onclick*="'${tabId}'"]`);
    if (activeLink) activeLink.classList.add('active');

    const menu = document.getElementById('nav-menu');
    if (menu) menu.classList.remove('open');

    if (tabId === 'institucion' && subtabId) {
      this.switchInstSubtab(subtabId);
    }
    if (tabId === 'noticias' && subtabId) {
      this.switchNewsSubtab(subtabId);
    }
    if (tabId === 'horarios' && !this.currentSchedule && this.schedules.length > 0) {
      this.renderSchedule(this.schedules[0]);
    }
    if (tabId === 'admin') {
      if (!this.currentUser) {
        this.openLoginModal();
      } else {
        adminApp.init();
      }
    }
  },

  switchInstSubtab(sub) {
    document.querySelectorAll('.inst-subview').forEach(v => v.style.display = 'none');
    const target = document.getElementById('inst-view-' + sub);
    if (target) target.style.display = 'block';

    ['identidad', 'oferta', 'directorio', 'galeria'].forEach(k => {
      const btn = document.getElementById('subtab-inst-' + k);
      if (btn) btn.classList.toggle('active', k === sub);
    });
  },

  switchNewsSubtab(sub) {
    document.querySelectorAll('.news-subview').forEach(v => v.style.display = 'none');
    const target = document.getElementById('news-view-' + sub);
    if (target) target.style.display = 'block';

    ['cartelera', 'calendario', 'documentos'].forEach(k => {
      const btn = document.getElementById('subtab-news-' + k);
      if (btn) btn.classList.toggle('active', k === sub);
    });
  },

  toggleMenu() {
    const menu = document.getElementById('nav-menu');
    if (menu) menu.classList.toggle('open');
  },

  // ================= ACADEMIC PROGRAMS =================
  renderPrograms() {
    const makeHtml = (p) => {
      const items = (p.Highlights || '').split('\n').filter(x => x.trim().length > 0);
      return `
        <div class="program-card">
          <div class="program-card-head">
            <h3>${this.escapeHtml(p.Name)}</h3>
            <span class="section-tag" style="margin: 0; white-space: nowrap;">${this.escapeHtml(p.Badge || '')}</span>
          </div>
          <div class="program-meta">
            <span>👶 Edad: ${this.escapeHtml(p.AgeRange || '-')}</span>
            <span>⏰ Jornada: ${this.escapeHtml(p.ShiftHours || '-')}</span>
          </div>
          <p style="color: var(--text-muted); font-size: 0.92rem;">${this.escapeHtml(p.Summary || '')}</p>
          <ul class="program-list">
            ${items.map(i => `<li>${this.escapeHtml(i)}</li>`).join('')}
          </ul>
          <div style="display: flex; gap: 8px;">
            <button class="btn btn-secondary btn-sm" onclick="app.jumpToLevelSchedule('${this.escapeHtml(p.Name)}')">Ver Horario</button>
            <button class="btn btn-blue btn-sm" onclick="app.showTab('inscripciones')">Solicitar Cupo</button>
          </div>
        </div>
      `;
    };

    const homeGrid = document.getElementById('home-programs-grid');
    if (homeGrid) homeGrid.innerHTML = this.programs.map(makeHtml).join('');

    const fullGrid = document.getElementById('full-programs-grid');
    if (fullGrid) fullGrid.innerHTML = this.programs.map(makeHtml).join('');
  },

  jumpToLevelSchedule(programName) {
    let level = '';
    const lower = (programName || '').toLowerCase();
    if (lower.includes('inicial')) level = 'Inicial';
    else if (lower.includes('primaria')) level = 'Primaria';
    else if (lower.includes('media') || lower.includes('bachillerato')) level = 'Bachillerato';

    this.showTab('horarios');
    const levelSel = document.getElementById('sched-filter-level');
    if (levelSel) {
      levelSel.value = level;
      document.getElementById('sched-filter-grade').value = '';
      document.getElementById('sched-filter-section').value = '';
      this.filterSchedules();
    }
  },

  // ================= ARTICLES / NEWS =================
  async loadArticles() {
    try {
      const res = await fetch('/api/articles');
      if (res.ok) {
        this.articles = await res.json();
        this.renderHomeNews();
        this.renderFullNews(this.articles);
      }
    } catch { }
  },

  renderHomeNews() {
    const container = document.getElementById('home-news-grid');
    if (!container) return;

    const latest = this.articles.slice(0, 4);
    if (latest.length === 0) {
      container.innerHTML = '<p style="color: #64748b; grid-column: 1/-1; text-align: center;">No hay comunicados publicados.</p>';
      return;
    }
    container.innerHTML = latest.map(a => this.createNewsCardHtml(a)).join('');
  },

  renderFullNews(list) {
    const container = document.getElementById('full-news-grid');
    if (!container) return;
    if (list.length === 0) {
      container.innerHTML = '<p style="color: #64748b; grid-column: 1/-1; text-align: center; padding: 36px;">No se encontraron artículos en esta categoría.</p>';
      return;
    }
    container.innerHTML = list.map(a => this.createNewsCardHtml(a)).join('');
  },

  createNewsCardHtml(a) {
    const catClass = 'badge-' + (a.Category || 'noticia').toLowerCase();
    const catName = this.formatCategoryName(a.Category);
    const imgUrl = a.ImageUrl || 'images/noticia1.svg';

    return `
      <div class="news-card" onclick="app.viewArticle('${a.Id}')">
        <div class="news-img-wrapper">
          <img src="${imgUrl}" alt="${this.escapeHtml(a.Title)}" class="news-img" loading="lazy">
          <span class="news-badge ${catClass}">${catName}</span>
        </div>
        <div class="news-body">
          <div class="news-meta">
            <span>📅 ${a.PublishedAt || 'Reciente'}</span>
            <span>✍️ ${this.escapeHtml(a.Author || 'Colegio')}</span>
          </div>
          <h3 class="news-title">${this.escapeHtml(a.Title)}</h3>
          <p class="news-summary">${this.escapeHtml(a.Summary || '')}</p>
          <div class="news-footer">
            <span>Leer artículo completo</span>
            <span>→</span>
          </div>
        </div>
      </div>
    `;
  },

  formatCategoryName(cat) {
    switch ((cat || '').toLowerCase()) {
      case 'evento': return 'Evento';
      case 'academico': return 'Académico';
      case 'comunicado': return 'Comunicado';
      case 'pastoral': return 'Pastoral';
      case 'deportivo': return 'Deportivo';
      case 'cultural': return 'Cultural';
      case 'reunion': return 'Reunión';
      case 'feriado': return 'Feriado';
      default: return 'Noticia';
    }
  },

  filterNews(category) {
    document.querySelectorAll('#news-categories button').forEach(b => b.className = 'btn btn-secondary btn-sm');
    const activeBtn = document.getElementById('btn-cat-' + category);
    if (activeBtn) activeBtn.className = 'btn btn-blue btn-sm';

    if (category === 'all') {
      this.renderFullNews(this.articles);
    } else {
      const filtered = this.articles.filter(a => (a.Category || '').toLowerCase() === category.toLowerCase());
      this.renderFullNews(filtered);
    }
  },

  searchNews(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      this.renderFullNews(this.articles);
      return;
    }
    const filtered = this.articles.filter(a =>
      (a.Title && a.Title.toLowerCase().includes(q)) ||
      (a.Summary && a.Summary.toLowerCase().includes(q)) ||
      (a.Content && a.Content.toLowerCase().includes(q))
    );
    this.renderFullNews(filtered);
  },

  viewArticle(id) {
    const article = this.articles.find(a => a.Id === id);
    if (!article) return;

    this.setText('article-modal-title', article.Title);
    this.setText('article-modal-date', article.PublishedAt || 'Reciente');
    this.setText('article-modal-author', article.Author || 'Colegio Divina Providencia');
    this.setText('article-modal-summary', article.Summary || '');
    this.setText('article-modal-content', article.Content || '');

    const catBadge = document.getElementById('article-modal-category');
    catBadge.textContent = this.formatCategoryName(article.Category);
    catBadge.className = 'news-badge badge-inline badge-' + (article.Category || 'noticia').toLowerCase();

    const img = document.getElementById('article-modal-img');
    const wrap = document.getElementById('article-modal-img-wrap');
    if (article.ImageUrl) {
      img.src = article.ImageUrl;
      wrap.style.display = 'block';
    } else {
      wrap.style.display = 'none';
    }

    this.openModal('modal-article');
  },

  // ================= CALENDAR & EVENTS =================
  async loadEvents() {
    try {
      const res = await fetch('/api/events');
      if (res.ok) {
        this.events = await res.json();
        this.renderHomeUpcomingEvents();
        this.renderCalendar();
      }
    } catch { }
  },

  renderHomeUpcomingEvents() {
    const container = document.getElementById('home-upcoming-events');
    if (!container) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const upcoming = this.events.filter(e => e.Date >= todayStr).slice(0, 5);
    const list = upcoming.length > 0 ? upcoming : this.events.slice(0, 5);

    if (list.length === 0) {
      container.innerHTML = '<p style="color: #64748b; font-size: 0.9rem;">No hay eventos próximos programados.</p>';
      return;
    }

    const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
    container.innerHTML = list.map(ev => {
      const parts = (ev.Date || '').split('-');
      const day = parts[2] || '01';
      const mon = months[(parseInt(parts[1] || '1', 10) - 1)] || 'MES';
      return `
        <div class="event-mini-item" onclick="app.viewEvent('${ev.Id}')">
          <div class="event-date-box">
            <span class="event-date-day">${day}</span>
            <span class="event-date-mon">${mon}</span>
          </div>
          <div style="flex: 1; min-width: 0;">
            <span class="news-badge badge-inline badge-${(ev.Category || 'evento').toLowerCase()}" style="font-size: 0.65rem; padding: 2px 7px; margin-bottom: 3px;">${this.formatCategoryName(ev.Category)}</span>
            <h4 style="font-size: 0.94rem; color: var(--text-dark); line-height: 1.25; margin-bottom: 3px;">${this.escapeHtml(ev.Title)}</h4>
            <p style="font-size: 0.78rem; color: var(--text-muted);">⏰ ${this.escapeHtml(ev.Time || '')} • 📍 ${this.escapeHtml(ev.Location || '')}</p>
          </div>
        </div>
      `;
    }).join('');
  },

  filterEvents(category, btnEl) {
    this.calCategoryFilter = category;
    if (btnEl) {
      document.querySelectorAll('#cal-category-filters button').forEach(b => b.className = 'btn btn-secondary btn-sm');
      btnEl.className = 'btn btn-blue btn-sm';
    }
    this.renderCalendar();
  },

  changeCalendarMonth(offset) {
    this.calDate = new Date(this.calDate.getFullYear(), this.calDate.getMonth() + offset, 1);
    this.renderCalendar();
  },

  renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const label = document.getElementById('cal-month-label');
    const listBox = document.getElementById('calendar-events-list');
    if (!grid || !label || !listBox) return;

    const monthsLong = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const year = this.calDate.getFullYear();
    const month = this.calDate.getMonth();
    label.textContent = `${monthsLong[month]} ${year}`;

    const filteredEvents = (this.calCategoryFilter === 'all')
      ? this.events
      : this.events.filter(e => (e.Category || '').toLowerCase() === this.calCategoryFilter.toLowerCase());

    const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
    const startOffset = (firstDay === 0) ? 6 : firstDay - 1; // Monday-first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayIso = new Date().toISOString().split('T')[0];

    let html = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => `<div class="cal-weekday">${d}</div>`).join('');

    for (let i = 0; i < startOffset; i++) {
      html += `<div class="cal-day empty"></div>`;
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvents = filteredEvents.filter(e => e.Date === iso);
      const isToday = (iso === todayIso);

      html += `
        <div class="cal-day ${isToday ? 'today' : ''}">
          <span class="cal-day-num">${d}</span>
          ${dayEvents.slice(0, 2).map(ev => `
            <div class="cal-event-dot" title="${this.escapeHtml(ev.Title)}" onclick="app.viewEvent('${ev.Id}')">
              ${this.escapeHtml(ev.Title)}
            </div>
          `).join('')}
          ${dayEvents.length > 2 ? `<small style="font-size: 0.65rem; color: var(--secondary);">+${dayEvents.length - 2} más</small>` : ''}
        </div>
      `;
    }
    grid.innerHTML = html;

    // Render list on the right
    if (filteredEvents.length === 0) {
      listBox.innerHTML = '<p style="color: var(--text-muted); padding: 16px;">No hay eventos registrados con este filtro.</p>';
      return;
    }

    listBox.innerHTML = filteredEvents.map(ev => `
      <div class="event-mini-item" onclick="app.viewEvent('${ev.Id}')">
        <div class="event-date-box">
          <span class="event-date-day">${(ev.Date || '').split('-')[2] || '01'}</span>
          <span class="event-date-mon">${monthsLong[Math.max(0, parseInt((ev.Date || '').split('-')[1] || '1', 10) - 1)].substring(0, 3)}</span>
        </div>
        <div style="flex: 1;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
            <span class="news-badge badge-inline badge-${(ev.Category || 'evento').toLowerCase()}" style="font-size: 0.66rem; padding: 2px 7px;">${this.formatCategoryName(ev.Category)}</span>
            <small style="color: var(--text-muted);">${ev.Date}</small>
          </div>
          <h4 style="font-size: 0.95rem; color: var(--primary-deep); margin: 4px 0 2px;">${this.escapeHtml(ev.Title)}</h4>
          <p style="font-size: 0.8rem; color: var(--text-muted);">⏰ ${this.escapeHtml(ev.Time || '')} | 📍 ${this.escapeHtml(ev.Location || '')}</p>
        </div>
      </div>
    `).join('');
  },

  viewEvent(id) {
    const ev = this.events.find(e => e.Id === id);
    if (!ev) return;

    this.setText('evt-view-title', ev.Title);
    document.getElementById('evt-view-body').innerHTML = `
      <div style="margin-bottom: 12px;">
        <span class="news-badge badge-inline badge-${(ev.Category || 'evento').toLowerCase()}">${this.formatCategoryName(ev.Category)}</span>
      </div>
      <p style="margin-bottom: 8px;"><strong>📅 Fecha:</strong> ${ev.Date}</p>
      <p style="margin-bottom: 8px;"><strong>⏰ Horario:</strong> ${this.escapeHtml(ev.Time || 'Por confirmar')}</p>
      <p style="margin-bottom: 8px;"><strong>📍 Lugar:</strong> ${this.escapeHtml(ev.Location || 'Sede Institucional')}</p>
      <p style="margin-bottom: 14px;"><strong>👥 Dirigido a:</strong> ${this.escapeHtml(ev.Audience || 'Toda la comunidad')}</p>
      <div style="background: #f8fafc; padding: 14px; border-radius: 8px; border: 1px solid var(--border); color: var(--text-body);">
        ${this.escapeHtml(ev.Description || '')}
      </div>
    `;

    const btnIcs = document.getElementById('evt-view-ics-btn');
    if (btnIcs) btnIcs.onclick = () => this.downloadEventIcs(ev);

    this.openModal('modal-event-view');
  },

  downloadEventIcs(ev) {
    const dateClean = (ev.Date || '20261101').replace(/-/g, '');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Colegio Divina Providencia//Portal Escolar//ES',
      'BEGIN:VEVENT',
      'UID:' + ev.Id + '@colegiodivinaprovidencia.edu',
      'DTSTART;VALUE=DATE:' + dateClean,
      'SUMMARY:' + (ev.Title || 'Evento Escolar').replace(/\n/g, ' '),
      'LOCATION:' + (ev.Location || 'Colegio Divina Providencia').replace(/\n/g, ' '),
      'DESCRIPTION:' + (ev.Description || '').replace(/\n/g, ' '),
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    this.triggerDownloadFile(ics, `Evento_${dateClean}.ics`, 'text/calendar;charset=utf-8');
    this.toast('Evento exportado en formato .ICS para tu calendario', 'success');
  },

  downloadAllEventsIcs() {
    if (!this.events.length) return this.toast('No hay eventos para exportar', 'error');
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Colegio Divina Providencia//Agenda Escolar//ES'
    ];
    this.events.forEach(ev => {
      const dateClean = (ev.Date || '20261101').replace(/-/g, '');
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + ev.Id + '@colegiodivinaprovidencia.edu');
      lines.push('DTSTART;VALUE=DATE:' + dateClean);
      lines.push('SUMMARY:' + (ev.Title || '').replace(/\n/g, ' '));
      lines.push('LOCATION:' + (ev.Location || 'Colegio Divina Providencia').replace(/\n/g, ' '));
      lines.push('DESCRIPTION:' + (ev.Description || '').replace(/\n/g, ' '));
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    this.triggerDownloadFile(lines.join('\r\n'), 'Agenda_Colegio_Divina_Providencia.ics', 'text/calendar;charset=utf-8');
    this.toast('Agenda escolar exportada (.ics)', 'success');
  },

  // ================= DOCUMENTS & CIRCULARS =================
  async loadDocuments() {
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        this.documents = await res.json();
        this.renderDocuments();
      }
    } catch { }
  },

  filterDocuments(level, btnEl) {
    this.docsLevelFilter = level;
    if (btnEl) {
      document.querySelectorAll('#docs-level-filters button').forEach(b => b.className = 'btn btn-secondary btn-sm');
      btnEl.className = 'btn btn-blue btn-sm';
    }
    this.renderDocuments();
  },

  renderDocuments() {
    const grid = document.getElementById('documents-grid');
    if (!grid) return;

    const list = (this.docsLevelFilter === 'all')
      ? this.documents
      : this.documents.filter(d => d.TargetLevel === this.docsLevelFilter || d.TargetLevel === 'Todos');

    if (list.length === 0) {
      grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 30px;">No hay documentos disponibles para este filtro.</p>';
      return;
    }

    grid.innerHTML = list.map(d => {
      const hasUploaded = d.FileUrl && d.FileUrl.trim().length > 0;
      const actionBtn = hasUploaded
        ? `<a href="${d.FileUrl}" target="_blank" download="${this.escapeHtml(d.FileName || 'documento')}" class="btn btn-blue btn-sm">📥 Descargar Archivo</a>`
        : `<a href="javascript:void(0)" onclick="window.openStaticDocumentPreview('${d.Id}')" class="btn btn-blue btn-sm">📄 Ver / Guardar PDF Oficial</a>`;

      return `
        <div class="doc-card">
          <div>
            <div class="doc-card-top">
              <div class="doc-icon">📑</div>
              <div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 5px;">
                  <span class="section-tag" style="margin: 0;">${this.escapeHtml((d.Category || 'circular').toUpperCase())}</span>
                  <span class="room-badge" style="margin: 0;">Nivel: ${this.escapeHtml(d.TargetLevel || 'Todos')}</span>
                </div>
                <h3 style="font-size: 1.05rem; color: var(--primary-deep); line-height: 1.3;">${this.escapeHtml(d.Title)}</h3>
              </div>
            </div>
            <p style="font-size: 0.88rem; color: var(--text-muted); margin-top: 12px;">${this.escapeHtml(d.Description || '')}</p>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 1px solid var(--border);">
            <small style="color: var(--text-muted);">📅 ${d.PublishedAt || 'Vigente'}</small>
            ${actionBtn}
          </div>
        </div>
      `;
    }).join('');
  },

  // ================= STAFF DIRECTORY =================
  async loadStaff() {
    try {
      const res = await fetch('/api/staff');
      if (res.ok) {
        this.staff = await res.json();
        this.renderStaff();
      }
    } catch { }
  },

  filterStaff(dept, btnEl) {
    this.staffDeptFilter = dept;
    if (btnEl) {
      document.querySelectorAll('#staff-dept-filters button').forEach(b => b.className = 'btn btn-secondary btn-sm');
      btnEl.className = 'btn btn-blue btn-sm';
    }
    this.renderStaff();
  },

  searchStaff(q) {
    this.staffSearchQuery = (q || '').trim().toLowerCase();
    this.renderStaff();
  },

  renderStaff() {
    const grid = document.getElementById('staff-directory-grid');
    if (!grid) return;

    let list = this.staff;
    if (this.staffDeptFilter !== 'all') {
      list = list.filter(s => (s.Department || '').toLowerCase() === this.staffDeptFilter.toLowerCase());
    }
    if (this.staffSearchQuery) {
      list = list.filter(s =>
        (s.FullName && s.FullName.toLowerCase().includes(this.staffSearchQuery)) ||
        (s.Position && s.Position.toLowerCase().includes(this.staffSearchQuery)) ||
        (s.Department && s.Department.toLowerCase().includes(this.staffSearchQuery))
      );
    }

    if (list.length === 0) {
      grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 30px;">No se encontraron docentes con ese criterio.</p>';
      return;
    }

    grid.innerHTML = list.map(s => {
      const parts = (s.FullName || 'DP').replace(/^(Hna\.|Prof\.|Profa\.|Lic\.|Ing\.|Pbro\.|\/)\s*/gi, '').trim().split(/\s+/);
      const initials = ((parts[0] || 'D')[0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
      return `
        <div class="staff-card">
          <div class="staff-header">
            <div class="staff-avatar">${initials}</div>
            <div>
              <h4 style="color: var(--primary-deep); font-size: 1.02rem; line-height: 1.2;">${this.escapeHtml(s.FullName)}</h4>
              <p style="font-size: 0.84rem; color: var(--secondary); font-weight: 600;">${this.escapeHtml(s.Position)}</p>
              <span class="room-badge" style="margin-top: 3px;">${this.escapeHtml(s.Department)}</span>
            </div>
          </div>
          <p style="font-size: 0.85rem; color: var(--text-muted);">${this.escapeHtml(s.Bio || '')}</p>
          <div style="font-size: 0.8rem; color: var(--text-body); border-top: 1px solid var(--border); padding-top: 10px; margin-top: auto;">
            ${s.OfficeHours ? `<p>⏰ <strong>Atención:</strong> ${this.escapeHtml(s.OfficeHours)}</p>` : ''}
            ${s.Email ? `<p>✉️ <a href="mailto:${this.escapeHtml(s.Email)}" style="color: var(--secondary); text-decoration: none;">${this.escapeHtml(s.Email)}</a></p>` : ''}
          </div>
        </div>
      `;
    }).join('');
  },

  // ================= GALLERY & LIGHTBOX =================
  async loadGallery() {
    try {
      const res = await fetch('/api/gallery');
      if (res.ok) {
        this.gallery = await res.json();
        this.renderGallery();
      }
    } catch { }
  },

  filterGallery(album, btnEl) {
    this.galleryAlbumFilter = album;
    if (btnEl) {
      document.querySelectorAll('#gallery-album-filters button').forEach(b => b.className = 'btn btn-secondary btn-sm');
      btnEl.className = 'btn btn-blue btn-sm';
    }
    this.renderGallery();
  },

  renderGallery() {
    const cardHtml = (g) => `
      <div class="gallery-card" onclick="app.openLightbox('${g.Id}')">
        <img src="${g.ImageUrl}" alt="${this.escapeHtml(g.Title)}" loading="lazy">
        <div style="padding: 16px;">
          <span class="section-tag" style="font-size: 0.7rem; margin-bottom: 6px;">${this.escapeHtml(g.Album || 'Instalaciones')}</span>
          <h4 style="color: var(--primary-deep); font-size: 1rem; margin-bottom: 4px;">${this.escapeHtml(g.Title)}</h4>
          <p style="font-size: 0.84rem; color: var(--text-muted);">${this.escapeHtml(g.Description || '')}</p>
        </div>
      </div>
    `;

    const homePreview = document.getElementById('home-gallery-preview');
    if (homePreview) {
      homePreview.innerHTML = this.gallery.slice(0, 4).map(cardHtml).join('');
    }

    const fullGrid = document.getElementById('full-gallery-grid');
    if (fullGrid) {
      const list = (this.galleryAlbumFilter === 'all')
        ? this.gallery
        : this.gallery.filter(g => g.Album === this.galleryAlbumFilter);
      fullGrid.innerHTML = list.length > 0
        ? list.map(cardHtml).join('')
        : '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 30px;">No hay fotos en este álbum.</p>';
    }
  },

  openLightbox(id) {
    const item = this.gallery.find(g => g.Id === id);
    if (!item) return;
    this.setText('gal-view-title', item.Title);
    document.getElementById('gal-view-img').src = item.ImageUrl;
    this.setText('gal-view-album', item.Album || 'Galería Institucional');
    this.setText('gal-view-desc', item.Description || '');
    this.openModal('modal-gallery-view');
  },

  // ================= FAQS =================
  async loadFaqs() {
    try {
      const res = await fetch('/api/faqs');
      if (res.ok) {
        this.faqs = await res.json();
        this.renderFaqs();
      }
    } catch { }
  },

  renderFaqs() {
    const box = document.getElementById('faq-accordion');
    if (!box) return;
    box.innerHTML = this.faqs.map((f, idx) => `
      <div class="faq-item ${idx === 0 ? 'open' : ''}">
        <button class="faq-question" type="button" onclick="this.parentElement.classList.toggle('open')">
          <span>${this.escapeHtml(f.Question)}</span>
          <span>▾</span>
        </button>
        <div class="faq-answer">${this.escapeHtml(f.Answer)}</div>
      </div>
    `).join('');
  },

  // ================= SCHEDULES & PDF =================
  async loadSchedules() {
    try {
      const res = await fetch('/api/schedules');
      if (res.ok) {
        this.schedules = await res.json();
        this.populateScheduleFilters();
        if (this.schedules.length > 0) {
          this.renderSchedule(this.schedules[0]);
        }
      }
    } catch (e) {
      console.warn('Error cargando horarios:', e);
    }
  },

  populateScheduleFilters() {
    const gradeSelect = document.getElementById('sched-filter-grade');
    if (!gradeSelect) return;

    const grades = [...new Set(this.schedules.map(s => s.Grade))];
    gradeSelect.innerHTML = '<option value="">Todos los grados</option>' +
      grades.map(g => `<option value="${this.escapeHtml(g)}">${this.escapeHtml(g)}</option>`).join('');
  },

  filterSchedules() {
    const level = document.getElementById('sched-filter-level').value;
    const grade = document.getElementById('sched-filter-grade').value;
    const section = document.getElementById('sched-filter-section').value;
    const keyword = (document.getElementById('sched-filter-keyword').value || '').trim().toLowerCase();

    const filtered = this.schedules.filter(s => {
      if (level && s.Level !== level) return false;
      if (grade && s.Grade !== grade) return false;
      if (section && s.Section !== section) return false;
      if (keyword) {
        const matchHeader = (s.Grade + ' ' + s.Coordinator + ' ' + s.Classroom).toLowerCase().includes(keyword);
        const matchPeriod = (s.Days || []).some(d => (d.Periods || []).some(p =>
          (p.Subject && p.Subject.toLowerCase().includes(keyword)) ||
          (p.Teacher && p.Teacher.toLowerCase().includes(keyword))
        ));
        if (!matchHeader && !matchPeriod) return false;
      }
      return true;
    });

    if (filtered.length > 0) {
      this.renderSchedule(filtered[0]);
    } else {
      const table = document.getElementById('schedule-grid-table');
      if (table) {
        table.innerHTML = '<tr><td colspan="6" style="padding: 40px; color: #64748b;">No se encontró ningún horario con los filtros seleccionados.</td></tr>';
      }
    }
  },

  updateStudentScheduleBanner() {
    const name = (document.getElementById('sched-student-name').value || '').trim();
    const sid = (document.getElementById('sched-student-id').value || '').trim();
    const banner = document.getElementById('sched-student-banner');
    if (!banner) return;

    if (name || sid) {
      banner.style.display = 'flex';
      this.setText('sched-banner-name', name || 'Estudiante');
      const idWrap = document.getElementById('sched-banner-id-wrap');
      if (idWrap) idWrap.style.display = sid ? 'inline' : 'none';
      this.setText('sched-banner-id', sid);
      this.setText('sched-banner-date', new Date().toLocaleDateString('es-VE'));
    } else {
      banner.style.display = 'none';
    }
  },

  renderSchedule(sch) {
    this.currentSchedule = sch;
    if (!sch) return;

    this.setText('sched-display-grade', `${sch.Grade} - Sección ${sch.Section} (${sch.Level || 'Bachillerato'})`);
    this.setText('sched-display-shift', sch.Shift || 'Mañana');
    this.setText('sched-display-room', sch.Classroom || 'Aula Asignada');
    this.setText('sched-display-coord', sch.Coordinator || 'Coordinación');
    this.setText('sched-display-year', sch.SchoolYear || '2026-2027');

    const table = document.getElementById('schedule-grid-table');
    if (!table) return;

    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const timeSlots = [];
    (sch.Days || []).forEach(d => {
      (d.Periods || []).forEach(p => {
        if (p.Time && !timeSlots.includes(p.Time)) {
          timeSlots.push(p.Time);
        }
      });
    });

    if (timeSlots.length === 0) {
      table.innerHTML = '<tr><td colspan="6" style="padding: 30px;">Este curso aún no tiene bloques de clase asignados.</td></tr>';
      return;
    }

    let html = `
      <thead>
        <tr>
          <th style="width: 135px;">Horario</th>
          <th>Lunes</th>
          <th>Martes</th>
          <th>Miércoles</th>
          <th>Jueves</th>
          <th>Viernes</th>
        </tr>
      </thead>
      <tbody>
    `;

    const kw = (document.getElementById('sched-filter-keyword')?.value || '').trim().toLowerCase();

    timeSlots.forEach(time => {
      const firstMatch = (sch.Days || []).map(d => (d.Periods || []).find(p => p.Time === time)).find(p => p);
      const isRecess = (firstMatch && firstMatch.Subject && firstMatch.Subject.toUpperCase().includes('RECESO'));

      if (isRecess) {
        html += `
          <tr class="recess-row">
            <td class="time-col">${time}</td>
            <td colspan="5">RECESO / DESCANSO PEDAGÓGICO</td>
          </tr>
        `;
      } else {
        html += `<tr><td class="time-col">${time}</td>`;
        days.forEach(dayName => {
          const dayObj = (sch.Days || []).find(d => d.Day && d.Day.toLowerCase() === dayName.toLowerCase());
          const period = dayObj ? (dayObj.Periods || []).find(p => p.Time === time) : null;

          if (period && period.Subject) {
            const isHighlighted = kw && (
              period.Subject.toLowerCase().includes(kw) ||
              (period.Teacher && period.Teacher.toLowerCase().includes(kw))
            );
            html += `
              <td style="${isHighlighted ? 'background-color: #dbeafe;' : ''}">
                <span class="subject-name">${this.escapeHtml(period.Subject)}</span>
                ${period.Teacher ? `<span class="teacher-name">${this.escapeHtml(period.Teacher)}</span>` : ''}
                ${period.Room ? `<span class="room-badge">${this.escapeHtml(period.Room)}</span>` : ''}
              </td>
            `;
          } else {
            html += `<td style="color: #cbd5e1;">-</td>`;
          }
        });
        html += `</tr>`;
      }
    });

    html += `</tbody>`;
    table.innerHTML = html;
  },

  downloadSchedulePDF() {
    if (!this.currentSchedule) {
      this.toast('Por favor selecciona un horario primero.', 'error');
      return;
    }
    const prevTitle = document.title;
    const studentName = (document.getElementById('sched-student-name')?.value || '').trim();
    const safeFile = `Horario_${this.currentSchedule.Grade}_${this.currentSchedule.Section}${studentName ? '_' + studentName : ''}`.replace(/\s+/g, '_');
    document.title = safeFile;
    window.print();
    setTimeout(() => { document.title = prevTitle; }, 1000);
  },

  exportScheduleIcs() {
    const sch = this.currentSchedule;
    if (!sch) return;

    const dayOffsets = { 'Lunes': 0, 'Martes': 1, 'Miércoles': 2, 'Jueves': 3, 'Viernes': 4 };
    const icsDayMap = { 'Lunes': 'MO', 'Martes': 'TU', 'Miércoles': 'WE', 'Jueves': 'TH', 'Viernes': 'FR' };

    // Anchor on next Monday
    const now = new Date();
    const diffToMon = (8 - now.getDay()) % 7 || 7;
    const nextMonday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Colegio Divina Providencia//Horario Semanal//ES'
    ];

    (sch.Days || []).forEach(d => {
      const offset = dayOffsets[d.Day];
      if (offset === undefined) return;
      const dateObj = new Date(nextMonday.getFullYear(), nextMonday.getMonth(), nextMonday.getDate() + offset);
      const ymd = `${dateObj.getFullYear()}${String(dateObj.getMonth() + 1).padStart(2, '0')}${String(dateObj.getDate()).padStart(2, '0')}`;

      (d.Periods || []).forEach((p, idx) => {
        if (!p.Subject || p.Subject.toUpperCase().includes('RECESO')) return;
        const times = (p.Time || '07:00 - 07:45').split('-').map(x => x.trim().replace(':', '') + '00');
        const startT = (times[0] || '070000').padEnd(6, '0').substring(0, 6);
        const endT = (times[1] || '074500').padEnd(6, '0').substring(0, 6);

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:${sch.Id}-${offset}-${idx}@colegiodivinaprovidencia.edu`);
        lines.push(`DTSTART:${ymd}T${startT}`);
        lines.push(`DTEND:${ymd}T${endT}`);
        lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${icsDayMap[d.Day]}`);
        lines.push(`SUMMARY:${p.Subject} (${sch.Grade} ${sch.Section})`);
        lines.push(`LOCATION:${p.Room || sch.Classroom || 'Colegio Divina Providencia'}`);
        lines.push(`DESCRIPTION:Docente: ${p.Teacher || 'Por asignar'}`);
        lines.push('END:VEVENT');
      });
    });

    lines.push('END:VCALENDAR');
    this.triggerDownloadFile(lines.join('\r\n'), `Horario_${sch.Grade}_${sch.Section}.ics`.replace(/\s+/g, '_'), 'text/calendar;charset=utf-8');
    this.toast('Horario semanal exportado (.ics) para tu calendario', 'success');
  },

  // ================= ENROLLMENTS =================
  async submitEnrollment(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-enrollment');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Procesando solicitud...';
    }

    const data = {
      StudentFirstName: document.getElementById('enr-student-first').value.trim(),
      StudentLastName: document.getElementById('enr-student-last').value.trim(),
      StudentDocId: document.getElementById('enr-student-doc').value.trim(),
      BirthDate: document.getElementById('enr-student-birth').value,
      Gender: document.getElementById('enr-student-gender').value,
      GradeApplying: document.getElementById('enr-student-grade').value,
      AcademicYear: '2026-2027',
      PreviousSchool: document.getElementById('enr-student-prev').value.trim(),
      ParentFirstName: document.getElementById('enr-parent-first').value.trim(),
      ParentLastName: document.getElementById('enr-parent-last').value.trim(),
      ParentDocId: document.getElementById('enr-parent-doc').value.trim(),
      ParentPhone: document.getElementById('enr-parent-phone').value.trim(),
      ParentEmail: document.getElementById('enr-parent-email').value.trim(),
      ParentAddress: document.getElementById('enr-parent-address').value.trim()
    };

    try {
      const res = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const json = await res.json();
      if (res.ok && json.success) {
        const record = json.data;
        const code = record.Code || record.code;
        this.lastEnrollment = record;

        document.getElementById('enrollment-form').reset();
        document.getElementById('track-code-input').value = code;
        this.checkEnrollmentStatus();

        document.getElementById('enr-success-body').innerHTML = `
          <div style="background: #eff6ff; border: 2px dashed #1e3a8a; border-radius: 10px; padding: 16px; text-align: center; margin-bottom: 16px;">
            <p style="font-size: 0.85rem; color: #1e40af; margin-bottom: 4px;">TU CÓDIGO ÚNICO DE REGISTRO ES:</p>
            <strong style="font-size: 1.55rem; color: #1e3a8a; letter-spacing: 1px;">${this.escapeHtml(code)}</strong>
          </div>
          <p style="font-size: 0.92rem; margin-bottom: 8px;"><strong>Aspirante:</strong> ${this.escapeHtml(data.StudentFirstName)} ${this.escapeHtml(data.StudentLastName)}</p>
          <p style="font-size: 0.92rem; margin-bottom: 8px;"><strong>Grado Solicitado:</strong> ${this.escapeHtml(data.GradeApplying)}</p>
          <p style="font-size: 0.92rem; margin-bottom: 12px;"><strong>Representante:</strong> ${this.escapeHtml(data.ParentFirstName)} ${this.escapeHtml(data.ParentLastName)}</p>
          <p style="font-size: 0.85rem; color: var(--text-muted);">Conserva este código para consultar el estado de revisión o imprime la planilla para presentarla en Secretaría junto a los recaudos.</p>
        `;
        this.openModal('modal-enrollment-success');
        this.toast('Pre-inscripción registrada correctamente', 'success');
      } else {
        this.toast(json.message || 'Error al enviar la solicitud.', 'error');
      }
    } catch (err) {
      this.toast('Error de conexión con el servidor local: ' + err.message, 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Enviar Solicitud de Pre-inscripción';
      }
    }
  },

  printLastEnrollment() {
    const e = this.lastEnrollment;
    if (!e) return;
    const win = window.open('', '_blank');
    win.document.write(`
      <!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
      <title>Planilla de Pre-inscripción - ${e.Code}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; padding: 34px; color: #0f172a; }
        .head { display: flex; align-items: center; gap: 16px; border-bottom: 3px solid #1e3a8a; padding-bottom: 14px; margin-bottom: 20px; }
        .head img { width: 64px; height: 64px; }
        .code { background: #eff6ff; border: 2px dashed #1e3a8a; padding: 12px; text-align: center; font-size: 1.35rem; font-weight: bold; color: #1e3a8a; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
        th, td { border: 1px solid #cbd5e1; padding: 9px 12px; text-align: left; font-size: 0.92rem; }
        th { background: #1e3a8a; color: #fff; }
        .sigs { display: flex; justify-content: space-around; margin-top: 64px; }
        .sig { border-top: 1px solid #334155; width: 220px; text-align: center; padding-top: 6px; font-size: 0.85rem; }
      </style></head><body>
        <div class="head"><img src="images/logo.svg"><div><h2 style="margin:0;color:#1e3a8a;">COLEGIO DIVINA PROVIDENCIA</h2><p style="margin:2px 0 0;">PLANILLA OFICIAL DE PRE-INSCRIPCIÓN • AÑO ESCOLAR 2026-2027</p></div></div>
        <div class="code">CÓDIGO DE SOLICITUD: ${this.escapeHtml(e.Code)}</div>
        <table>
          <tr><th colspan="2">DATOS DEL ASPIRANTE</th></tr>
          <tr><td><strong>Nombres y Apellidos:</strong></td><td>${this.escapeHtml(e.StudentFirstName)} ${this.escapeHtml(e.StudentLastName)}</td></tr>
          <tr><td><strong>Documento de Identidad:</strong></td><td>${this.escapeHtml(e.StudentDocId || 'Por consignar')}</td></tr>
          <tr><td><strong>Fecha de Nacimiento:</strong></td><td>${this.escapeHtml(e.BirthDate || '-')}</td></tr>
          <tr><td><strong>Grado Solicitado:</strong></td><td>${this.escapeHtml(e.GradeApplying)}</td></tr>
          <tr><td><strong>Plantel de Procedencia:</strong></td><td>${this.escapeHtml(e.PreviousSchool || '-')}</td></tr>
        </table>
        <table>
          <tr><th colspan="2">DATOS DEL REPRESENTANTE LEGAL</th></tr>
          <tr><td><strong>Nombre Completo:</strong></td><td>${this.escapeHtml(e.ParentFirstName)} ${this.escapeHtml(e.ParentLastName)}</td></tr>
          <tr><td><strong>Cédula:</strong></td><td>${this.escapeHtml(e.ParentDocId)}</td></tr>
          <tr><td><strong>Teléfono / Correo:</strong></td><td>${this.escapeHtml(e.ParentPhone)} / ${this.escapeHtml(e.ParentEmail)}</td></tr>
          <tr><td><strong>Estado Actual:</strong></td><td>${this.escapeHtml(e.Status)} (Registrado: ${e.SubmittedAt})</td></tr>
        </table>
        <div class="sigs"><div class="sig">Firma del Representante</div><div class="sig">Sello y Firma Secretaría</div></div>
        <script>window.onload = function() { window.print(); };</script>
      </body></html>
    `);
    win.document.close();
  },

  async checkEnrollmentStatus() {
    const input = document.getElementById('track-code-input');
    const box = document.getElementById('track-result-box');
    const code = (input.value || '').trim();

    if (!code) {
      this.toast('Por favor ingresa un código de registro.', 'error');
      return;
    }

    try {
      const res = await fetch('/api/enrollments/' + encodeURIComponent(code));
      if (res.ok) {
        const item = await res.json();
        this.lastEnrollment = item;
        box.style.display = 'block';
        box.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <strong style="color: var(--primary);">${this.escapeHtml(item.Code)}</strong>
            <span class="status-badge status-${(item.Status || 'Pendiente').replace(/\s+/g, '')}">${item.Status}</span>
          </div>
          <p style="font-size: 0.88rem; margin-bottom: 4px;"><strong>Aspirante:</strong> ${this.escapeHtml(item.StudentFirstName)} ${this.escapeHtml(item.StudentLastName)}</p>
          <p style="font-size: 0.84rem; margin-bottom: 4px;"><strong>Grado:</strong> ${this.escapeHtml(item.GradeApplying)}</p>
          <p style="font-size: 0.84rem; margin-bottom: 8px;"><strong>Fecha Registro:</strong> ${item.SubmittedAt}</p>
          ${item.AdminNotes ? `<div style="margin-bottom: 10px; padding: 8px 10px; background: #eff6ff; border-radius: 6px; font-size: 0.82rem; color: #1e40af;"><strong>Observación de Secretaría:</strong> ${this.escapeHtml(item.AdminNotes)}</div>` : ''}
          <button class="btn btn-secondary btn-sm" onclick="app.printLastEnrollment()">🖨️ Imprimir Planilla</button>
        `;
      } else {
        box.style.display = 'block';
        box.innerHTML = `<p style="color: #dc2626; font-size: 0.86rem;">No se encontró ningún registro con el código <strong>${this.escapeHtml(code)}</strong>.</p>`;
      }
    } catch (e) {
      this.toast('Error al consultar estado: ' + e.message, 'error');
    }
  },

  // ================= CONTACT INQUIRY =================
  async submitInquiry(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-inquiry');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Enviando mensaje...';
    }

    const payload = {
      FullName: document.getElementById('inq-fullname').value.trim(),
      Phone: document.getElementById('inq-phone').value.trim(),
      Email: document.getElementById('inq-email').value.trim(),
      Subject: document.getElementById('inq-subject').value.trim(),
      Message: document.getElementById('inq-message').value.trim()
    };

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (res.ok && json.success) {
        document.getElementById('contact-inquiry-form').reset();
        this.toast(json.message || 'Consulta enviada a Secretaría', 'success');
      } else {
        this.toast(json.message || 'No se pudo enviar la consulta', 'error');
      }
    } catch (err) {
      this.toast('Error de red: ' + err.message, 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Enviar Consulta al Colegio';
      }
    }
  },

  // ================= AUTHENTICATION =================
  async checkAuth() {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const json = await res.json();
        if (json.authenticated && json.user) {
          this.currentUser = json.user;
          this.updateNavForUser();
        } else {
          this.currentUser = null;
          this.updateNavForGuest();
        }
      }
    } catch {
      this.currentUser = null;
      this.updateNavForGuest();
    }
  },

  updateNavForUser() {
    const item = document.getElementById('auth-nav-item');
    if (!item || !this.currentUser) return;
    item.innerHTML = `
      <a href="javascript:void(0)" class="btn-admin-login" onclick="app.showTab('admin')" style="background: linear-gradient(135deg, #059669 0%, #10b981 100%);">
        ⚙️ Panel (${this.escapeHtml(this.currentUser.username)})
      </a>
    `;
  },

  updateNavForGuest() {
    const item = document.getElementById('auth-nav-item');
    if (!item) return;
    item.innerHTML = `
      <a href="javascript:void(0)" class="btn-admin-login" onclick="app.openLoginModal()">
        🔒 Acceso Personal
      </a>
    `;
  },

  openLoginModal() {
    const err = document.getElementById('login-error');
    if (err) err.style.display = 'none';
    this.openModal('modal-login');
  },

  async handleLogin(e) {
    e.preventDefault();
    const uname = document.getElementById('login-username').value.trim();
    const pass = document.getElementById('login-password').value;
    const errBox = document.getElementById('login-error');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: uname, password: pass })
      });

      const json = await res.json();
      if (res.ok && json.success) {
        this.currentUser = json.data;
        this.closeModal('modal-login');
        this.updateNavForUser();
        this.showTab('admin');
        this.toast('Sesión iniciada como ' + json.data.fullName, 'success');
      } else {
        errBox.textContent = json.message || 'Usuario o contraseña incorrectos.';
        errBox.style.display = 'block';
      }
    } catch (err) {
      errBox.textContent = 'Error de conexión: ' + err.message;
      errBox.style.display = 'block';
    }
  },

  async logout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch { }
    this.currentUser = null;
    this.updateNavForGuest();
    this.showTab('inicio');
    this.toast('Sesión cerrada de forma segura');
  },

  // ================= HELPERS =================
  openModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.add('active');
  },

  closeModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove('active');
  },

  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 3600);
  },

  triggerDownloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
};

document.addEventListener('DOMContentLoaded', () => {
  app.init();
});
