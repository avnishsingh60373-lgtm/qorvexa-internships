import { apiFetch } from './api';

let cachedSettings = null;
let inflightPromise = null;
let cachedAt = 0;
const TTL_MS = 60 * 1000;

export function getPublicSettingsCached() {
  if (cachedSettings && Date.now() - cachedAt < TTL_MS) {
    return Promise.resolve(cachedSettings);
  }
  if (inflightPromise) return inflightPromise;
  inflightPromise = apiFetch('/public/settings')
    .then((data) => {
      cachedSettings = data;
      cachedAt = Date.now();
      return data;
    })
    .finally(() => {
      inflightPromise = null;
    });
  return inflightPromise;
}
