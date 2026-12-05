/**
 * Minimal Ollama chat client for Rover with an optional fallback model.
 * Order: OLLAMA_URL/OLLAMA_MODEL → OLLAMA_FALLBACK_URL/OLLAMA_FALLBACK_MODEL → offline.
 */
import { env } from '../../config/env.js';

export interface ChatTurn {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface Target {
  url: string;
  model: string;
  headers: Record<string, string>;
}

function isLocal(url: string) {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(url);
}

/** Cloudflare Access keys are only ever sent to remote servers, never to a local Ollama. */
function headersFor(url: string): Record<string, string> {
  return !isLocal(url) && env.OLLAMA_CF_CLIENT_ID && env.OLLAMA_CF_CLIENT_SECRET
    ? { 'CF-Access-Client-Id': env.OLLAMA_CF_CLIENT_ID, 'CF-Access-Client-Secret': env.OLLAMA_CF_CLIENT_SECRET }
    : {};
}

function targets(): Target[] {
  const list: Target[] = [];
  const main = env.OLLAMA_URL.replace(/\/+$/, '');
  list.push({ url: main, model: env.OLLAMA_MODEL, headers: headersFor(main) });
  if (env.OLLAMA_FALLBACK_URL) {
    const url = env.OLLAMA_FALLBACK_URL.replace(/\/+$/, '');
    if (url !== main) list.push({ url, model: env.OLLAMA_FALLBACK_MODEL ?? env.OLLAMA_MODEL, headers: headersFor(url) });
  }
  return list;
}

/** Returns the model's answer and which model gave it, or null when every target failed. */
export async function chatWithFallback(messages: ChatTurn[]): Promise<{ content: string; model: string } | null> {
  for (const t of targets()) {
    try {
      const res = await fetch(`${t.url}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...t.headers },
        body: JSON.stringify({
          model: t.model,
          messages,
          stream: false,
          options: { temperature: 0.6, top_p: 0.9, num_predict: 400 },
        }),
        signal: AbortSignal.timeout(env.OLLAMA_TIMEOUT_MS),
        redirect: 'manual', // a redirect means Cloudflare wants a login: treat as unreachable
      });
      if (!res.ok) {
        console.warn(`[rover] ${t.url} answered ${res.status}${res.status >= 300 && res.status < 400 ? ' (Cloudflare login redirect: check OLLAMA_CF_CLIENT_ID/SECRET in .env.local)' : ''}`);
        continue;
      }
      const data = (await res.json()) as { message?: { content?: string } };
      const content = data.message?.content?.trim();
      if (content) return { content, model: t.model };
    } catch (err) {
      console.warn(`[rover] ${t.url} unreachable: ${(err as Error).message}`);
    }
  }
  return null;
}

let cached: { at: number; value: { available: boolean; model: string | null } } | null = null;

/** Quick reachability check (cached for 30 seconds). */
export async function status(): Promise<{ available: boolean; model: string | null }> {
  if (cached && Date.now() - cached.at < 30_000) return cached.value;
  let value: { available: boolean; model: string | null } = { available: false, model: null };
  for (const t of targets()) {
    try {
      const res = await fetch(`${t.url}/api/tags`, { headers: t.headers, signal: AbortSignal.timeout(5000), redirect: 'manual' });
      if (res.ok) {
        value = { available: true, model: t.model };
        break;
      }
    } catch {
      // try the next target
    }
  }
  cached = { at: Date.now(), value };
  return value;
}
