import type { NoteCategory, SeriesStatus, SermonStatus } from '../types';

export function buildSampleWorkspace() {
  const suffix = Date.now().toString(36).slice(-5);
  const serJean = `ser_jean_${suffix}`;
  const serPsaumes = `ser_ps_${suffix}`;
  const srmCep = `srm_cep_${suffix}`;
  const srmPaix = `srm_paix_${suffix}`;
  const srmRefuge = `srm_ref_${suffix}`;

  const nextSunday = new Date();
  nextSunday.setDate(nextSunday.getDate() + ((7 - nextSunday.getDay()) % 7 || 7));
  const twoWeeks = new Date(nextSunday);
  twoWeeks.setDate(twoWeeks.getDate() + 7);
  const lastSunday = new Date(nextSunday);
  lastSunday.setDate(lastSunday.getDate() - 7);

  const iso = (d: Date) => d.toISOString().slice(0, 10);

  return {
    series: [
      {
        id: serJean,
        title: 'Les paroles de la chambre haute',
        description:
          'Parcours expositif des chapitres 13 à 17 de l’Évangile selon Jean : l’intimité avec le Christ, la paix et l’envoi dans le monde.',
        scriptureScope: 'Jean 13–17',
        status: 'en_cours' as SeriesStatus,
      },
      {
        id: serPsaumes,
        title: 'Psaumes de la confiance',
        description:
          'Trois méditations pour traverser les saisons d’incertitude avec une espérance lucide et priante.',
        scriptureScope: 'Psaumes 23, 46, 121',
        status: 'planifiee' as SeriesStatus,
      },
    ],
    sermons: [
      {
        id: srmCep,
        title: 'Demeurer pour porter du fruit',
        scriptureRef: 'Jean 15.1-8',
        seriesId: serJean,
        status: 'pret' as SermonStatus,
        scheduledDate: iso(nextSunday),
        estimatedMinutes: 30,
        summary:
          'La fécondité spirituelle ne naît pas de l’effort crispé, mais d’une communion persévérante avec le vrai cep.',
        pulpitNotes:
          'Ralentir au verset 5 (« sans moi vous ne pouvez rien faire »). Silence de 5 secondes avant la conclusion.',
        tags: ['Jean', 'Communion', 'Fruit'],
        content: `## Introduction

Nous vivons dans une culture de la performance où la valeur d'une vie se mesure à ce qu'elle produit. Pourtant, au soir même de sa Passion, Jésus choisit une image agricole d'une simplicité déroutante : un cep et des sarments.

> « Demeurez en moi, et je demeurerai en vous. Comme le sarment ne peut de lui-même porter du fruit, s'il ne demeure attaché au cep, ainsi vous ne le pouvez non plus, si vous ne demeurez en moi. » — Jean 15.4

**Idée maîtresse :** Le fruit durable n'est jamais une conquête de la volonté isolée ; il est la conséquence naturelle d'un attachement quotidien au Christ.

## 1. L'émondage n'est pas un rejet, mais une promesse

Au verset 2, le Père est présenté comme le vigneron attentif. Il ne taille pas la vigne par indifférence ou colère, mais pour orienter toute la sève vers les grappes à venir.

- Les saisons de retranchement préparent une fécondité plus vraie.
- La Parole elle-même opère ce discernement doux (v. 3).
- Ce qui est élagué libère notre attention pour l'essentiel.

## 2. Demeurer : un verbe de présence, non d'agitation

Le verbe grec **menô** (demeurer, rester, habiter) revient dix fois en onze versets. Il évoque la constance tranquille d'une demeure plutôt que le passage pressé d'un visiteur.

- Demeurer par la lecture méditative des Écritures.
- Demeurer par la prière qui confie les peurs avant d'exiger des solutions.
- Demeurer dans la fidélité des petits gestes d'amour.

## 3. Une fécondité qui glorifie le Père

Le fruit que le Père attend (v. 8) ne sert pas à gonfler notre réputation : il manifeste la bonté de la source. Une vie greffée sur le Christ devient sobrement hospitalière, paisible et courageuse.

## Conclusion & prière

Avant d'ajouter une tâche à votre semaine, demandez-vous simplement : *à quel cep ma sève est-elle reliée aujourd'hui ?*

Seigneur, apprends-nous à rester près de toi dans la confiance, afin que ta vie porte en nous ce qui te rend gloire. Amen.`,
      },
      {
        id: srmPaix,
        title: 'La paix qui n’ignore pas la tempête',
        scriptureRef: 'Jean 14.27',
        seriesId: serJean,
        status: 'preparation' as SermonStatus,
        scheduledDate: iso(twoWeeks),
        estimatedMinutes: 28,
        summary:
          'Découvrir la différence entre l’apaisement fragile du monde et la paix offerte par Jésus au cœur de l’inquiétude.',
        pulpitNotes: 'Vérifier la citation d’Augustin sur le repos du cœur.',
        tags: ['Paix', 'Espérance'],
        content: `## Introduction

Lorsque Jésus dit « Je vous laisse la paix », il n'est pas assis dans un jardin calme loin de toute menace : il marche vers Gethsémané.

> « Je vous laisse la paix, je vous donne ma paix. Je ne vous donne pas comme le monde donne. Que votre cœur ne se trouble point, et ne s'alarme point. » — Jean 14.27

## 1. Ce que le monde appelle la paix

Le monde propose l'absence de conflit ou l'oubli passager. Cette paix dépend des circonstances et s'effondre au premier contretemps.

## 2. La paix que le Christ dépose en héritage

Le **shalôm** biblique ne nie pas la douleur : il ancre l'âme dans la fidélité de Dieu.

*(Compléter le 3e point et les illustrations avec l'assistant homilétique.)*`,
      },
      {
        id: srmRefuge,
        title: 'Un abri qui ne tremble pas',
        scriptureRef: 'Psaume 46.1-12',
        seriesId: serPsaumes,
        status: 'preche' as SermonStatus,
        scheduledDate: iso(lastSunday),
        estimatedMinutes: 32,
        summary:
          'Au milieu des bouleversements, la présence de Dieu demeure le centre immobile de notre confiance.',
        pulpitNotes: 'Message bien reçu ; reprendre la question finale pour le groupe de maison.',
        tags: ['Psaumes', 'Confiance'],
        content: `## Idée maîtresse

Notre sécurité ne tient pas à la stabilité des montagnes, mais à la présence fidèle du Dieu qui habite au milieu de son peuple.

> « Arrêtez, et sachez que je suis Dieu. » — Psaume 46.11

## 1. Quand la terre elle-même vacille (v. 2-4)
## 2. Le fleuve silencieux de sa présence (v. 5-8)
## 3. L'appel à déposer les armes intérieures (v. 9-12)`,
      },
    ],
    notes: [
      {
        id: `not_meno_${suffix}`,
        title: 'Le verbe grec « menô » dans Jean 15',
        scriptureRef: 'Jean 15.4-7',
        category: 'exegese' as NoteCategory,
        content:
          'Le verbe **menô** (μένω) signifie demeurer, rester, habiter durablement. Chez Jean, il exprime une réciprocité personnelle : le disciple demeure dans la parole et l’amour du Christ, comme le Christ demeure dans l’amour du Père. La répétition rythmée (10 occurrences en 11 versets) souligne que la vie chrétienne est d’abord une relation d’habitation.',
        source: 'Lexique grec-français du Nouveau Testament',
        sermonId: srmCep,
        tags: ['Grec', 'Jean 15'],
      },
      {
        id: `not_vigne_${suffix}`,
        title: 'La taille hivernale du vigneron',
        scriptureRef: 'Jean 15.2',
        category: 'illustration' as NoteCategory,
        content:
          'En février, un vignoble paraît presque nu après le passage du sécateur. Pourtant, pour le vigneron expérimenté, laisser trop de bois épuiserait la souche et ne donnerait que de petites grappes acides. La taille est un acte de confiance dans le printemps à venir.',
        source: 'Observation personnelle — Bourgogne',
        sermonId: srmCep,
        tags: ['Vigne', 'Saisons'],
      },
      {
        id: `not_augustin_${suffix}`,
        title: 'Le repos du cœur chez Augustin',
        scriptureRef: 'Psaume 46.11',
        category: 'citation' as NoteCategory,
        content:
          '« Tu nous as faits pour toi, Seigneur, et notre cœur est sans repos tant qu’il ne demeure en toi. » Une phrase limpide pour ouvrir ou conclure une prédication sur la paix intérieure.',
        source: 'Saint Augustin, Les Confessions, I, 1',
        sermonId: srmPaix,
        tags: ['Pères de l’Église', 'Paix'],
      },
      {
        id: `not_shalom_${suffix}`,
        title: 'Portée du mot « shalôm »',
        scriptureRef: 'Jean 14.27',
        category: 'theme' as NoteCategory,
        content:
          'Le terme hébreu **shalôm** dépasse la simple absence de guerre : il évoque la plénitude, l’intégrité, la réconciliation avec Dieu, avec soi-même et avec le prochain. Jésus reprend ce salut familier pour lui donner une densité nouvelle à la veille de la croix.',
        source: 'Dictionnaire de théologie biblique',
        sermonId: srmPaix,
        tags: ['Hébreu', 'Paix'],
      },
      {
        id: `not_silence_${suffix}`,
        title: 'L’importance du silence en chaire',
        scriptureRef: 'Ecclésiaste 3.7',
        category: 'reflexion' as NoteCategory,
        content:
          'Trois secondes de silence après un verset fort permettent à l’auditoire d’entendre réellement le texte plutôt que de courir après la phrase suivante. La parole respire autant par ses pauses que par ses accents.',
        source: 'Carnet d’atelier homilétique',
        sermonId: '',
        tags: ['Rhétorique', 'Chaire'],
      },
    ],
  };
}
