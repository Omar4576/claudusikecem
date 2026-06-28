// ===== KESF API CLIENT =====
// Defaults to the local Express backend. Override before this file loads with:
//   window.KESF_API_BASE = 'https://your-api.example.com/api'
// Or at runtime:
//   localStorage.setItem('kesf_api_base', 'http://192.168.1.20:4000/api')

const KESF_API = (() => {
  const TOKEN_KEY = 'kesf_token';

  function defaultBase() {
    const saved = localStorage.getItem('kesf_api_base');
    if (saved) return saved.replace(/\/$/, '');
    if (window.KESF_API_BASE) return window.KESF_API_BASE.replace(/\/$/, '');
    // Production: same origin. Local dev: localhost:4000
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    return isLocal ? 'http://localhost:4000/api' : '/api';
  }

  let baseUrl = defaultBase();

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function setToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }

  async function request(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    let res;
    try {
      res = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers,
        body: options.body && typeof options.body !== 'string'
          ? JSON.stringify(options.body)
          : options.body,
      });
    } catch (networkErr) {
      // fetch() itself threw — DNS failure, CORS block, or nothing listening
      // at baseUrl at all (e.g. this is a static GitHub Pages deploy with no
      // backend running). This is the "no API available" case, not a server
      // error, so give a message that explains that instead of a raw
      // network exception string.
      const err = new Error('Bu xüsusiyyət hazırda əlçatan deyil (server bağlıdır).');
      err.offline = true;
      throw err;
    }

    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await res.json().catch(() => ({})) : {};

    if (!res.ok) {
      // A non-JSON error body (e.g. GitHub Pages' own HTML 404 page,
      // returned because no backend is actually deployed here) means this
      // request never reached a real API at all — surface that plainly
      // instead of a confusing raw HTTP status.
      if (!isJson) {
        const err = new Error('Bu xüsusiyyət hazırda əlçatan deyil (server bağlıdır).');
        err.offline = true;
        err.status = res.status;
        throw err;
      }
      const err = new Error(data.error || `Xəta baş verdi (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function setBaseUrl(nextBaseUrl) {
    baseUrl = nextBaseUrl.replace(/\/$/, '');
    localStorage.setItem('kesf_api_base', baseUrl);
  }

  return { request, getToken, setToken, getBaseUrl: () => baseUrl, setBaseUrl };
})();
