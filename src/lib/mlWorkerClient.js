'use client';

const CACHE_KEY = 'sigap-ml-cache-v2';

let worker = null;
let requestId = 0;
const pending = new Map();

function getWorker() {
  if (typeof window === 'undefined') return null;
  if (!worker) {
    worker = new Worker(new URL('../workers/ml.worker.js', import.meta.url));
    worker.onmessage = (event) => {
      const { type, id, payload } = event.data;

      if (type === 'PROGRESS') {
        const progressHandler = pending.get('__progress__');
        if (progressHandler) progressHandler(payload);
        return;
      }

      if (id !== undefined && pending.has(id)) {
        const { resolve, reject } = pending.get(id);
        pending.delete(id);

        if (type === 'ERROR') {
          reject(new Error(payload.message));
        } else {
          resolve({ type, payload });
        }
      }
    };

    worker.onerror = (err) => {
      pending.forEach(({ reject }) => reject(err));
      pending.clear();
    };
  }
  return worker;
}

function sendMessage(type, payload = {}) {
  return new Promise((resolve, reject) => {
    const w = getWorker();
    if (!w) {
      reject(new Error('Web Worker tidak tersedia'));
      return;
    }
    const id = ++requestId;
    pending.set(id, { resolve, reject });
    w.postMessage({ type, id, payload });
  });
}

export function setProgressHandler(handler) {
  if (handler) {
    pending.set('__progress__', handler);
  } else {
    pending.delete('__progress__');
  }
}

export function loadCachedMetrics() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveCachedMetrics(data) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // sessionStorage full or unavailable — ignore
  }
}

export async function trainViaWorker(weights, { computeImportance = false, onProgress, timeoutMs = 30000 } = {}) {
  setProgressHandler(onProgress || null);
  try {
    const response = await Promise.race([
      sendMessage('TRAIN', { weights, computeImportance }),
      new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Worker timeout — switching to fallback')), timeoutMs);
      }),
    ]);
    const result = response.payload;
    saveCachedMetrics({
      metrics: result.metrics,
      featureImportance: result.featureImportance,
      weights: result.weights,
      trainedAt: Date.now(),
    });
    return result;
  } finally {
    setProgressHandler(null);
  }
}

export async function computeImportanceViaWorker() {
  const response = await sendMessage('COMPUTE_IMPORTANCE');
  return response.payload.featureImportance;
}

export async function predictViaWorker(inputData) {
  const response = await sendMessage('PREDICT', { inputData });
  return response.payload.result;
}

export async function explainViaWorker(siswa) {
  const response = await sendMessage('EXPLAIN', { siswa });
  return response.payload.explanations;
}

export function terminateWorker() {
  if (worker) {
    worker.terminate();
    worker = null;
  }
  pending.clear();
}
