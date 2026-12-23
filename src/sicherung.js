  /* ---------- backups: single entries come back from SharePoint's version history, everything at once from one file per day.
     The file of the day is written before the first change and again after the last one; the library keeps the versions in between. */
  bak: { ready: null, day: '', error: '', timer: 0, busy: null },
  async ensureList(title, template) {       // makes the list if needed and switches its version history on
    let l = null; try { l = await this.sp(this.list(title) + '?$select=Id,EnableVersioning'); } catch (e) { if (e.status !== 404) throw e; }
    if (!l) { await this.sp('/_api/web/lists', { method: 'POST', body: JSON.stringify({ Title: title, BaseTemplate: template }) }); l = {}; }
    const set = body => this.sp(this.list(title), { method: 'POST', headers: { 'IF-MATCH': '*', 'X-HTTP-Method': 'MERGE' }, body: JSON.stringify(body) });
    if (!l.EnableVersioning) try { await set({ EnableVersioning: true }); } catch (e) {}
  },
  files(name) { return this.list(this.cfg.backupList) + '/RootFolder/Files' + (name ? "('" + encodeURIComponent(name.replace(/'/g, "''")) + "')" : ''); },
  async health() {                          // what the setup page shows; every question on its own, a missing right only leaves its line open
    const one = async f => { try { return await f(); } catch (e) { return null; } }, ver = n => one(async () => (await this.sp(this.list(n) + '?$select=EnableVersioning')).EnableVersioning === true);
    const [a, b, files] = await Promise.all([ver(this.cfg.locationsList), ver(this.cfg.settingsList), one(() => this.backups())]);
    return { versions: a && b, files };
  },
  async backups() {
    const j = await this.sp(this.files() + '?$select=Name,Length,TimeLastModified&$orderby=Name desc&$top=500'); this.bak.ready = true;
    return j.value.filter(f => BACKUP_NAME.test(f.Name)).sort((x, y) => x.Name < y.Name ? 1 : -1);
  },
  async snapshot() { const was = this._setErr, settings = await this.loadSettings(), err = this._setErr; this._setErr = was; if (err) throw new Error(err); return backupData(await this.loadLocations(), settings); },   // always what SharePoint holds, also what was typed into the list itself
  async writeBackup(label) {
    const name = backupName(label), text = JSON.stringify(await this.snapshot());
    await this.sp(this.files() + "/add(url='" + encodeURIComponent(name) + "',overwrite=true)", { method: 'POST', body: text, type: 'application/octet-stream' });
    this.bak.error = ''; return name;
  },
  async before() {                          // runs ahead of every change; a missing library or a failed copy never stops the work, the setup page says so
    if (this.bak.day !== today()) this.bak.busy = this.bak.busy || (async () => {
      try { const have = await this.backups(); if (!have.some(f => f.Name === backupName())) await this.writeBackup(); this.bak.day = today(); this.tidy(have); }
      catch (e) { this.bak.error = e.status === 404 ? '' : e.message; this.bak.day = today(); }
    })().finally(() => { this.bak.busy = null; });
    if (this.bak.busy) await this.bak.busy;
    clearTimeout(this.bak.timer); if (this.bak.ready) this.bak.timer = setTimeout(() => this.after(), 4000);
  },
  async after() {                           // the state at the end of the day's work
    clearTimeout(this.bak.timer); this.bak.timer = 0; if (!this.bak.ready || this.mode !== 'sharepoint') return;
    try { await this.writeBackup(); } catch (e) { this.bak.error = e.message; }
  },
  flush() { if (this.bak.timer) this.after(); },
  async safety(label) {                     // ahead of replacing or restoring everything: into the library, otherwise as a download
    if (this.mode !== 'sharepoint') { download(backupName(label), JSON.stringify(backupData(S.locs.map(l => Object.assign(clean(l), { cats: l.cats.map(catName) })), S.settings))); return; }
    try { await this.backups(); await this.writeBackup(label); } catch (e) { download(backupName(label), JSON.stringify(await this.snapshot())); }
  },
  async tidy(files) {                       // keeps the newest 60 and the first file of every month; the others go to the recycle bin
    const month = new Set(files.map(f => f.Name).sort().filter((n, i, a) => a.findIndex(x => x.slice(0, 23) === n.slice(0, 23)) === i));
    for (const f of files.slice(60)) if (!month.has(f.Name)) try { await this.sp(this.files(f.Name) + '/recycle()', { method: 'POST' }); } catch (e) { return; }
  },
  readBackup(name) { return this.sp(this.files(name) + '/$value'); },
