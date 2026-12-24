import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const SYSTEM_BASE = `Tu es un conseiller homilétique, théologien biblique et éditeur de sermons francophone de très haut niveau.
Ton ton est rigoureux, clair, pastoral, sobre et profondément respectueux du texte biblique.
Tu rédiges exclusivement en français naturel, soigné et prêt à être utilisé en préparation de prédication.
Utilise un formatage Markdown propre (titres ##, sous-titres ###, listes à puces, citations > et gras **...**) sans jamais inclure de méta-commentaire sur l'IA ni de préambule inutile.`;

const ToolRequestSchema = z.object({
  tool: z.enum([
    'outline',
    'exegesis',
    'illustrations',
    'application',
    'refine',
    'enrich_note',
    'series_plan',
    'group_guide',
    'titles',
  ]),
  title: z.string().max(240).optional().default(''),
  scriptureRef: z.string().max(200).optional().default(''),
  theme: z.string().max(400).optional().default(''),
  content: z.string().max(30000).optional().default(''),
  durationMinutes: z.number().int().min(5).max(120).optional().default(30),
  weeks: z.number().int().min(2).max(12).optional().default(4),
  translation: z.string().max(20).optional().default('LSG'),
});

const ChatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().min(1).max(8000),
      }),
    )
    .min(1)
    .max(20),
  context: z
    .object({
      title: z.string().max(200).optional(),
      scriptureRef: z.string().max(160).optional(),
      translation: z.string().max(20).optional(),
    })
    .optional(),
});

function buildToolPrompt(input: z.infer<typeof ToolRequestSchema>): string {
  const ref = input.scriptureRef || 'passage à préciser';
  const title = input.title || 'Prédication sans titre';
  const translation = input.translation || 'LSG';
  const excerpt = input.content ? input.content.slice(0, 8000) : '';

  switch (input.tool) {
    case 'outline':
      return `Propose un plan homilétique structuré, fidèle au texte et équilibré pour une prédication d'environ ${input.durationMinutes} minutes.
Titre de travail : ${title}
Passage biblique : ${ref} (traduction de référence : ${translation})
Angle ou thème : ${input.theme || 'Exposition fidèle au texte'}
${excerpt ? `Notes existantes :\n${excerpt}\n` : ''}
Structure attendue :
- **Idée maîtresse** (une phrase mémorable et ancrée dans le texte)
- **Introduction** (accroche, tension existentielle et pont vers le texte — durée estimée)
- **Développement en 3 mouvements** (chacun avec versets exacts, explication, angle pastoral et transition)
- **Conclusion & appel** (synthèse, écho à l'introduction et prière courte)`;

    case 'exegesis':
      return `Réalise une fiche d'exégèse claire et rigoureuse pour la préparation de chaire.
Passage biblique : ${ref} (traduction : ${translation})
Thème du sermon : ${input.theme || title}
${excerpt ? `Contexte du brouillon :\n${excerpt}\n` : ''}
Inclus :
- **Contexte historique et littéraire** (auteur, destinataires, place dans le livre)
- **Structure du passage** (découpage logique des versets)
- **Mots clés hébreux ou grecs** (3 à 4 termes translittérés avec nuance exacte et portée théologique)
- **Renvois bibliques pertinents** (Ancien et Nouveau Testament)
- **Point de vigilance exégétique** (ce qu'il faut éviter de faire dire au texte)`;

    case 'illustrations':
      return `Propose 3 illustrations concrètes, sobres et percutantes (sans clichés usés) pour éclairer cette prédication.
Titre : ${title}
Passage biblique : ${ref}
Angle ou thème : ${input.theme || 'Fidélité au passage'}
${excerpt ? `Extrait du manuscrit :\n${excerpt}\n` : ''}
Pour chaque illustration, donne :
- Un titre court
- Le récit en 4 à 6 phrases vivantes
- Le type (vie quotidienne, histoire/littérature, observation contemporaine)
- Le lien précis avec la vérité du texte biblique`;

    case 'application':
      return `Rédige des applications pastorales concrètes et nuancées pour l'assemblée.
Titre : ${title}
Passage biblique : ${ref}
Angle : ${input.theme || 'Mise en pratique quotidienne'}
${excerpt ? `Manuscrit ou notes :\n${excerpt}\n` : ''}
Inclus :
- **Pour le cœur** (attitude intérieure à cultiver)
- **Pour le quotidien** (3 gestes concrets pour la semaine)
- **Pour la communauté** (comment l'Église incarne ce texte)
- **Questions de méditation personnelle** (3 questions ouvertes)`;

    case 'refine':
      return `Relis et améliore ce brouillon de prédication pour la lecture à voix haute en chaire.
Titre actuel : ${title}
Passage biblique : ${ref}
${input.theme ? `Intention particulière : ${input.theme}\n` : ''}
Texte à réviser :
${excerpt || '(Aucun texte fourni — propose une introduction et des transitions modèles pour ce passage.)'}

Fournis :
- **Diagnostic rapide** (forces et axes de clarté/rythme en 3 points)
- **3 suggestions de transitions fluides** entre les idées
- **Version retravaillée du début (accroche + proposition centrale)** plus vive et orale`;

    case 'titles':
      return `Propose 6 titres de prédication sobres, mémorables et fidèles au passage biblique.
Passage : ${ref}
Sujet ou idée centrale : ${input.theme || title}
${excerpt ? `Extrait :\n${excerpt.slice(0, 2000)}\n` : ''}
Présente 2 titres classiques/expositifs, 2 titres contemporains et 2 titres poétiques/évocateurs, chacun suivi d'un sous-titre court.`;

    case 'enrich_note':
      return `Approfondis cette note biblique avec une analyse concise, des parallèles scripturaires et une piste d'usage en prédication.
Titre de la note : ${title}
Référence : ${ref}
Contenu initial :
${excerpt || input.theme}

Structure :
- **Synthèse théologique**
- **Textes parallèles** (3 à 4 références expliquées brièvement)
- **Lien avec l'ensemble de l'Écriture**
- **Piste pour la chaire ou l'enseignement**`;

    case 'series_plan':
      return `Conçois un plan de série de prédications de ${input.weeks} semaines cohérent et progressif.
Titre de la série : ${title || input.theme}
Étendue biblique ou thème : ${ref} — ${input.theme}
Traduction : ${translation}

Pour chaque semaine (1 à ${input.weeks}), indique :
- **Titre de la prédication**
- **Passage biblique précis**
- **Idée maîtresse en une phrase**
- **Objectif pastoral**`;

    case 'group_guide':
      return `Crée un guide d'étude prêt à partager pour un groupe de maison à partir de cette prédication.
Titre : ${title}
Passage biblique : ${ref} (traduction : ${translation})
${excerpt ? `Contenu de la prédication :\n${excerpt}\n` : `Thème : ${input.theme}\n`}

Structure :
- **Résumé du message** (3 à 4 phrases)
- **Question d'ouverture** (brise-glace bienveillant)
- **Observation & compréhension** (3 questions ancrées dans le texte)
- **Mise en pratique** (2 questions personnelles et concrètes)
- **Sujets de prière** (3 pistes)`;
  }
}

function formatAiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: "La clé API Gemini n'est pas configurée dans l'environnement du serveur.",
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Quota IA temporairement atteint. Réessayez dans un instant ou vérifiez votre forfait dans Settings > Secrets.',
    };
  }
  if (lower.includes('403') || lower.includes('api_key_invalid') || lower.includes('permission_denied')) {
    return {
      status: 403,
      message: 'La clé API Gemini semble invalide. Vérifiez-la dans le panneau Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: `Erreur lors de la génération IA : ${raw}`,
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/tool', async (req, res) => {
    const parsed = ToolRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Requête invalide.', details: parsed.error.flatten() });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "La clé API Gemini n'est pas configurée. Vérifiez le panneau Settings > Secrets.",
      });
      return;
    }

    try {
      const prompt = buildToolPrompt(parsed.data);
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: SYSTEM_BASE,
        input: prompt,
        generation_config: {
          thinking_level: parsed.data.tool === 'exegesis' || parsed.data.tool === 'series_plan' ? 'medium' : 'low',
        },
        store: false,
      });

      const text = interaction.output_text?.trim() || '';
      if (!text) {
        res.status(502).json({ error: "Le modèle n'a retourné aucun texte." });
        return;
      }

      res.json({ text, tool: parsed.data.tool });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const parsed = ChatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Conversation invalide.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "La clé API Gemini n'est pas configurée. Vérifiez le panneau Settings > Secrets.",
      });
      return;
    }

    try {
      const ctx = parsed.data.context;
      const contextLine =
        ctx && (ctx.title || ctx.scriptureRef)
          ? `\nContexte actif : sermon « ${ctx.title || 'Sans titre'} », passage ${ctx.scriptureRef || 'non défini'}, traduction ${ctx.translation || 'LSG'}.`
          : '';

      const transcript = parsed.data.messages
        .map((m) => `${m.role === 'user' ? 'Prédicateur' : 'Conseiller'} : ${m.text}`)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${SYSTEM_BASE}${contextLine}\nRéponds directement à la dernière demande du prédicateur en tenant compte de l'historique ci-dessus.`,
        input: transcript,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const text = interaction.output_text?.trim() || '';
      if (!text) {
        res.status(502).json({ error: "Aucune réponse générée." });
        return;
      }

      res.json({ text });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chaire server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
