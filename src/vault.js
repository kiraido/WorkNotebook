'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const allowed = /^(daily|before-restore)-(\d{4}-\d{2}-\d{2})(?:-\d{13}-[a-f0-9]{8})?\.json$/;
function calendarDate(d) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
// Only touch files produced by this application, in a private per-user folder.
function createVault(dir, clock = () => new Date()) {
  let tail = Promise.resolve();
  const enqueue = (operation) => {
    const result = tail.then(operation);
    tail = result.catch(() => {});
    return result;
  };
  async function files() {
    await fs.mkdir(dir, { recursive: true });
    const list = await fs.readdir(dir, { withFileTypes: true });
    return list.filter((e) => e.isFile() && allowed.test(e.name)).map((e) => e.name);
  }
  function save(json, before = false) {
    const at = clock();
    return enqueue(async () => {
      if (typeof json !== 'string' || json.length > 24 * 1024 * 1024) throw Error('Invalid size');
      const snapshot = JSON.parse(json);
      if (
        snapshot.version !== 2 ||
        !snapshot.data ||
        Array.isArray(snapshot.data) ||
        typeof snapshot.data !== 'object'
      )
        throw Error('Invalid snapshot');
      const date = calendarDate(at);
      const name = before
        ? 'before-restore-' + date + '-' + at.getTime() + '-' + randomUUID().slice(0, 8) + '.json'
        : 'daily-' + date + '.json';
      const list = await files();
      const temp = path.join(dir, '.tmp-' + randomUUID());
      try {
        await fs.writeFile(temp, json, { flag: 'wx', encoding: 'utf8', mode: 0o600 });
        await fs.rename(temp, path.join(dir, name));
      } catch (e) {
        await fs.unlink(temp).catch(() => {});
        throw e;
      }
      const cutoff = new Date(at);
      cutoff.setDate(cutoff.getDate() - 29);
      for (const old of list)
        if (allowed.exec(old)[2] < calendarDate(cutoff)) await fs.unlink(path.join(dir, old));
      return name;
    });
  }
  function list() {
    return enqueue(async () => {
      const result = [];
      for (const name of await files()) {
        const stat = await fs.stat(path.join(dir, name));
        result.push({ name, modified: stat.mtimeMs, size: stat.size });
      }
      return result.sort((a, b) => b.modified - a.modified);
    });
  }
  function read(name) {
    return enqueue(async () => {
      if (typeof name !== 'string' || !allowed.test(name) || !(await files()).includes(name))
        throw Error('Unknown backup');
      const file = path.join(dir, name);
      if ((await fs.stat(file)).size > 24 * 1024 * 1024) throw Error('Invalid size');
      return fs.readFile(file, 'utf8');
    });
  }
  return { save, list, read, flush: () => tail };
}
module.exports = { createVault };
