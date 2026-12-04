/* Reemplaza window.claude: Auth + docs JSON + storage en Supabase. */
'use strict';
(function () {
  const SUPABASE_URL = 'https://coeebpfssdoofywgbsgo.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_NbwRGwEvLdfkKtFKFPX1zg_JRUcn890';
  /* Mientras no se pegue la URL y la llave del proyecto nuevo, se avisa en pantalla. */
  const SIN_CONFIG = /TU[-_ ]?PROYECTO|TU_SUPABASE|CHANGE_ME|PEGA_AQUI/i.test(String(SUPABASE_URL) + ' ' + String(SUPABASE_KEY));

  if (!window.supabase || !window.supabase.createClient) {
    console.error('Falta @supabase/supabase-js. Cárgalo antes de supabase-adapter.js');
    return;
  }

  const REMEMBER_KEY = 'vlf-remember';
  function wantRemember() {
    try { return localStorage.getItem(REMEMBER_KEY) !== '0'; } catch (e) { return true; }
  }
  const authStorage = {
    getItem: function (k) {
      try { return (wantRemember() ? localStorage : sessionStorage).getItem(k); } catch (e) { return null; }
    },
    setItem: function (k, v) {
      try {
        const box = wantRemember() ? localStorage : sessionStorage;
        const other = wantRemember() ? sessionStorage : localStorage;
        other.removeItem(k);
        box.setItem(k, v);
      } catch (e) { /* navegador sin almacenamiento */ }
    },
    removeItem: function (k) {
      try { localStorage.removeItem(k); } catch (e) { /* */ }
      try { sessionStorage.removeItem(k); } catch (e) { /* */ }
    }
  };
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: authStorage }
  });

  let profileCache = null;
  const urlCache = Object.create(null);

  function rid() {
    if (crypto.randomUUID) return crypto.randomUUID().replace(/-/g, '');
    return 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function snapDoc(row) {
    const exists = !!row;
    return {
      exists: exists,
      id: exists ? row.id : null,
      data: () => (exists ? Object.assign({}, row.data || {}) : undefined)
    };
  }

  function snapQuery(rows) {
    return {
      docs: (rows || []).map(r => ({
        id: r.id,
        data: () => Object.assign({}, r.data || {}),
        exists: true
      }))
    };
  }

  function mapErr(e) {
    const err = e || {};
    const msg = [err.message, err.details, err.hint, err.error_description].filter(Boolean).join(' — ') || 'error';
    const out = new Error(msg);
    if (/permission|rls|policy|not authorized|42501|row-level/i.test(msg)) out.code = 'not_granted';
    else if (/jwt|session|auth/i.test(msg)) out.code = 'revoked';
    else if (/payload|too large|413/i.test(msg)) out.code = 'too_large';
    else if (/mime|not allowed|invalid.*type|unsupported/i.test(msg)) out.code = 'unsupported_type';
    else out.code = err.code || 'unavailable';
    return out;
  }

  async function loadProfile(force) {
    if (profileCache && !force) return profileCache;
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { profileCache = null; return null; }
    const { data, error } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (error) throw mapErr(error);
    if (!data) {
      profileCache = {
        id: user.id, email: user.email || '',
        name: (user.user_metadata && (user.user_metadata.nombre || user.user_metadata.name)) || (user.email || '').split('@')[0] || '',
        role: 'pendiente', activo: false, asesorId: ''
      };
      return profileCache;
    }
    const rawRol = String(data.rol || data.role || 'colaborador').toLowerCase();
    let role = (rawRol === 'admin' || rawRol === 'administrador' || rawRol === 'owner' || rawRol === 'editor')
      ? 'admin'
      : (rawRol === 'asesor' || rawRol === 'vendedor' ? 'asesor' : (rawRol === 'pendiente' || rawRol === 'pending' ? 'pendiente' : 'colaborador'));
    const activo = data.activo !== false && role !== 'pendiente';
    if (!activo && role !== 'admin') role = 'pendiente';
    const nombre = data.nombre || data.name || (user.user_metadata && (user.user_metadata.nombre || user.user_metadata.name)) || '';
    const apellidos = data.apellidos || (user.user_metadata && user.user_metadata.apellidos) || '';
    profileCache = {
      id: user.id,
      email: data.email || user.email || '',
      name: (nombre + ' ' + apellidos).trim() || nombre || (user.email || '').split('@')[0] || '',
      role: role,
      activo: role === 'admin' ? true : activo,
      asesorId: data.asesor_id || data.asesorId || ''
    };
    return profileCache;
  }

  function makeDocRef(collection, id) {
    const docId = id || rid();
    return {
      id: docId,
      async get() {
        const { data, error } = await sb.from('docs').select('id, data').eq('collection', collection).eq('id', docId).maybeSingle();
        if (error) throw mapErr(error);
        return snapDoc(data ? { id: data.id, data: data.data } : null);
      },
      async set(obj) {
        const payload = { collection: collection, id: docId, data: obj || {}, updated_at: new Date().toISOString() };
        const { error } = await sb.from('docs').upsert(payload, { onConflict: 'collection,id' });
        if (error) { console.error('No se pudo guardar', collection, docId, error); throw mapErr(error); }
      },
      async update(patch) {
        const cur = await this.get();
        const base = cur.exists ? cur.data() : {};
        await this.set(Object.assign({}, base, patch || {}));
      },
      async delete() {
        const { error } = await sb.from('docs').delete().eq('collection', collection).eq('id', docId);
        if (error) throw mapErr(error);
      },
      async acquire(opts) {
        opts = opts || {};
        const holder = String(opts.holder || 'anon');
        const ttl = Math.max(1000, opts.ttlMs || 20000);
        const { data, error } = await sb.rpc('try_lock', {
          p_collection: collection,
          p_id: docId,
          p_holder: holder,
          p_ttl_ms: ttl
        });
        if (error) {
          console.error(error);
          if (/try_lock|PGRST202|schema cache|404|function/i.test(String(error.message || '') + String(error.code || ''))) return { acquired: true };
          throw mapErr(error);
        }
        return { acquired: !!data };
      },
      onSnapshot(ok, fail) {
        let alive = true;
        const pull = async () => {
          try {
            const s = await this.get();
            if (alive) ok(s);
          } catch (e) {
            if (alive && fail) fail(mapErr(e));
          }
        };
        pull();
        const ch = sb.channel('doc:' + collection + ':' + docId)
          .on('postgres_changes', {
            event: '*', schema: 'public', table: 'docs',
            filter: 'collection=eq.' + collection
          }, payload => {
            const row = payload.new || payload.old;
            if (row && row.id === docId) pull();
          })
          .subscribe();
        return () => { alive = false; sb.removeChannel(ch); };
      }
    };
  }

  function makeCollection(name) {
    let orderField = null, orderDir = 'asc', lim = null;

    const api = {
      doc(id) { return makeDocRef(name, id); },
      async add(obj) {
        const ref = makeDocRef(name);
        await ref.set(obj || {});
        return ref;
      },
      orderBy(field, dir) {
        orderField = field;
        orderDir = dir === 'desc' ? 'desc' : 'asc';
        return api;
      },
      limit(n) {
        lim = n;
        return api;
      },
      async get() {
        let q = sb.from('docs').select('id, data').eq('collection', name);
        if (lim != null) q = q.limit(lim * 3);
        const { data, error } = await q;
        if (error) throw mapErr(error);
        let rows = (data || []).map(r => ({ id: r.id, data: r.data || {} }));
        if (orderField) {
          const dir = orderDir === 'desc' ? -1 : 1;
          rows.sort((a, b) => {
            const va = a.data[orderField], vb = b.data[orderField];
            if (va == null && vb == null) return 0;
            if (va == null) return 1;
            if (vb == null) return -1;
            return va > vb ? dir : va < vb ? -dir : 0;
          });
        }
        if (lim != null) rows = rows.slice(0, lim);
        return snapQuery(rows);
      },
      onSnapshot(ok, fail) {
        let alive = true;
        const pull = async () => {
          try {
            const s = await api.get();
            if (alive) ok(s);
          } catch (e) {
            if (alive && fail) fail(mapErr(e));
          }
        };
        pull();
        const ch = sb.channel('col:' + name + ':' + Math.random().toString(36).slice(2))
          .on('postgres_changes', {
            event: '*', schema: 'public', table: 'docs',
            filter: 'collection=eq.' + name
          }, () => pull())
          .subscribe();
        return () => { alive = false; sb.removeChannel(ch); };
      }
    };
    return api;
  }

  const db = {
    collection: makeCollection,
    doc(path) {
      const parts = String(path || '').split('/').filter(Boolean);
      if (parts.length < 2) throw new Error('Ruta de documento inválida: ' + path);
      return makeDocRef(parts[0], parts.slice(1).join('/'));
    }
  };

  const userApi = {
    async me() {
      const p = await loadProfile(true);
      if (!p) throw Object.assign(new Error('Sin sesión'), { code: 'revoked' });
      const admin = p.role === 'admin';
      return {
        id: p.id,
        name: p.name,
        email: p.email,
        role: p.role,
        asesorId: p.asesorId,
        canEdit: admin,
        isOwner: admin
      };
    },
    async can(perm) {
      const p = await loadProfile();
      if (!p || p.role === 'pendiente') return false;
      if (p.role === 'admin') return true;
      if (perm === 'data.write') return p.role === 'colaborador' || p.role === 'asesor';
      if (perm === 'assets.write') return p.role === 'admin' || p.role === 'colaborador';
      return false;
    },
    async profiles(ids) {
      const list = (ids || []).filter(Boolean);
      if (!list.length) return {};
      const { data, error } = await sb.from('profiles').select('id, name').in('id', list);
      if (error) throw mapErr(error);
      const out = {};
      (data || []).forEach(r => { out[r.id] = { name: r.nombre || r.name || '' }; });
      return out;
    },
    async listProfiles() {
      const { data, error } = await sb.from('profiles').select('*').order('created_at', { ascending: true });
      if (error) throw mapErr(error);
      return data || [];
    },
    async saveProfile(id, patch) {
      const { error } = await sb.from('profiles').update(patch).eq('id', id);
      if (error) throw mapErr(error);
    }
  };

  const assetsApi = {
    async upload(blob, opts) {
      opts = opts || {};
      const type = opts.type || blob.type || 'application/octet-stream';
      const ext = String(opts.ext || (type === 'application/pdf' ? 'pdf' : (/jpeg|jpg/i.test(type) ? 'jpg' : 'bin'))).replace(/[^a-z0-9]/gi, '').slice(0, 8) || 'bin';
      const id = rid();
      const folder = String(opts.folder || '').replace(/\\/g, '/').replace(/\.\./g, '').replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9/_-]/gi, '');
      const name = String(opts.name || '').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 48);
      const path = [folder, (name ? name + '-' : '') + id + '.' + ext].filter(Boolean).join('/');
      const meta = {};
      if (opts.cid) meta.cid = String(opts.cid);
      if (opts.cat) meta.cat = String(opts.cat);
      if (opts.tag) meta.tag = String(opts.tag);
      const { error } = await sb.storage.from('archivos').upload(path, blob, {
        contentType: type,
        upsert: false,
        metadata: meta
      });
      if (error) throw mapErr(error);
      return { id: path };
    },
    async delete(id) {
      if (!id) return;
      const { error } = await sb.storage.from('archivos').remove([id]);
      if (error) throw mapErr(error);
      delete urlCache[id];
    },
    urlSync(id) {
      const cached = urlCache[id];
      return cached && cached.exp > Date.now() ? cached.url : '';
    },
    async url(id) {
      if (!id) return '';
      const hit = this.urlSync(id);
      if (hit) return hit;
      const { data, error } = await sb.storage.from('archivos').createSignedUrl(id, 3600);
      if (error) throw mapErr(error);
      urlCache[id] = { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 };
      return data.signedUrl;
    },
    async download(id) {
      const { data, error } = await sb.storage.from('archivos').download(id);
      if (error) throw mapErr(error);
      return data;
    },
    async listAll() {
      const out = [];
      const walk = async (prefix) => {
        let offset = 0;
        for (;;) {
          const { data, error } = await sb.storage.from('archivos').list(prefix, { limit: 1000, offset: offset });
          if (error) throw mapErr(error);
          const rows = data || [];
          for (let i = 0; i < rows.length; i++) {
            const item = rows[i];
            if (!item || !item.name || item.name.charAt(0) === '.') continue;
            const path = prefix ? prefix + '/' + item.name : item.name;
            if (item.id == null) await walk(path);
            else out.push(path);
          }
          if (rows.length < 1000) break;
          offset += rows.length;
        }
      };
      await walk('');
      return out;
    }
  };

  const _fetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const raw = typeof input === 'string' ? input : (input && input.url) || '';
    if (raw.indexOf('supabase-asset:') === 0) {
      const id = decodeURIComponent(raw.slice('supabase-asset:'.length));
      return assetsApi.url(id).then(u => _fetch(u, init));
    }
    return _fetch(input, init);
  };

  const downloadsApi = {
    async save({ filename, data }) {
      const name = filename || 'archivo';
      let blob = data;
      if (!(blob instanceof Blob)) {
        if (data instanceof ArrayBuffer) blob = new Blob([data]);
        else if (typeof data === 'string') blob = new Blob([data], { type: 'text/plain' });
        else blob = new Blob([data]);
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
  };

  /* ---------- login y registro ---------- */
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function authHtml(mode, err) {
    const remember = wantRemember();
    const reg = mode === 'reg';
    let form = '';
    if (reg) {
      form = '<form id="taReg" class="stack" style="gap:12px">' +
        '<label class="f" for="taNombre"><span>Nombre</span><input id="taNombre" name="nombre" required autocomplete="given-name"></label>' +
        '<label class="f" for="taApe"><span>Apellidos</span><input id="taApe" name="apellidos" required autocomplete="family-name"></label>' +
        '<label class="f" for="taEmail"><span>Correo</span><input id="taEmail" name="email" type="email" required autocomplete="username"></label>' +
        '<label class="f" for="taPass"><span>Contraseña</span><input id="taPass" name="password" type="password" required minlength="6" autocomplete="new-password"></label>' +
        '<button type="submit" class="btn ok" style="width:100%">Crear cuenta</button>' +
        '<button type="button" class="btn ghost" style="width:100%" id="taGoLogin">Ya tengo cuenta</button>' +
        '</form>';
    } else {
      form = '<form id="taLogin" class="stack" style="gap:12px">' +
        '<label class="f" for="taEmail"><span>Correo</span><input id="taEmail" name="email" type="email" required autocomplete="username"></label>' +
        '<label class="f" for="taPass"><span>Contraseña</span><input id="taPass" name="password" type="password" required autocomplete="current-password"></label>' +
        '<label class="row" style="gap:8px;font-size:15px"><input id="taRemember" type="checkbox"' + (remember ? ' checked' : '') + '> Recordar sesión en este equipo</label>' +
        '<button type="submit" class="btn ok" style="width:100%">Iniciar sesión</button>' +
        '<button type="button" class="btn ok" style="width:100%" id="taGoReg">Crear cuenta</button>' +
        '</form>';
    }
    return '<div class="boot" style="max-width:400px;margin:0 auto;padding:32px 20px;text-align:left">' +
      '<div style="text-align:center;margin-bottom:18px">' +
      '<div style="width:56px;height:56px;margin:0 auto 12px;border-radius:16px;background:#E3CF9F;color:#3F271E;display:grid;place-items:center">' +
      '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 18 L7 9 L11 14 L15 6 L22 18 Z"/></svg></div>' +
      '<div style="font-family:Outfit,system-ui,sans-serif;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:13px;color:#3F271E;line-height:1.35">Fraccionamiento<br>Villa Las Flores</div>' +
      '<div style="font-family:\'Great Vibes\',cursive;font-size:26px;color:#3F271E;margin-top:4px">Secci\u00f3n Orqu\u00eddeas</div>' +
      '</div>' +
      '<p class="muted small" style="text-align:center;margin-bottom:18px">' + (reg ? 'La cuenta queda pendiente hasta que un administrador la apruebe y le asigne rol.' : 'Inicia sesi\u00f3n para abrir el manejo de lotes.') + '</p>' +
      (err ? '<div class="banner warn" style="margin-bottom:12px">' + escHtml(err) + '</div>' : '') +
      form + '</div>';
  }

  function setupHtml() {
    const pasos = [
      ['Crea el proyecto en Supabase', 'Entra a supabase.com y crea un proyecto nuevo, aparte del de Manejo Lotes.'],
      ['Corre el SQL', 'Abre SQL Editor → New query, pega sql/01_schema.sql y dale Run. Después sql/08_storage_archivos.sql.'],
      ['Pega tu URL y tu llave', 'En supabase-adapter.js (líneas 4 y 5) cambia SUPABASE_URL y SUPABASE_KEY por los del proyecto nuevo.'],
      ['Crea el primer usuario', 'Authentication → Users → Add user. El primero queda con rol admin.'],
      ['Recarga la página', 'Vuelve a abrir la app y entra con ese usuario.']
    ];
    return '<div class="boot" style="max-width:560px;margin:0 auto;padding:32px 20px;text-align:left">' +
      '<div style="text-align:center;margin-bottom:18px">' +
      '<div style="width:56px;height:56px;margin:0 auto 12px;border-radius:16px;background:#E3CF9F;color:#3F271E;display:grid;place-items:center">' +
      '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 18 L7 9 L11 14 L15 6 L22 18 Z"/></svg></div>' +
      '<div style="font-family:Outfit,system-ui,sans-serif;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:13px;color:#3F271E;line-height:1.35">Fraccionamiento<br>Villa Las Flores</div>' +
      '<div style="font-family:\'Great Vibes\',cursive;font-size:26px;color:#3F271E;margin-top:4px">Secci\u00f3n Orqu\u00eddeas</div>' +
      '</div>' +
      '<div class="card" style="border-color:#E3CF9F">' +
      '<h3>Falta conectar el proyecto de Supabase</h3>' +
      '<p class="small muted">Esta copia usa su propia base de datos, aparte de Manejo Lotes. Todav\u00eda no tiene URL ni llave.</p>' +
      pasos.map((p, i) => '<div class="row top" style="gap:10px;align-items:flex-start;margin-top:10px"><span class="chip">' + (i + 1) + '</span><div><b>' + p[0] + '</b><div class="small muted">' + p[1] + '</div></div></div>').join('') +
      '<div class="muted small center" style="margin-top:14px">Todo lo dem\u00e1s ya est\u00e1 listo: la interfaz, la paleta y el m\u00f3dulo de clave catastral.</div>' +
      '<button type="button" class="btn ok" style="width:100%;margin-top:12px" onclick="location.reload()">Ya lo configur\u00e9, recargar</button>' +
      '</div></div>';
  }
  function showSetup() {
    const main = document.getElementById('main');
    if (main) main.innerHTML = setupHtml();
  }
  function showAuth(main, resolve, mode, err) {
    if (!main) return;
    main.innerHTML = authHtml(mode, err);
    const goReg = document.getElementById('taGoReg');
    const goLogin = document.getElementById('taGoLogin');
    if (goReg) goReg.addEventListener('click', () => showAuth(main, resolve, 'reg', ''));
    if (goLogin) goLogin.addEventListener('click', () => showAuth(main, resolve, 'login', ''));
    const login = document.getElementById('taLogin');
    if (login) login.addEventListener('submit', async e => {
      e.preventDefault();
      const email = (login.email.value || '').trim();
      const password = login.password.value || '';
      const remember = document.getElementById('taRemember');
      try { localStorage.setItem(REMEMBER_KEY, remember && remember.checked ? '1' : '0'); } catch (err2) { /* */ }
      const btn = login.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      const { error } = await sb.auth.signInWithPassword({ email: email, password: password });
      if (error) { showAuth(main, resolve, 'login', error.message || 'No se pudo iniciar sesión'); return; }
      profileCache = null;
      const p = await loadProfile(true);
      if (!p || p.role === 'pendiente') {
        await sb.auth.signOut();
        profileCache = null;
        showAuth(main, resolve, 'login', 'Tu cuenta espera la aprobación del administrador.');
        return;
      }
      resolve(true);
    });
    const reg = document.getElementById('taReg');
    if (reg) reg.addEventListener('submit', async e => {
      e.preventDefault();
      const nombre = (reg.nombre.value || '').trim();
      const apellidos = (reg.apellidos.value || '').trim();
      const email = (reg.email.value || '').trim();
      const password = reg.password.value || '';
      const btn = reg.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      const { error } = await sb.auth.signUp({
        email: email,
        password: password,
        options: { data: { nombre: nombre, apellidos: apellidos, name: (nombre + ' ' + apellidos).trim() } }
      });
      if (error) { showAuth(main, resolve, 'reg', error.message || 'No se pudo crear la cuenta'); return; }
      await sb.auth.signOut();
      profileCache = null;
      showAuth(main, resolve, 'login', 'Cuenta creada. Un administrador debe aprobarla y asignarte un rol antes de que puedas entrar.');
    });
  }

  async function ensureAuth() {
    if (SIN_CONFIG) { showSetup(); return false; }
    const { data: { session } } = await sb.auth.getSession();
    if (session) {
      const p = await loadProfile(true);
      if (p && p.role !== 'pendiente') return true;
      await sb.auth.signOut();
      profileCache = null;
    }
    const main = document.getElementById('main');
    return await new Promise(resolve => {
      showAuth(main, resolve, 'login', session ? 'Tu cuenta espera la aprobación del administrador.' : '');
    });
  }

  window.claude = {
    _sb: sb,
    async use(name) {
      if (name === 'db') return db;
      if (name === 'user') return userApi;
      if (name === 'assets') return assetsApi;
      if (name === 'downloads') return downloadsApi;
      return null;
    },
    ensureAuth: ensureAuth,
    listProfiles: () => userApi.listProfiles(),
    saveProfile: (id, patch) => userApi.saveProfile(id, patch),
    async confirmAdmin(password) {
      const { data: { user } } = await sb.auth.getUser();
      if (!user || !user.email) {
        const err = new Error('No hay sesión. Vuelve a entrar.');
        err.user = true;
        throw err;
      }
      const { data, error } = await sb.auth.signInWithPassword({ email: user.email, password: password || '' });
      if (error || !data || !data.user || data.user.id !== user.id) {
        const err = new Error('La contraseña no coincide con esta cuenta de administrador.');
        err.user = true;
        throw err;
      }
      profileCache = null;
      const p = await loadProfile(true);
      if (!p || p.role !== 'admin') {
        const err = new Error('Esta cuenta no es administrador.');
        err.user = true;
        throw err;
      }
      return true;
    },
    async signOut() {
      profileCache = null;
      await sb.auth.signOut();
      location.reload();
    }
  };
})();
