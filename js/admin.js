/**
 * Colegio Divina Providencia - Panel Administrativo Local Completo
 */

const adminApp = {
  currentSubview: 'dashboard',
  articles: [],
  events: [],
  documents: [],
  schedules: [],
  enrollments: [],
  inquiries: [],
  programs: [],
  staff: [],
  gallery: [],
  faqs: [],
  users: [],
  selectedEnrollment: null,

  async init() {
    if (!app.currentUser) return;

    const nameEl = document.getElementById('admin-user-fullname');
    if (nameEl) nameEl.textContent = app.currentUser.fullName || app.currentUser.username;

    const roleEl = document.getElementById('admin-user-role');
    if (roleEl) roleEl.textContent = 'Rol: ' + (app.currentUser.role || 'Usuario');

    const avatarEl = document.getElementById('admin-avatar-initials');
    if (avatarEl) {
      avatarEl.textContent = (app.currentUser.username || 'AD').substring(0, 2).toUpperCase();
    }

    const usersTab = document.getElementById('admin-users-tab-item');
    if (usersTab) {
      usersTab.style.display = (app.currentUser.role === 'admin') ? 'block' : 'none';
    }

    await this.loadStats();
    await this.loadDashboardEnrollments();
    this.displayLocalNetworkInfo();
  },

  switchTab(subview) {
    this.currentSubview = subview;
    document.querySelectorAll('.admin-subview').forEach(v => v.style.display = 'none');

    const target = document.getElementById('admin-view-' + subview);
    if (target) target.style.display = 'block';

    document.querySelectorAll('.admin-nav a').forEach(l => l.classList.remove('active'));
    const active = document.querySelector(`.admin-nav a[onclick*="'${subview}'"]`);
    if (active) active.classList.add('active');

    if (subview === 'dashboard') {
      this.loadStats();
      this.loadDashboardEnrollments();
    } else if (subview === 'noticias') {
      this.loadArticles();
    } else if (subview === 'eventos') {
      this.loadEvents();
    } else if (subview === 'documentos') {
      this.loadDocuments();
    } else if (subview === 'horarios') {
      this.loadSchedules();
    } else if (subview === 'inscripciones') {
      this.loadEnrollments();
    } else if (subview === 'consultas') {
      this.loadInquiries();
    } else if (subview === 'institucion') {
      this.loadSettingsForm();
    } else if (subview === 'mantenimiento') {
      this.loadStats();
      this.loadAuditLogs();
    } else if (subview === 'usuarios') {
      this.loadUsers();
    }
  },

  switchInstAdminSubtab(sub) {
    document.querySelectorAll('.admin-inst-subpanel').forEach(p => p.style.display = 'none');
    const panel = document.getElementById('admin-inst-panel-' + sub);
    if (panel) panel.style.display = 'block';

    ['general', 'programas', 'directorio', 'galeria', 'faqs'].forEach(k => {
      const btn = document.getElementById('admin-inst-btn-' + k);
      if (btn) btn.classList.toggle('active', k === sub);
    });

    if (sub === 'general') this.loadSettingsForm();
    if (sub === 'programas') this.loadPrograms();
    if (sub === 'directorio') this.loadStaff();
    if (sub === 'galeria') this.loadGallery();
    if (sub === 'faqs') this.loadFaqs();
  },

  // ================= DASHBOARD & STATS =================
  async loadStats() {
    try {
      const res = await fetch('/api/maintenance/stats');
      if (res.ok) {
        const s = await res.json();
        this.setText('stat-enrollments', s.totalEnrollments || 0);
        this.setText('stat-pending', s.pendingEnrollments || 0);
        this.setText('stat-schedules', s.totalSchedules || 0);
        this.setText('stat-articles', (s.totalArticles || 0) + (s.totalEvents || 0));
        this.setText('stat-inquiries', s.newInquiries || 0);
        this.setText('maint-db-size', s.databaseSizeFormatted || '0 KB');
        this.setText('maint-uploads-count', s.totalUploads || 0);
        this.setText('maint-backups-count', s.totalBackups || 0);

        const enrBadge = document.getElementById('admin-pending-badge');
        if (enrBadge) {
          enrBadge.textContent = s.pendingEnrollments || 0;
          enrBadge.style.display = (s.pendingEnrollments > 0) ? 'inline-block' : 'none';
        }
        const inqBadge = document.getElementById('admin-inquiries-badge');
        if (inqBadge) {
          inqBadge.textContent = s.newInquiries || 0;
          inqBadge.style.display = (s.newInquiries > 0) ? 'inline-block' : 'none';
        }
      }
    } catch { }
  },

  setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  },

  displayLocalNetworkInfo() {
    const box = document.getElementById('admin-local-network-url');
    if (!box) return;
    const host = window.location.host;
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocal) {
      box.innerHTML = `
        <strong>En esta computadora (Servidor Principal):</strong> http://${host}<br>
        <strong>Para computadoras secundarias y celulares en la red:</strong> Consulta la IP local mostrada en la ventana negra del servidor (ej. <code>http://192.168.1.X:5000</code>).
      `;
    } else {
      box.innerHTML = `
        <strong>URL Activa en Red Institucional:</strong> <span style="color: #2563eb; font-weight: bold;">http://${host}</span>
      `;
    }
  },

  async loadDashboardEnrollments() {
    try {
      const res = await fetch('/api/enrollments');
      if (res.ok) {
        this.enrollments = await res.json();
        const table = document.getElementById('admin-dashboard-enrollments-table');
        if (!table) return;
        const top = this.enrollments.slice(0, 6);
        if (top.length === 0) {
          table.innerHTML = '<tr><td style="text-align: center; color: #64748b; padding: 20px;">No hay solicitudes registradas aún.</td></tr>';
          return;
        }
        table.innerHTML = `
          <thead><tr><th>Código</th><th>Aspirante</th><th>Grado</th><th>Representante</th><th>Teléfono</th><th>Estado</th></tr></thead>
          <tbody>
            ${top.map(e => `
              <tr onclick="adminApp.viewEnrollment('${e.Id}')" style="cursor: pointer;">
                <td><strong>${app.escapeHtml(e.Code)}</strong></td>
                <td>${app.escapeHtml(e.StudentFirstName)} ${app.escapeHtml(e.StudentLastName)}</td>
                <td>${app.escapeHtml(e.GradeApplying)}</td>
                <td>${app.escapeHtml(e.ParentFirstName)} ${app.escapeHtml(e.ParentLastName)}</td>
                <td>${app.escapeHtml(e.ParentPhone)}</td>
                <td><span class="status-badge status-${(e.Status || 'Pendiente').replace(/\s+/g, '')}">${e.Status}</span></td>
              </tr>
            `).join('')}
          </tbody>
        `;
      }
    } catch { }
  },

  // ================= ARTICLES CRUD =================
  async loadArticles() {
    const res = await fetch('/api/articles');
    if (res.ok) {
      this.articles = await res.json();
      const table = document.getElementById('admin-articles-table');
      if (!table) return;
      table.innerHTML = this.articles.length === 0
        ? '<tr><td style="text-align:center;padding:24px;">No hay artículos registrados.</td></tr>'
        : `<thead><tr><th>Img</th><th>Título</th><th>Categoría</th><th>Fecha</th><th>Estado</th><th style="text-align:right;">Acciones</th></tr></thead>
           <tbody>${this.articles.map(a => `
             <tr>
               <td><img src="${a.ImageUrl || 'images/noticia1.svg'}" style="width:48px;height:32px;object-fit:cover;border-radius:4px;"></td>
               <td><strong>${app.escapeHtml(a.Title)}</strong></td>
               <td><span class="news-badge badge-inline badge-${(a.Category || 'noticia').toLowerCase()}">${app.formatCategoryName(a.Category)}</span></td>
               <td>${a.PublishedAt || '-'}</td>
               <td>${a.IsPublished ? '<span style="color:#16a34a;font-weight:600;">Publicado</span>' : '<span style="color:#94a3b8;">Borrador</span>'}</td>
               <td style="text-align:right;white-space:nowrap;">
                 <button class="btn-icon" onclick="adminApp.editArticle('${a.Id}')">✏️ Editar</button>
                 <button class="btn-icon btn-icon-danger" onclick="adminApp.deleteArticle('${a.Id}')">🗑️</button>
               </td>
             </tr>`).join('')}</tbody>`;
    }
  },

  openArticleModal(article = null) {
    document.getElementById('edit-art-id').value = article ? article.Id : '';
    document.getElementById('edit-art-title').value = article ? article.Title : '';
    document.getElementById('edit-art-category').value = article ? article.Category : 'noticia';
    document.getElementById('edit-art-summary').value = article ? article.Summary : '';
    document.getElementById('edit-art-content').value = article ? article.Content : '';
    document.getElementById('edit-art-date').value = article ? article.PublishedAt : new Date().toISOString().split('T')[0];
    document.getElementById('edit-art-published').checked = article ? article.IsPublished : true;
    document.getElementById('edit-art-featured').checked = article ? article.IsFeatured : false;
    document.getElementById('edit-art-image-url').value = article ? (article.ImageUrl || '') : '';
    document.getElementById('edit-art-file').value = '';

    const preview = document.getElementById('art-img-preview');
    const previewBox = document.getElementById('art-img-preview-box');
    if (article && article.ImageUrl) {
      preview.src = article.ImageUrl;
      previewBox.style.display = 'block';
    } else {
      previewBox.style.display = 'none';
    }

    this.setText('modal-article-form-title', article ? 'Editar Artículo' : 'Publicar Artículo');
    app.openModal('modal-edit-article');
  },

  editArticle(id) {
    const a = this.articles.find(x => x.Id === id);
    if (a) this.openArticleModal(a);
  },

  previewArticleImage(input) {
    if (input.files && input.files[0]) {
      const reader = new FileReader();
      reader.onload = (e) => {
        document.getElementById('art-img-preview').src = e.target.result;
        document.getElementById('art-img-preview-box').style.display = 'block';
        document.getElementById('edit-art-image-url').value = e.target.result;
      };
      reader.readAsDataURL(input.files[0]);
    }
  },

  async saveArticle(e) {
    e.preventDefault();
    const id = document.getElementById('edit-art-id').value;
    let imageUrl = document.getElementById('edit-art-image-url').value;

    if (imageUrl && imageUrl.startsWith('data:image')) {
      const up = await this.uploadBase64File(imageUrl, 'articulo.png');
      if (!up) return;
      imageUrl = up.url;
    }

    const payload = {
      Title: document.getElementById('edit-art-title').value.trim(),
      Category: document.getElementById('edit-art-category').value,
      Summary: document.getElementById('edit-art-summary').value.trim(),
      Content: document.getElementById('edit-art-content').value.trim(),
      ImageUrl: imageUrl || 'images/noticia1.svg',
      PublishedAt: document.getElementById('edit-art-date').value,
      IsPublished: document.getElementById('edit-art-published').checked,
      IsFeatured: document.getElementById('edit-art-featured').checked
    };

    const res = await fetch(id ? '/api/articles/' + id : '/api/articles', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (res.ok && json.success) {
      app.closeModal('modal-edit-article');
      app.toast('Artículo guardado correctamente', 'success');
      await this.loadArticles();
      await app.loadArticles();
    } else {
      app.toast(json.message || 'Error guardando artículo', 'error');
    }
  },

  async deleteArticle(id) {
    if (!confirm('¿Eliminar este artículo?')) return;
    const res = await fetch('/api/articles/' + id, { method: 'DELETE' });
    if (res.ok) {
      app.toast('Artículo eliminado', 'success');
      await this.loadArticles();
      await app.loadArticles();
    }
  },

  // ================= EVENTS CRUD =================
  async loadEvents() {
    const res = await fetch('/api/events');
    if (res.ok) {
      this.events = await res.json();
      const table = document.getElementById('admin-events-table');
      if (!table) return;
      table.innerHTML = this.events.length === 0
        ? '<tr><td style="text-align:center;padding:24px;">No hay eventos en el calendario.</td></tr>'
        : `<thead><tr><th>Fecha</th><th>Evento</th><th>Categoría</th><th>Horario</th><th>Lugar</th><th style="text-align:right;">Acciones</th></tr></thead>
           <tbody>${this.events.map(ev => `
             <tr>
               <td style="white-space:nowrap;"><strong>${ev.Date}</strong></td>
               <td>${app.escapeHtml(ev.Title)}</td>
               <td><span class="news-badge badge-inline badge-${(ev.Category || 'evento').toLowerCase()}">${app.formatCategoryName(ev.Category)}</span></td>
               <td><small>${app.escapeHtml(ev.Time || '-')}</small></td>
               <td><small>${app.escapeHtml(ev.Location || '-')}</small></td>
               <td style="text-align:right;white-space:nowrap;">
                 <button class="btn-icon" onclick="adminApp.editEvent('${ev.Id}')">✏️</button>
                 <button class="btn-icon btn-icon-danger" onclick="adminApp.deleteEvent('${ev.Id}')">🗑️</button>
               </td>
             </tr>`).join('')}</tbody>`;
    }
  },

  openEventModal(ev = null) {
    document.getElementById('edit-evt-id').value = ev ? ev.Id : '';
    document.getElementById('edit-evt-title').value = ev ? ev.Title : '';
    document.getElementById('edit-evt-date').value = ev ? ev.Date : new Date().toISOString().split('T')[0];
    document.getElementById('edit-evt-time').value = ev ? (ev.Time || '') : '08:00 a.m. - 11:00 a.m.';
    document.getElementById('edit-evt-category').value = ev ? (ev.Category || 'academico') : 'academico';
    document.getElementById('edit-evt-audience').value = ev ? (ev.Audience || 'Toda la comunidad') : 'Toda la comunidad';
    document.getElementById('edit-evt-location').value = ev ? (ev.Location || '') : '';
    document.getElementById('edit-evt-description').value = ev ? (ev.Description || '') : '';
    document.getElementById('edit-evt-highlighted').checked = ev ? !!ev.IsHighlighted : false;
    this.setText('modal-event-form-title', ev ? 'Editar Evento Escolar' : 'Registrar Evento Escolar');
    app.openModal('modal-edit-event');
  },

  editEvent(id) {
    const ev = this.events.find(x => x.Id === id);
    if (ev) this.openEventModal(ev);
  },

  async saveEvent(e) {
    e.preventDefault();
    const id = document.getElementById('edit-evt-id').value;
    const payload = {
      Title: document.getElementById('edit-evt-title').value.trim(),
      Date: document.getElementById('edit-evt-date').value,
      Time: document.getElementById('edit-evt-time').value.trim(),
      Category: document.getElementById('edit-evt-category').value,
      Audience: document.getElementById('edit-evt-audience').value.trim(),
      Location: document.getElementById('edit-evt-location').value.trim(),
      Description: document.getElementById('edit-evt-description').value.trim(),
      IsHighlighted: document.getElementById('edit-evt-highlighted').checked
    };

    const res = await fetch(id ? '/api/events/' + id : '/api/events', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (res.ok && json.success) {
      app.closeModal('modal-edit-event');
      app.toast('Evento guardado en el calendario', 'success');
      await this.loadEvents();
      await app.loadEvents();
    } else {
      app.toast(json.message || 'Error guardando evento', 'error');
    }
  },

  async deleteEvent(id) {
    if (!confirm('¿Eliminar este evento del calendario?')) return;
    const res = await fetch('/api/events/' + id, { method: 'DELETE' });
    if (res.ok) {
      app.toast('Evento eliminado', 'success');
      await this.loadEvents();
      await app.loadEvents();
    }
  },

  // ================= DOCUMENTS & CIRCULARS CRUD =================
  async loadDocuments() {
    const res = await fetch('/api/documents');
    if (res.ok) {
      this.documents = await res.json();
      const table = document.getElementById('admin-documents-table');
      if (!table) return;
      table.innerHTML = this.documents.length === 0
        ? '<tr><td style="text-align:center;padding:24px;">No hay circulares o documentos publicados.</td></tr>'
        : `<thead><tr><th>Título</th><th>Tipo</th><th>Nivel</th><th>Fecha</th><th>Formato</th><th style="text-align:right;">Acciones</th></tr></thead>
           <tbody>${this.documents.map(d => `
             <tr>
               <td><strong>${app.escapeHtml(d.Title)}</strong></td>
               <td><span class="section-tag" style="margin:0;">${app.escapeHtml((d.Category || '').toUpperCase())}</span></td>
               <td><span class="room-badge">${app.escapeHtml(d.TargetLevel || 'Todos')}</span></td>
               <td>${d.PublishedAt || '-'}</td>
               <td><small>${d.FileUrl ? 'Archivo Adjunto' : 'Circular Imprimible'}</small></td>
               <td style="text-align:right;white-space:nowrap;">
                 <button class="btn-icon" onclick="adminApp.editDocument('${d.Id}')">✏️</button>
                 <button class="btn-icon btn-icon-danger" onclick="adminApp.deleteDocument('${d.Id}')">🗑️</button>
               </td>
             </tr>`).join('')}</tbody>`;
    }
  },

  openDocumentModal(doc = null) {
    document.getElementById('edit-doc-id').value = doc ? doc.Id : '';
    document.getElementById('edit-doc-title').value = doc ? doc.Title : '';
    document.getElementById('edit-doc-category').value = doc ? (doc.Category || 'circular') : 'circular';
    document.getElementById('edit-doc-level').value = doc ? (doc.TargetLevel || 'Todos') : 'Todos';
    document.getElementById('edit-doc-desc').value = doc ? (doc.Description || '') : '';
    document.getElementById('edit-doc-content').value = doc ? (doc.Content || '') : '';
    document.getElementById('edit-doc-file-url').value = doc ? (doc.FileUrl || '') : '';
    document.getElementById('edit-doc-file-name').value = doc ? (doc.FileName || '') : '';
    document.getElementById('edit-doc-file').value = '';
    this.setText('edit-doc-current-file', (doc && doc.FileUrl) ? 'Adjunto actual: ' + (doc.FileName || doc.FileUrl) : '');
    this.setText('modal-doc-form-title', doc ? 'Editar Documento' : 'Publicar Circular o Documento');
    app.openModal('modal-edit-document');
  },

  editDocument(id) {
    const d = this.documents.find(x => x.Id === id);
    if (d) this.openDocumentModal(d);
  },

  handleDocFileSelect(input) {
    if (input.files && input.files[0]) {
      const f = input.files[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        document.getElementById('edit-doc-file-url').value = e.target.result;
        document.getElementById('edit-doc-file-name').value = f.name;
        this.setText('edit-doc-current-file', 'Listo para subir: ' + f.name);
      };
      reader.readAsDataURL(f);
    }
  },

  async saveDocument(e) {
    e.preventDefault();
    const id = document.getElementById('edit-doc-id').value;
    let fileUrl = document.getElementById('edit-doc-file-url').value;
    let fileName = document.getElementById('edit-doc-file-name').value;

    if (fileUrl && fileUrl.startsWith('data:')) {
      const up = await this.uploadBase64File(fileUrl, fileName || 'documento.pdf');
      if (!up) return;
      fileUrl = up.url;
      fileName = up.filename;
    }

    const payload = {
      Title: document.getElementById('edit-doc-title').value.trim(),
      Category: document.getElementById('edit-doc-category').value,
      TargetLevel: document.getElementById('edit-doc-level').value,
      Description: document.getElementById('edit-doc-desc').value.trim(),
      Content: document.getElementById('edit-doc-content').value.trim(),
      FileUrl: fileUrl,
      FileName: fileName
    };

    const res = await fetch(id ? '/api/documents/' + id : '/api/documents', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (res.ok && json.success) {
      app.closeModal('modal-edit-document');
      app.toast('Documento publicado', 'success');
      await this.loadDocuments();
      await app.loadDocuments();
    } else {
      app.toast(json.message || 'Error guardando documento', 'error');
    }
  },

  async deleteDocument(id) {
    if (!confirm('¿Eliminar este documento o circular?')) return;
    const res = await fetch('/api/documents/' + id, { method: 'DELETE' });
    if (res.ok) {
      app.toast('Documento eliminado', 'success');
      await this.loadDocuments();
      await app.loadDocuments();
    }
  },

  // ================= SCHEDULES CRUD + CLONE + DYNAMIC BLOCKS =================
  async loadSchedules() {
    const res = await fetch('/api/schedules');
    if (res.ok) {
      this.schedules = await res.json();
      const table = document.getElementById('admin-schedules-table');
      if (!table) return;
      table.innerHTML = this.schedules.length === 0
        ? '<tr><td style="text-align:center;padding:24px;">No hay horarios registrados.</td></tr>'
        : `<thead><tr><th>Nivel</th><th>Grado / Año</th><th>Sección</th><th>Turno</th><th>Aula</th><th>Coordinador</th><th style="text-align:right;">Acciones</th></tr></thead>
           <tbody>${this.schedules.map(s => `
             <tr>
               <td><span class="section-tag" style="margin:0;">${s.Level || 'N/A'}</span></td>
               <td><strong>${app.escapeHtml(s.Grade)}</strong></td>
               <td><span class="room-badge">${s.Section}</span></td>
               <td>${s.Shift || 'Mañana'}</td>
               <td>${app.escapeHtml(s.Classroom || '-')}</td>
               <td>${app.escapeHtml(s.Coordinator || '-')}</td>
               <td style="text-align:right;white-space:nowrap;">
                 <button class="btn-icon" onclick="adminApp.previewScheduleInPortal('${s.Id}')" title="Ver en portal">👁️ Ver</button>
                 <button class="btn-icon" onclick="adminApp.editSchedule('${s.Id}')" title="Editar">✏️ Editar</button>
                 <button class="btn-icon" onclick="adminApp.duplicateSchedule('${s.Id}')" title="Duplicar a otra sección">📋 Duplicar</button>
                 <button class="btn-icon btn-icon-danger" onclick="adminApp.deleteSchedule('${s.Id}')">🗑️</button>
               </td>
             </tr>`).join('')}</tbody>`;
    }
  },

  previewScheduleInPortal(id) {
    const s = this.schedules.find(x => x.Id === id);
    if (s) {
      app.renderSchedule(s);
      app.showTab('horarios');
    }
  },

  async duplicateSchedule(id) {
    const src = this.schedules.find(s => s.Id === id);
    if (!src) return;
    const newSec = prompt(`Duplicar horario de "${src.Grade}" hacia nueva Sección (ej: B, C):`, src.Section === 'A' ? 'B' : 'C');
    if (!newSec || !newSec.trim()) return;

    const copy = JSON.parse(JSON.stringify(src));
    delete copy.Id;
    copy.Section = newSec.trim().toUpperCase();

    const res = await fetch('/api/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(copy)
    });
    const json = await res.json();
    if (res.ok && json.success) {
      app.toast(`Horario duplicado para ${copy.Grade} Sección ${copy.Section}`, 'success');
      await this.loadSchedules();
      await app.loadSchedules();
    } else {
      app.toast(json.message || 'No se pudo duplicar', 'error');
    }
  },

  openScheduleModal(sch = null) {
    document.getElementById('edit-sched-id').value = sch ? sch.Id : '';
    document.getElementById('edit-sched-level').value = sch ? sch.Level : 'Bachillerato';
    document.getElementById('edit-sched-grade').value = sch ? sch.Grade : '';
    document.getElementById('edit-sched-section').value = sch ? sch.Section : 'A';
    document.getElementById('edit-sched-shift').value = sch ? sch.Shift : 'Mañana';
    document.getElementById('edit-sched-classroom').value = sch ? (sch.Classroom || '') : '';
    document.getElementById('edit-sched-coordinator').value = sch ? (sch.Coordinator || '') : '';
    this.renderDayEditors(sch ? sch.Days : null);
    this.setText('modal-sched-form-title', sch ? 'Editar Horario Académico' : 'Crear Nuevo Horario');
    app.openModal('modal-edit-schedule');
  },

  editSchedule(id) {
    const sch = this.schedules.find(s => s.Id === id);
    if (sch) this.openScheduleModal(sch);
  },

  renderDayEditors(existingDays) {
    const wrap = document.getElementById('schedule-builder-days-wrap');
    if (!wrap) return;

    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const defaultTimes = ['07:00 - 07:45', '07:45 - 08:30', '08:30 - 09:15', '09:15 - 09:45', '09:45 - 10:30', '10:30 - 11:15', '11:15 - 12:00'];

    wrap.innerHTML = days.map((dayName, dIdx) => {
      const dayData = (existingDays || []).find(d => d.Day && d.Day.toLowerCase() === dayName.toLowerCase());
      const periods = dayData ? dayData.Periods : defaultTimes.map(t => ({
        Time: t, Subject: t.includes('09:15') ? 'RECESO' : '', Teacher: '', Room: ''
      }));

      return `
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 8px; padding: 14px; margin-bottom: 14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h5 style="color: var(--primary); font-size: 0.98rem;">📅 ${dayName}</h5>
            <button type="button" class="btn btn-secondary btn-sm" onclick="adminApp.addPeriodRow(${dIdx})">➕ Bloque</button>
          </div>
          <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem;" id="day-table-${dIdx}">
            <thead>
              <tr style="text-align: left; color: #475569;">
                <th style="padding: 4px; width: 135px;">Horario</th>
                <th style="padding: 4px;">Materia</th>
                <th style="padding: 4px;">Profesor(a)</th>
                <th style="padding: 4px; width: 110px;">Aula</th>
                <th style="padding: 4px; width: 36px;"></th>
              </tr>
            </thead>
            <tbody>
              ${periods.map(p => this.createPeriodRowHtml(p)).join('')}
            </tbody>
          </table>
        </div>
      `;
    }).join('');
  },

  createPeriodRowHtml(p = { Time: '', Subject: '', Teacher: '', Room: '' }) {
    return `
      <tr>
        <td style="padding: 4px;"><input type="text" class="form-control" style="padding: 5px 8px; font-size: 0.82rem;" value="${app.escapeHtml(p.Time)}" placeholder="07:00 - 07:45" data-field="Time"></td>
        <td style="padding: 4px;"><input type="text" class="form-control" style="padding: 5px 8px; font-size: 0.82rem;" value="${app.escapeHtml(p.Subject)}" placeholder="Materia" data-field="Subject"></td>
        <td style="padding: 4px;"><input type="text" class="form-control" style="padding: 5px 8px; font-size: 0.82rem;" value="${app.escapeHtml(p.Teacher)}" placeholder="Docente" data-field="Teacher"></td>
        <td style="padding: 4px;"><input type="text" class="form-control" style="padding: 5px 8px; font-size: 0.82rem;" value="${app.escapeHtml(p.Room)}" placeholder="Aula" data-field="Room"></td>
        <td style="padding: 4px; text-align:center;"><button type="button" class="btn-icon btn-icon-danger" onclick="this.closest('tr').remove()" title="Quitar bloque">×</button></td>
      </tr>
    `;
  },

  addPeriodRow(dayIdx) {
    const tbody = document.querySelector(`#day-table-${dayIdx} tbody`);
    if (tbody) tbody.insertAdjacentHTML('beforeend', this.createPeriodRowHtml());
  },

  async saveSchedule(e) {
    e.preventDefault();
    const id = document.getElementById('edit-sched-id').value;
    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
    const collectedDays = [];

    days.forEach((dayName, dIdx) => {
      const table = document.getElementById('day-table-' + dIdx);
      if (!table) return;
      const dayObj = { Day: dayName, Periods: [] };
      table.querySelectorAll('tbody tr').forEach(row => {
        const time = row.querySelector('[data-field="Time"]').value.trim();
        const subject = row.querySelector('[data-field="Subject"]').value.trim();
        const teacher = row.querySelector('[data-field="Teacher"]').value.trim();
        const room = row.querySelector('[data-field="Room"]').value.trim();
        if (time || subject) {
          dayObj.Periods.push({ Time: time, Subject: subject, Teacher: teacher, Room: room });
        }
      });
      collectedDays.push(dayObj);
    });

    const payload = {
      Level: document.getElementById('edit-sched-level').value,
      Grade: document.getElementById('edit-sched-grade').value.trim(),
      Section: document.getElementById('edit-sched-section').value,
      Shift: document.getElementById('edit-sched-shift').value,
      Classroom: document.getElementById('edit-sched-classroom').value.trim(),
      Coordinator: document.getElementById('edit-sched-coordinator').value.trim(),
      SchoolYear: '2026-2027',
      Days: collectedDays
    };

    const res = await fetch(id ? '/api/schedules/' + id : '/api/schedules', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (res.ok && json.success) {
      app.closeModal('modal-edit-schedule');
      app.toast('Horario guardado correctamente', 'success');
      await this.loadSchedules();
      await app.loadSchedules();
    } else {
      app.toast(json.message || 'Error guardando horario', 'error');
    }
  },

  async deleteSchedule(id) {
    if (!confirm('¿Eliminar este horario?')) return;
    const res = await fetch('/api/schedules/' + id, { method: 'DELETE' });
    if (res.ok) {
      app.toast('Horario eliminado', 'success');
      await this.loadSchedules();
      await app.loadSchedules();
    }
  },

  // ================= ENROLLMENTS =================
  async loadEnrollments() {
    const res = await fetch('/api/enrollments');
    if (res.ok) {
      this.enrollments = await res.json();
      const table = document.getElementById('admin-enrollments-table');
      if (!table) return;
      const filterStatus = document.getElementById('admin-filter-enr-status').value;
      const list = filterStatus ? this.enrollments.filter(e => e.Status === filterStatus) : this.enrollments;

      table.innerHTML = list.length === 0
        ? '<tr><td style="text-align:center;padding:24px;">No hay solicitudes con este filtro.</td></tr>'
        : `<thead><tr><th>Código</th><th>Aspirante</th><th>Grado</th><th>Representante</th><th>Teléfono</th><th>Fecha</th><th>Estado</th><th style="text-align:right;">Acciones</th></tr></thead>
           <tbody>${list.map(e => `
             <tr>
               <td><strong>${app.escapeHtml(e.Code)}</strong></td>
               <td>${app.escapeHtml(e.StudentFirstName)} ${app.escapeHtml(e.StudentLastName)}</td>
               <td>${app.escapeHtml(e.GradeApplying)}</td>
               <td>${app.escapeHtml(e.ParentFirstName)} ${app.escapeHtml(e.ParentLastName)}</td>
               <td>${app.escapeHtml(e.ParentPhone)}</td>
               <td><small>${e.SubmittedAt}</small></td>
               <td><span class="status-badge status-${(e.Status || 'Pendiente').replace(/\s+/g, '')}">${e.Status}</span></td>
               <td style="text-align:right;white-space:nowrap;">
                 <button class="btn-icon" onclick="adminApp.viewEnrollment('${e.Id}')">👁️ Ficha</button>
                 <button class="btn-icon btn-icon-danger" onclick="adminApp.deleteEnrollment('${e.Id}')">🗑️</button>
               </td>
             </tr>`).join('')}</tbody>`;
    }
  },

  viewEnrollment(id) {
    const enr = this.enrollments.find(e => e.Id === id || e.Code === id);
    if (!enr) return;
    this.selectedEnrollment = enr;
    const box = document.getElementById('detail-enrollment-content');
    if (!box) return;

    box.innerHTML = `
      <div style="background: #eff6ff; padding: 14px; border-radius: 8px; border: 1px solid #bfdbfe; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; gap:10px; flex-wrap:wrap;">
        <div>
          <h4 style="color: var(--primary);">${app.escapeHtml(enr.Code)}</h4>
          <small style="color: #1e40af;">Registrado: ${enr.SubmittedAt}</small>
        </div>
        <select class="form-select" style="width:auto;font-weight:bold;" onchange="adminApp.updateEnrollmentStatus('${enr.Id}', this.value)">
          <option value="Pendiente" ${enr.Status === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
          <option value="En Revisión" ${enr.Status === 'En Revisión' ? 'selected' : ''}>En Revisión</option>
          <option value="Aprobado" ${enr.Status === 'Aprobado' ? 'selected' : ''}>Aprobado</option>
          <option value="Rechazado" ${enr.Status === 'Rechazado' ? 'selected' : ''}>Rechazado</option>
        </select>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; font-size:0.9rem;">
        <div style="padding:12px;border:1px solid var(--border);border-radius:6px;">
          <h5 style="color:var(--secondary);margin-bottom:8px;">Aspirante</h5>
          <p><strong>Nombre:</strong> ${app.escapeHtml(enr.StudentFirstName)} ${app.escapeHtml(enr.StudentLastName)}</p>
          <p><strong>Documento:</strong> ${app.escapeHtml(enr.StudentDocId || 'Por consignar')}</p>
          <p><strong>Nacimiento:</strong> ${enr.BirthDate || '-'}</p>
          <p><strong>Grado:</strong> ${app.escapeHtml(enr.GradeApplying)}</p>
          <p><strong>Procedencia:</strong> ${app.escapeHtml(enr.PreviousSchool || '-')}</p>
        </div>
        <div style="padding:12px;border:1px solid var(--border);border-radius:6px;">
          <h5 style="color:var(--secondary);margin-bottom:8px;">Representante</h5>
          <p><strong>Nombre:</strong> ${app.escapeHtml(enr.ParentFirstName)} ${app.escapeHtml(enr.ParentLastName)}</p>
          <p><strong>Cédula:</strong> ${app.escapeHtml(enr.ParentDocId)}</p>
          <p><strong>Teléfono:</strong> ${app.escapeHtml(enr.ParentPhone)}</p>
          <p><strong>Correo:</strong> ${app.escapeHtml(enr.ParentEmail)}</p>
          <p><strong>Dirección:</strong> ${app.escapeHtml(enr.ParentAddress || '-')}</p>
        </div>
      </div>
      <div class="form-group">
        <label>Observaciones de Secretaría</label>
        <textarea id="enr-admin-notes" class="form-control" rows="2">${app.escapeHtml(enr.AdminNotes || '')}</textarea>
        <button class="btn btn-secondary btn-sm" onclick="adminApp.saveEnrollmentNotes('${enr.Id}')" style="margin-top:8px;align-self:flex-start;">Guardar Nota</button>
      </div>
    `;
    app.openModal('modal-detail-enrollment');
  },

  async updateEnrollmentStatus(id, newStatus) {
    const res = await fetch('/api/enrollments/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Status: newStatus })
    });
    if (res.ok) {
      app.toast('Estado actualizado a ' + newStatus, 'success');
      await this.loadEnrollments();
      await this.loadStats();
    }
  },

  async saveEnrollmentNotes(id) {
    const notes = document.getElementById('enr-admin-notes').value.trim();
    const res = await fetch('/api/enrollments/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ AdminNotes: notes })
    });
    if (res.ok) {
      app.toast('Nota guardada', 'success');
      await this.loadEnrollments();
    }
  },

  async deleteEnrollment(id) {
    if (!confirm('¿Eliminar este registro de pre-inscripción?')) return;
    const res = await fetch('/api/enrollments/' + id, { method: 'DELETE' });
    if (res.ok) {
      app.toast('Registro eliminado', 'success');
      await this.loadEnrollments();
      await this.loadStats();
    }
  },

  printEnrollmentReceipt() {
    if (!this.selectedEnrollment) return;
    app.lastEnrollment = this.selectedEnrollment;
    app.printLastEnrollment();
  },

  // ================= INQUIRIES INBOX =================
  async loadInquiries() {
    const res = await fetch('/api/inquiries');
    if (res.ok) {
      this.inquiries = await res.json();
      const table = document.getElementById('admin-inquiries-table');
      if (!table) return;
      table.innerHTML = this.inquiries.length === 0
        ? '<tr><td style="text-align:center;padding:24px;">No hay mensajes de contacto aún.</td></tr>'
        : `<thead><tr><th>Fecha</th><th>Remitente</th><th>Contacto</th><th>Asunto y Mensaje</th><th>Estado</th><th style="text-align:right;">Acciones</th></tr></thead>
           <tbody>${this.inquiries.map(i => `
             <tr>
               <td><small>${i.SubmittedAt}</small></td>
               <td><strong>${app.escapeHtml(i.FullName)}</strong></td>
               <td><small>${app.escapeHtml(i.Phone)}<br>${app.escapeHtml(i.Email || '')}</small></td>
               <td><strong>${app.escapeHtml(i.Subject)}</strong><br><small style="color:#475569;">${app.escapeHtml(i.Message)}</small></td>
               <td><span class="status-badge status-${i.Status}">${i.Status}</span></td>
               <td style="text-align:right;white-space:nowrap;">
                 ${i.Status === 'Nuevo' ? `<button class="btn-icon" onclick="adminApp.markInquiryHandled('${i.Id}')">✔ Atendido</button>` : ''}
                 <button class="btn-icon btn-icon-danger" onclick="adminApp.deleteInquiry('${i.Id}')">🗑️</button>
               </td>
             </tr>`).join('')}</tbody>`;
    }
  },

  async markInquiryHandled(id) {
    const res = await fetch('/api/inquiries/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Status: 'Atendido' })
    });
    if (res.ok) {
      app.toast('Consulta marcada como atendida', 'success');
      await this.loadInquiries();
      await this.loadStats();
    }
  },

  async deleteInquiry(id) {
    if (!confirm('¿Eliminar esta consulta?')) return;
    const res = await fetch('/api/inquiries/' + id, { method: 'DELETE' });
    if (res.ok) {
      await this.loadInquiries();
      await this.loadStats();
    }
  },

  // ================= SETTINGS FORM =================
  async loadSettingsForm() {
    const res = await fetch('/api/settings');
    if (res.ok) {
      const s = await res.json();
      document.getElementById('setting-alert-enabled').value = s.AlertBannerEnabled ? 'true' : 'false';
      document.getElementById('setting-alert-text').value = s.AlertBannerText || '';
      document.getElementById('setting-welcome-title').value = s.WelcomeTitle || '';
      document.getElementById('setting-welcome-text').value = s.WelcomeText || '';
      document.getElementById('setting-school-name').value = s.SchoolName || '';
      document.getElementById('setting-slogan').value = s.Slogan || '';
      document.getElementById('setting-principal').value = s.PrincipalName || '';
      document.getElementById('setting-enrollment-open').value = s.EnrollmentOpen ? 'true' : 'false';
      document.getElementById('setting-enrollment-notice').value = s.EnrollmentNotice || '';
      document.getElementById('setting-stat-years').value = s.YearsTradition || '';
      document.getElementById('setting-stat-students').value = s.StudentCountStat || '';
      document.getElementById('setting-stat-teachers').value = s.TeacherCountStat || '';
      document.getElementById('setting-stat-levels').value = s.AcademicLevelsStat || '';
      document.getElementById('setting-mission').value = s.Mission || '';
      document.getElementById('setting-vision').value = s.Vision || '';
      document.getElementById('setting-history').value = s.History || '';
      document.getElementById('setting-pastoral-title').value = s.PastoralTitle || '';
      document.getElementById('setting-pastoral-text').value = s.PastoralText || '';
      document.getElementById('setting-values').value = s.Values || '';
      document.getElementById('setting-address').value = s.Address || '';
      document.getElementById('setting-phone').value = s.Phone || '';
      document.getElementById('setting-email').value = s.Email || '';
      document.getElementById('setting-hours').value = s.OfficeHours || '';
      document.getElementById('setting-instagram').value = s.SocialInstagram || '';
      document.getElementById('setting-whatsapp').value = s.SocialWhatsapp || '';
    }
  },

  async saveSettings(e) {
    e.preventDefault();
    const payload = {
      AlertBannerEnabled: document.getElementById('setting-alert-enabled').value === 'true',
      AlertBannerText: document.getElementById('setting-alert-text').value.trim(),
      WelcomeTitle: document.getElementById('setting-welcome-title').value.trim(),
      WelcomeText: document.getElementById('setting-welcome-text').value.trim(),
      SchoolName: document.getElementById('setting-school-name').value.trim(),
      Slogan: document.getElementById('setting-slogan').value.trim(),
      PrincipalName: document.getElementById('setting-principal').value.trim(),
      EnrollmentOpen: document.getElementById('setting-enrollment-open').value === 'true',
      EnrollmentNotice: document.getElementById('setting-enrollment-notice').value.trim(),
      YearsTradition: document.getElementById('setting-stat-years').value.trim(),
      StudentCountStat: document.getElementById('setting-stat-students').value.trim(),
      TeacherCountStat: document.getElementById('setting-stat-teachers').value.trim(),
      AcademicLevelsStat: document.getElementById('setting-stat-levels').value.trim(),
      Mission: document.getElementById('setting-mission').value.trim(),
      Vision: document.getElementById('setting-vision').value.trim(),
      History: document.getElementById('setting-history').value.trim(),
      PastoralTitle: document.getElementById('setting-pastoral-title').value.trim(),
      PastoralText: document.getElementById('setting-pastoral-text').value.trim(),
      Values: document.getElementById('setting-values').value.trim(),
      Address: document.getElementById('setting-address').value.trim(),
      Phone: document.getElementById('setting-phone').value.trim(),
      Email: document.getElementById('setting-email').value.trim(),
      OfficeHours: document.getElementById('setting-hours').value.trim(),
      SocialInstagram: document.getElementById('setting-instagram').value.trim(),
      SocialWhatsapp: document.getElementById('setting-whatsapp').value.trim()
    };

    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (res.ok && json.success) {
      app.toast('Configuración institucional guardada', 'success');
      await app.loadSettings();
    } else {
      app.toast(json.message || 'Error guardando configuración', 'error');
    }
  },

  // ================= PROGRAMS / STAFF / GALLERY / FAQS =================
  async loadPrograms() {
    const res = await fetch('/api/programs');
    if (res.ok) {
      this.programs = await res.json();
      const box = document.getElementById('admin-programs-list');
      if (!box) return;
      box.innerHTML = this.programs.map(p => `
        <form onsubmit="adminApp.saveProgram(event, '${p.Id}')" style="background:#fff;padding:20px;border-radius:10px;border:1px solid var(--border);margin-bottom:16px;">
          <h4 style="color:var(--primary);margin-bottom:12px;">🎓 ${app.escapeHtml(p.Name)}</h4>
          <div class="form-grid-2">
            <div class="form-group"><label>Nombre</label><input type="text" id="prog-name-${p.Id}" class="form-control" value="${app.escapeHtml(p.Name)}"></div>
            <div class="form-group"><label>Etiqueta / Grados</label><input type="text" id="prog-badge-${p.Id}" class="form-control" value="${app.escapeHtml(p.Badge)}"></div>
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label>Rango Edad</label><input type="text" id="prog-age-${p.Id}" class="form-control" value="${app.escapeHtml(p.AgeRange)}"></div>
            <div class="form-group"><label>Jornada</label><input type="text" id="prog-shift-${p.Id}" class="form-control" value="${app.escapeHtml(p.ShiftHours)}"></div>
          </div>
          <div class="form-group" style="margin-bottom:10px;"><label>Resumen</label><textarea id="prog-sum-${p.Id}" class="form-control" rows="2">${app.escapeHtml(p.Summary)}</textarea></div>
          <div class="form-group" style="margin-bottom:12px;"><label>Características (una por línea)</label><textarea id="prog-high-${p.Id}" class="form-control" rows="3">${app.escapeHtml(p.Highlights)}</textarea></div>
          <button type="submit" class="btn btn-blue btn-sm">Guardar Nivel</button>
        </form>
      `).join('');
    }
  },

  async saveProgram(e, id) {
    e.preventDefault();
    const payload = {
      Name: document.getElementById(`prog-name-${id}`).value.trim(),
      Badge: document.getElementById(`prog-badge-${id}`).value.trim(),
      AgeRange: document.getElementById(`prog-age-${id}`).value.trim(),
      ShiftHours: document.getElementById(`prog-shift-${id}`).value.trim(),
      Summary: document.getElementById(`prog-sum-${id}`).value.trim(),
      Highlights: document.getElementById(`prog-high-${id}`).value.trim()
    };
    const res = await fetch('/api/programs/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      app.toast('Nivel educativo actualizado', 'success');
      await app.loadBootstrap();
    }
  },

  async loadStaff() {
    const res = await fetch('/api/staff');
    if (res.ok) {
      this.staff = await res.json();
      const table = document.getElementById('admin-staff-table');
      if (!table) return;
      table.innerHTML = `<thead><tr><th>Nombre</th><th>Cargo</th><th>Depto.</th><th>Horario Atención</th><th style="text-align:right;">Acciones</th></tr></thead>
        <tbody>${this.staff.map(s => `
          <tr>
            <td><strong>${app.escapeHtml(s.FullName)}</strong></td>
            <td>${app.escapeHtml(s.Position)}</td>
            <td><span class="room-badge">${app.escapeHtml(s.Department)}</span></td>
            <td><small>${app.escapeHtml(s.OfficeHours || '-')}</small></td>
            <td style="text-align:right;white-space:nowrap;">
              <button class="btn-icon" onclick="adminApp.editStaff('${s.Id}')">✏️</button>
              <button class="btn-icon btn-icon-danger" onclick="adminApp.deleteStaff('${s.Id}')">🗑️</button>
            </td>
          </tr>`).join('')}</tbody>`;
    }
  },

  openStaffModal(m = null) {
    document.getElementById('edit-stf-id').value = m ? m.Id : '';
    document.getElementById('edit-stf-name').value = m ? m.FullName : '';
    document.getElementById('edit-stf-position').value = m ? m.Position : '';
    document.getElementById('edit-stf-dept').value = m ? m.Department : 'Bachillerato';
    document.getElementById('edit-stf-email').value = m ? (m.Email || '') : '';
    document.getElementById('edit-stf-hours').value = m ? (m.OfficeHours || '') : '';
    document.getElementById('edit-stf-bio').value = m ? (m.Bio || '') : '';
    this.setText('modal-staff-form-title', m ? 'Editar Integrante' : 'Agregar al Directorio');
    app.openModal('modal-edit-staff');
  },

  editStaff(id) {
    const m = this.staff.find(x => x.Id === id);
    if (m) this.openStaffModal(m);
  },

  async saveStaff(e) {
    e.preventDefault();
    const id = document.getElementById('edit-stf-id').value;
    const payload = {
      FullName: document.getElementById('edit-stf-name').value.trim(),
      Position: document.getElementById('edit-stf-position').value.trim(),
      Department: document.getElementById('edit-stf-dept').value,
      Email: document.getElementById('edit-stf-email').value.trim(),
      OfficeHours: document.getElementById('edit-stf-hours').value.trim(),
      Bio: document.getElementById('edit-stf-bio').value.trim()
    };
    const res = await fetch(id ? '/api/staff/' + id : '/api/staff', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (res.ok && json.success) {
      app.closeModal('modal-edit-staff');
      app.toast('Directorio actualizado', 'success');
      await this.loadStaff();
      await app.loadStaff();
    } else {
      app.toast(json.message || 'Error guardando integrante', 'error');
    }
  },

  async deleteStaff(id) {
    if (!confirm('¿Retirar a esta persona del directorio?')) return;
    const res = await fetch('/api/staff/' + id, { method: 'DELETE' });
    if (res.ok) {
      app.toast('Eliminado del directorio', 'success');
      await this.loadStaff();
      await app.loadStaff();
    } else {
      const j = await res.json();
      app.toast(j.message || 'No autorizado', 'error');
    }
  },

  async loadGallery() {
    const res = await fetch('/api/gallery');
    if (res.ok) {
      this.gallery = await res.json();
      const grid = document.getElementById('admin-gallery-grid');
      if (!grid) return;
      grid.innerHTML = this.gallery.map(g => `
        <div class="gallery-card">
          <img src="${g.ImageUrl}" alt="${app.escapeHtml(g.Title)}">
          <div style="padding:14px;">
            <span class="section-tag" style="margin-bottom:4px;">${app.escapeHtml(g.Album)}</span>
            <h4 style="font-size:0.95rem;color:var(--primary-deep);margin-bottom:8px;">${app.escapeHtml(g.Title)}</h4>
            <button class="btn-icon btn-icon-danger" onclick="adminApp.deleteGalleryItem('${g.Id}')">🗑️ Quitar</button>
          </div>
        </div>
      `).join('');
    }
  },

  openGalleryModal() {
    document.getElementById('form-edit-gallery').reset();
    document.getElementById('gal-img-preview-box').style.display = 'none';
    document.getElementById('edit-gal-image-data').value = '';
    app.openModal('modal-edit-gallery');
  },

  previewGalleryImage(input) {
    if (input.files && input.files[0]) {
      const reader = new FileReader();
      reader.onload = (e) => {
        document.getElementById('gal-img-preview').src = e.target.result;
        document.getElementById('gal-img-preview-box').style.display = 'block';
        document.getElementById('edit-gal-image-data').value = e.target.result;
      };
      reader.readAsDataURL(input.files[0]);
    }
  },

  async saveGalleryItem(e) {
    e.preventDefault();
    const rawData = document.getElementById('edit-gal-image-data').value;
    if (!rawData) return app.toast('Selecciona una imagen primero', 'error');

    const up = await this.uploadBase64File(rawData, 'galeria.jpg');
    if (!up) return;

    const payload = {
      Title: document.getElementById('edit-gal-title').value.trim(),
      Album: document.getElementById('edit-gal-album').value,
      Description: document.getElementById('edit-gal-desc').value.trim(),
      ImageUrl: up.url
    };
    const res = await fetch('/api/gallery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      app.closeModal('modal-edit-gallery');
      app.toast('Fotografía agregada a la galería', 'success');
      await this.loadGallery();
      await app.loadGallery();
    }
  },

  async deleteGalleryItem(id) {
    if (!confirm('¿Quitar esta fotografía de la galería?')) return;
    const res = await fetch('/api/gallery/' + id, { method: 'DELETE' });
    if (res.ok) {
      app.toast('Imagen eliminada', 'success');
      await this.loadGallery();
      await app.loadGallery();
    }
  },

  async loadFaqs() {
    const res = await fetch('/api/faqs');
    if (res.ok) {
      this.faqs = await res.json();
      const table = document.getElementById('admin-faqs-table');
      if (!table) return;
      table.innerHTML = `<thead><tr><th>Categoría</th><th>Pregunta</th><th>Respuesta</th><th style="text-align:right;">Acciones</th></tr></thead>
        <tbody>${this.faqs.map(f => `
          <tr>
            <td><span class="room-badge">${app.escapeHtml(f.Category)}</span></td>
            <td><strong>${app.escapeHtml(f.Question)}</strong></td>
            <td><small>${app.escapeHtml(f.Answer)}</small></td>
            <td style="text-align:right;"><button class="btn-icon btn-icon-danger" onclick="adminApp.deleteFaq('${f.Id}')">🗑️</button></td>
          </tr>`).join('')}</tbody>`;
    }
  },

  openFaqModal() {
    document.getElementById('form-edit-faq').reset();
    app.openModal('modal-edit-faq');
  },

  async saveFaq(e) {
    e.preventDefault();
    const payload = {
      Category: document.getElementById('edit-faq-cat').value.trim(),
      Question: document.getElementById('edit-faq-question').value.trim(),
      Answer: document.getElementById('edit-faq-answer').value.trim()
    };
    const res = await fetch('/api/faqs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      app.closeModal('modal-edit-faq');
      app.toast('Pregunta frecuente agregada', 'success');
      await this.loadFaqs();
      await app.loadFaqs();
    }
  },

  async deleteFaq(id) {
    if (!confirm('¿Eliminar esta pregunta frecuente?')) return;
    const res = await fetch('/api/faqs/' + id, { method: 'DELETE' });
    if (res.ok) {
      await this.loadFaqs();
      await app.loadFaqs();
    }
  },

  // ================= MAINTENANCE & BACKUPS =================
  async createQuickBackup() {
    const res = await fetch('/api/maintenance/backup', { method: 'POST' });
    const json = await res.json();
    if (res.ok && json.success) {
      app.toast('Respaldo creado en data/backups/' + json.data.file, 'success');
      this.loadStats();
      if (this.currentSubview === 'mantenimiento') this.loadAuditLogs();
    } else {
      app.toast(json.message || 'Error creando respaldo', 'error');
    }
  },

  downloadBackupFile() {
    window.location.href = '/api/maintenance/backup';
  },

  async restoreBackupFile() {
    const input = document.getElementById('restore-file-input');
    if (!input.files || !input.files[0]) {
      return app.toast('Selecciona un archivo .json de respaldo primero.', 'error');
    }
    if (!confirm('¡ATENCIÓN! Restaurar una copia reemplazará los datos actuales por los del archivo. ¿Continuar?')) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const res = await fetch('/api/maintenance/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonContent: e.target.result })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        alert('¡Base de datos restaurada correctamente!');
        window.location.reload();
      } else {
        app.toast(json.message || 'Archivo inválido', 'error');
      }
    };
    reader.readAsText(input.files[0]);
  },

  async loadAuditLogs() {
    const table = document.getElementById('admin-audit-table');
    if (!table) return;
    const res = await fetch('/api/maintenance/audit');
    if (res.status === 403) {
      table.innerHTML = '<tr><td style="text-align:center;padding:20px;color:#64748b;">El historial de auditoría completo es exclusivo del Administrador General.</td></tr>';
      return;
    }
    if (res.ok) {
      const logs = await res.json();
      table.innerHTML = logs.length === 0
        ? '<tr><td style="text-align:center;padding:20px;">Sin registros aún.</td></tr>'
        : `<thead><tr><th>Fecha y Hora</th><th>Usuario</th><th>Acción</th><th>Detalles</th></tr></thead>
           <tbody>${logs.map(l => `
             <tr>
               <td style="white-space:nowrap;"><small>${l.Timestamp}</small></td>
               <td><strong>${app.escapeHtml(l.User)}</strong></td>
               <td><span class="room-badge">${app.escapeHtml(l.Action)}</span></td>
               <td><small style="color:#475569;">${app.escapeHtml(l.Details)}</small></td>
             </tr>`).join('')}</tbody>`;
    }
  },

  // ================= USERS & PASSWORD =================
  async loadUsers() {
    const res = await fetch('/api/users');
    if (res.ok) {
      this.users = await res.json();
      const table = document.getElementById('admin-users-table');
      if (!table) return;
      table.innerHTML = `<thead><tr><th>Usuario</th><th>Nombre Completo</th><th>Rol</th><th>Creación</th><th style="text-align:right;">Acciones</th></tr></thead>
        <tbody>${this.users.map(u => `
          <tr>
            <td><strong>${app.escapeHtml(u.username)}</strong></td>
            <td>${app.escapeHtml(u.fullName)}</td>
            <td><span class="news-badge badge-inline badge-${u.role === 'admin' ? 'noticia' : 'academico'}">${u.role.toUpperCase()}</span></td>
            <td><small>${u.createdAt || '-'}</small></td>
            <td style="text-align:right;white-space:nowrap;">
              <button class="btn-icon" onclick="adminApp.editUser('${u.id}')">✏️ Editar / Clave</button>
              <button class="btn-icon btn-icon-danger" onclick="adminApp.deleteUser('${u.id}')">🗑️</button>
            </td>
          </tr>`).join('')}</tbody>`;
    }
  },

  openUserModal(u = null) {
    document.getElementById('form-create-user').reset();
    document.getElementById('edit-user-id').value = u ? u.id : '';
    const unameInput = document.getElementById('new-user-username');
    unameInput.value = u ? u.username : '';
    unameInput.disabled = !!u;
    document.getElementById('new-user-fullname').value = u ? u.fullName : '';
    document.getElementById('new-user-role').value = u ? u.role : 'secretaria';
    document.getElementById('new-user-password').required = !u;
    this.setText('new-user-pass-label', u ? 'Nueva Contraseña (dejar vacío para mantener)' : 'Contraseña *');
    this.setText('modal-user-form-title', u ? 'Editar Usuario' : 'Registrar Nuevo Usuario');
    app.openModal('modal-create-user');
  },

  editUser(id) {
    const u = this.users.find(x => x.id === id);
    if (u) this.openUserModal(u);
  },

  async saveUser(e) {
    e.preventDefault();
    const id = document.getElementById('edit-user-id').value;
    const payload = {
      username: document.getElementById('new-user-username').value.trim(),
      fullName: document.getElementById('new-user-fullname').value.trim(),
      role: document.getElementById('new-user-role').value
    };
    const pass = document.getElementById('new-user-password').value;
    if (id) {
      if (pass) payload.newPassword = pass;
    } else {
      payload.password = pass;
    }

    const res = await fetch(id ? '/api/users/' + id : '/api/users', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (res.ok && json.success) {
      app.closeModal('modal-create-user');
      app.toast(id ? 'Usuario actualizado' : 'Usuario creado exitosamente', 'success');
      await this.loadUsers();
    } else {
      app.toast(json.message || 'Error guardando usuario', 'error');
    }
  },

  async deleteUser(id) {
    if (!confirm('¿Eliminar este usuario del sistema?')) return;
    const res = await fetch('/api/users/' + id, { method: 'DELETE' });
    const json = await res.json();
    if (res.ok && json.success) {
      app.toast('Usuario eliminado', 'success');
      await this.loadUsers();
    } else {
      app.toast(json.message || 'No se pudo eliminar', 'error');
    }
  },

  openChangePasswordModal() {
    document.getElementById('form-change-password').reset();
    app.openModal('modal-change-password');
  },

  async changeMyPassword(e) {
    e.preventDefault();
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: document.getElementById('chg-current-pass').value,
        newPassword: document.getElementById('chg-new-pass').value
      })
    });
    const json = await res.json();
    if (res.ok && json.success) {
      app.closeModal('modal-change-password');
      app.toast('Contraseña personal actualizada', 'success');
    } else {
      app.toast(json.message || 'Error cambiando contraseña', 'error');
    }
  },

  // ================= SHARED FILE UPLOAD HELPER =================
  async uploadBase64File(dataUrl, filename) {
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: dataUrl, filename: filename })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        return json.data;
      }
      app.toast(json.message || 'Error subiendo archivo', 'error');
      return null;
    } catch (err) {
      app.toast('Error subiendo archivo: ' + err.message, 'error');
      return null;
    }
  }
};
