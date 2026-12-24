import type { AiToolType, BibleTranslation } from '../types';

export interface RunAiToolParams {
  tool: AiToolType;
  title?: string;
  scriptureRef?: string;
  theme?: string;
  content?: string;
  durationMinutes?: number;
  weeks?: number;
  translation?: BibleTranslation;
}

export async function runAiTool(params: RunAiToolParams): Promise<string> {
  const response = await fetch('/api/ai/tool', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!response.ok) {
    throw new Error(data.error || "Impossible d'obtenir une réponse de l'assistant IA.");
  }
  if (!data.text) {
    throw new Error("Réponse vide de l'assistant IA.");
  }
  return data.text;
}

export async function sendAiChat(
  messages: Array<{ role: 'user' | 'assistant'; text: string }>,
  context?: { title?: string; scriptureRef?: string; translation?: BibleTranslation },
): Promise<string> {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, context }),
  });

  const data = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!response.ok) {
    throw new Error(data.error || "Impossible de joindre l'assistant homilétique.");
  }
  if (!data.text) {
    throw new Error("Réponse vide de l'assistant homilétique.");
  }
  return data.text;
}
