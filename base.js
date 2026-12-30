/* Connexion et sauvegarde Supabase, avec copie locale pour le hors ligne. */
(() => {
  const C = window.CARNET || {}, $ = i => document.getElementById(i), G = k => (C.nom || 'carnet') + '-' + k;
  const lire = k => { try { return JSON.parse(localStorage[G(k)] || 'null') } catch { return null } };
  const ecrire = (k, v) => { try { if (v == null) localStorage.removeItem(G(k)); else localStorage[G(k)] = JSON.stringify(v); return true } catch { return false } };
  const secrete = k => { if (/^sb_secret_/.test(k)) return true; try { return JSON.parse(atob(k.split('.')[1])).role === 'service_role' } catch { return false } };
  const dit = t => { $('coMsg').textContent = t };
  const montrer = b => { $('connexion').hidden = !b; document.documentElement.classList.toggle('ferme', b) };
  let sb, uid, docs = {}, file = {}, depuis = '', ecritures = 0, lecture = null, pousse = null;
  const ecoute = [];

  if (window.bassin) { let fait; new MutationObserver(() => { if (!$('connexion').hidden && !fait) { fait = 1; bassin($('coKoi'), 4) } }).observe($('connexion'), { attributes: true }) }

  if (!C.url || !C.cle || secrete(C.cle)) {
    montrer(true); $('coForm').hidden = true;
    dit(C.cle && secrete(C.cle) ? 'La clé dans config.js est la clé secrète : remplace-la par la clé publique, et annule la secrète dans Supabase.' : 'Il reste à remplir config.js avec l\'adresse et la clé publique de ton projet Supabase.');
    window.depot = { use: () => new Promise(() => {}) }; return;
  }
  C.url = C.url.trim().replace(/\/(rest\/v1\/?)?$/, ''); C.cle = C.cle.trim();
  sb = supabase.createClient(C.url, C.cle, { auth: { storageKey: G('session') } });

  let entre; const connecte = new Promise(r => entre = r);
  function ouvrir(id) {
    if (uid) { if (uid !== id) location.reload(); return }
    uid = id; ecrire('uid', id); docs = lire('docs-' + id) || {}; file = lire('file-' + id) || {}; depuis = lire('depuis-' + id) || '';
    montrer(false); entre(id);
  }
  sb.auth.getSession().then(({ data, error }) => {
    if (data.session) return ouvrir(data.session.user.id);
    const id = lire('uid'); if (id && (error || !navigator.onLine)) return ouvrir(id);
    montrer(true);
  });
  sb.auth.onAuthStateChange((e, s) => {
    if (e === 'SIGNED_IN' && s) setTimeout(() => ouvrir(s.user.id));
    if (e === 'SIGNED_OUT' && uid) location.reload();
  });
  const FAUTES = { invalid_credentials: 'Email ou mot de passe incorrect.', email_not_confirmed: 'Confirme d\'abord ton adresse avec le lien reçu par email.', user_already_exists: 'Ce compte existe déjà : connecte-toi.', weak_password: 'Mot de passe trop court.', signup_disabled: 'Les inscriptions sont fermées dans ton projet Supabase.', over_email_send_rate_limit: 'Trop d\'emails envoyés, réessaie plus tard.' };
  $('coForm').onsubmit = async e => {
    e.preventDefault(); const neuf = e.submitter?.id === 'coNeuf', a = { email: $('coMail').value.trim(), password: $('coPasse').value }; dit('Connexion…');
    const { data, error } = await (neuf ? sb.auth.signUp({ ...a, options: { emailRedirectTo: location.href.split('#')[0] } }) : sb.auth.signInWithPassword(a));
    if (error) return dit(FAUTES[error.code] || (error.status ? 'Connexion refusée : ' + error.message : 'Pas de réseau, ou adresse Supabase incorrecte.'));
    dit(data.session ? '' : 'Compte créé. Ouvre le lien reçu par email, puis reviens te connecter.');
  };
  $('sortir').onclick = async () => {
    await pousser().catch(() => {});
    if (Object.keys(file).length && !confirm('Des modifications ne sont pas encore envoyées et seront perdues. Se déconnecter quand même ?')) return;
    for (const k of ['docs-', 'file-', 'depuis-']) ecrire(k + uid, null); ecrire('uid', null);
    await sb.auth.signOut({ scope: 'local' }); location.reload();
  };

  /* ---------- lecture et écriture ---------- */
  const garder = () => { if (!ecrire('docs-' + uid, docs)) { ecrire('docs-' + uid, null); ecrire('depuis-' + uid, null) } else ecrire('depuis-' + uid, depuis || null) };
  const vus = () => { const n = { ...docs }; for (const k in file) n[k] = { ...n[k], ...file[k] }; return n };
  const prevenir = () => ecoute.forEach(f => f());
  async function relire() {
    if (lecture) return lecture;
    return lecture = (async () => {
      const debut = ecritures, lus = []; let max = depuis;
      for (let p = 0; ; p += 500) {
        let q = sb.from('carnet_jours').select('id,data,maj').order('maj').order('id').range(p, p + 499);
        if (depuis) q = q.gte('maj', new Date(Date.parse(depuis) - 6e4).toISOString());
        const { data, error } = await q; if (error) throw error;
        lus.push(...data); if (data.length < 500) break;
      }
      if (debut !== ecritures) { lecture = null; return relire() }
      for (const r of lus) { docs[r.id] = r.data; if (r.maj > max) max = r.maj }
      depuis = max; garder(); if (lus.length || !relire.fait) { relire.fait = true; prevenir() }
    })().finally(() => { lecture = null });
  }
  /* la file est gardée sur l'appareil jusqu'à ce que Supabase ait confirmé */
  function pousser() {
    return pousse ||= (async () => {
      for (let k; (k = Object.keys(file)[0]);) {
        const envoi = file[k], { error } = await sb.rpc('carnet_noter', { p_id: k, p_data: envoi }); if (error) throw error;
        ecritures++; docs[k] = { ...docs[k], ...envoi };
        const reste = {}; for (const c in file[k]) if (file[k][c] !== envoi[c]) reste[c] = file[k][c];
        if (Object.keys(reste).length) file[k] = reste; else delete file[k];
        ecrire('file-' + uid, file); garder();
      }
    })().finally(() => { pousse = null });
  }
  async function noter(id, p) {
    ecritures++; file[id] = { ...file[id], ...p }; const garde = ecrire('file-' + uid, file);
    try { while (file[id]) await pousser() }
    catch (e) { throw { code: garde ? 'hors_ligne' : 'perdu', cause: e } }
  }
  const actualiser = () => { if (uid && !document.hidden) pousser().catch(() => {}).then(relire).catch(() => {}) };
  addEventListener('online', () => { actualiser(); dispatchEvent(new Event('carnet-reseau')) });
  document.addEventListener('visibilitychange', actualiser); setInterval(actualiser, 12e4);

  const snap = (id, n) => ({ id, exists: id in n, data: () => n[id], metadata: { fromCache: false } });
  const suivre = (rendu, err) => {
    const f = () => rendu(vus()); ecoute.push(f); if (Object.keys(vus()).length) setTimeout(f);
    pousser().catch(() => {}).then(relire).catch(e => { if (!Object.keys(vus()).length) err(e) });
  };
  const doc = id => ({ set: p => noter(id, p), update: p => noter(id, p), onSnapshot: (f, err) => suivre(n => f(snap(id, n)), err) });
  const services = {
    db: async () => ({ doc: () => doc('reglages'), collection: () => ({ doc, onSnapshot: (f, err) => suivre(n => f({ docs: Object.keys(n).map(k => snap(k, n)), metadata: { fromCache: false } }), err) }) }),
    user: async () => ({ id: () => connecte }),
    downloads: async () => ({ save: async ({ filename, data }) => {
      const x = new File([data], filename, { type: 'text/csv' });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [x] })) return navigator.share({ files: [x] });
      const a = document.createElement('a'); a.href = URL.createObjectURL(x); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
    } })
  };
  window.depot = { use: n => services[n]?.() ?? Promise.resolve(null) };

  /* ---------- clé du raccourci iPhone ---------- */
  $('rAdr').value = C.url + '/rest/v1/rpc/carnet_pas'; $('rPub').value = C.cle;
  $('cleNeuve').onclick = async () => {
    $('cleMsg').textContent = 'Création…'; const { data, error } = await sb.rpc('carnet_nouvelle_cle');
    if (error) return $('cleMsg').textContent = 'Clé non créée : vérifie le réseau et que carnet.sql a bien été lancé.';
    $('rCle').value = data; $('rCleL').hidden = false; $('cleMsg').textContent = 'Copie-la maintenant dans le raccourci : elle ne sera plus affichée. Une nouvelle clé annule la précédente.';
  };
  document.querySelectorAll('[data-copie]').forEach(b => b.onclick = async () => {
    const i = $(b.dataset.copie); try { await navigator.clipboard.writeText(i.value) } catch { i.select(); document.execCommand('copy') }
    b.textContent = 'Copié'; setTimeout(() => b.textContent = 'Copier', 1500);
  });
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
