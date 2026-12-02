/* Shared mock data and simulated matching rules. All people are fictional. No real practitioner or member data.
   Rules simulated: language is the only hard filter; every other preference only changes the order (Best fit).
   Nothing here calls a network service. */
const DATA = (function () {
  'use strict';
  const LANGUAGES_POPULAR = ['Arabic', 'Cantonese', 'Farsi', 'Hindi', 'Mandarin', 'Portuguese', 'Spanish', 'Tamil', 'Ukrainian', 'Vietnamese'];
  const LANGUAGES_MORE = [
    'Afrikaans', 'Albanian', 'Amharic', 'Armenian', 'Bengali', 'Bosnian', 'Bulgarian', 'Croatian', 'Czech', 'Dutch',
    'Filipino (Tagalog)', 'Finnish', 'German', 'Greek', 'Gujarati', 'Hebrew', 'Hungarian', 'Italian', 'Japanese', 'Korean',
    'Malay', 'Nepali', 'Polish', 'Punjabi', 'Romanian', 'Russian', 'Serbian', 'Somali', 'Swahili', 'Swedish',
    'Turkish', 'Urdu', 'American Sign Language', 'Langue des signes qu\u00e9b\u00e9coise',
  ];
  const CATEGORIES = [
    { id: 'format', label: 'Modality', weight: 0, required: true, helper: 'Select at least one: Video or Voice.', options: ['Video', 'Voice'] },
    { id: 'language', label: 'Language', weight: 0, required: true, search: 'Search languages',
      helper: 'Select at least one: English or French. You can also select additional languages.',
      options: ['English', 'French'].concat(LANGUAGES_POPULAR, LANGUAGES_MORE) },
    { id: 'availability', label: 'Availability', weight: 1, options: ['Weekday daytime', 'Weekday evening', 'Weekend day', 'Weekend evening'] },
    { id: 'specialty', label: 'Specialty', weight: 2, search: 'Search specialties',
      options: ['Anxiety', 'Body Positivity', 'Chronic illness or pain', 'Continuous displacement or homelessness', 'Depression',
        'Eating Disorders', 'Gender-affirming care (TGNB)', 'Grief and Loss', 'Learning or intellectual disabilities',
        'Life Coaching', 'Parenting', 'Trauma', 'Addiction', 'Anger management', 'Career stress', 'Couples and relationships',
        'Perinatal mental health', 'Sleep', 'Stress', 'Work-life balance'] },
    { id: 'gender', label: 'Gender identity', weight: 1, options: ['Woman', 'Man', 'Non-Binary', 'Trans Woman', 'Trans Man', 'Two-Spirit', 'Genderqueer'] },
    { id: 'designation', label: 'Designation', weight: 0, options: ['Registered Psychotherapist', 'Clinical Counsellor', 'Social Worker', 'Psychologist', 'Marriage and Family Therapist'] },
    { id: 'lived', label: 'Lived experience', weight: 1, search: 'Search lived experience',
      options: ['2SLGBTQIA+ experience', 'Lived experience as a caregiver', 'Lived experience as a person with a disability',
        'Lived experience as a parent', 'Lived experience as an immigrant or refugee', 'Lived experience with addiction recovery',
        'Lived experience with chronic illness', 'Neurodivergent experience'] },
    { id: 'diagnosis', label: 'Diagnosis', weight: 2, search: 'Search diagnoses',
      options: ['Adjustment Disorder', 'ADHD', 'Anxiety Disorder', 'Autism Spectrum Disorder', 'Bipolar Disorder',
        'Borderline Personality Disorder', 'Eating Disorder', 'Major Depressive Disorder', 'Obsessive-Compulsive Disorder',
        'Panic Disorder', 'Post-Traumatic Stress Disorder', 'Social Anxiety Disorder'] },
    { id: 'approach', label: 'Approach to care', weight: 1, search: 'Search approaches',
      options: ['Acceptance and Commitment Therapy', 'Cognitive Behavioural Therapy', 'Dialectical Behaviour Therapy', 'EMDR',
        'Mindfulness-based', 'Narrative therapy', 'Person-centred', 'Psychodynamic', 'Solution-focused', 'Trauma-informed'] },
    { id: 'religion', label: 'Religious or spirituality expertise', weight: 1,
      options: ['Buddhist', 'Christian', 'Hindu', 'Indigenous spirituality', 'Jewish', 'Muslim', 'Sikh', 'Spiritual but not religious'] },
    { id: 'race', label: 'Racial or ethnic background', weight: 1,
      options: ['Black', 'East Asian', 'Indigenous', 'Latin American', 'Middle Eastern or North African', 'South Asian',
        'Southeast Asian', 'White', 'Mixed heritage'] },
  ];
  const DESIGNATION_DISPLAY = { 'Registered Psychotherapist': 'Psychotherapist', 'Social Worker': "Social Worker - Master's" };
  const FIELD = { format: 'format', language: 'languages', availability: 'availability', specialty: 'specialties', gender: 'gender',
    designation: 'designations', lived: 'lived', diagnosis: 'diagnosis', approach: 'approach', religion: 'religion', race: 'race' };
  const INITIAL_STATE = {
    format: ['Video', 'Voice'], language: ['English'], availability: ['Weekday evening'], specialty: ['Anxiety', 'Life Coaching'],
    gender: [], designation: [], lived: [], diagnosis: [], approach: [], religion: [], race: [],
  };
  const RP = 'Registered Psychotherapist', CC = 'Clinical Counsellor', SW = 'Social Worker', PSY = 'Psychologist';
  const FB = 'Weekday daytime', FE = 'Weekday evening', WD = 'Weekend day', WE = 'Weekend evening';
  function c(id, name, pronouns, gender, languages, designations, specialties, avatar, extra) {
    return Object.assign({ id, name, pronouns, gender, languages, designations, specialties, avatar,
      diagnosis: [], approach: [], religion: [], race: [], lived: [], availability: [], format: ['Video', 'Voice'],
      next: '2025-03-04T09:00', effectiveness: 0.6, capacity: 0.6 }, extra);
  }
  /* avatar: [background tone, skin tone, hair tone, hair style] - generic, grayscale, synthetic */
  const COUNSELLORS = [
    c('c01', 'Maren Ellison', 'She/Her', ['Woman'], ['English', 'Spanish', 'Portuguese'], [RP, SW],
      ['Anxiety', 'Life Coaching', 'Grief and Loss', 'Depression'], ['#C9CDCD', '#9AA0A0', '#3A3F3F', 'bob'],
      { availability: [FB, FE], next: '2025-02-26T09:00', effectiveness: 0.9, capacity: 0.9, diagnosis: ['Anxiety Disorder'], approach: ['Mindfulness-based'] }),
    c('c02', 'Tobias Wren', 'He/Him', ['Man'], ['English', 'French'], [RP, CC],
      ['Eating Disorders', 'Anxiety', 'Trauma', 'Life Coaching'], ['#D6D9D9', '#B5BABA', '#2B2F2F', 'short'],
      { availability: [FE, WE], format: ['Video'], next: '2025-02-25T14:00', effectiveness: 0.9, capacity: 0.5 }),
    c('c03', 'Imani Castellan', 'She/Her', ['Woman'], ['English', 'French', 'Italian'], [CC, SW],
      ['Anxiety', 'Life Coaching', 'Body Positivity', 'Trauma'], ['#BFC4C4', '#7E8585', '#1E2222', 'curly'],
      { availability: [FE, WD], next: '2025-02-27T10:30', effectiveness: 0.7, capacity: 0.8 }),
    c('c04', 'Jules Verrault', 'They/Them', ['Non-Binary'], ['French'], [CC, SW],
      ['Life Coaching', 'Parenting', 'Body Positivity'], ['#CED1D1', '#A9AEAE', '#4A4F4F', 'short'],
      { availability: [FB], format: ['Voice'], next: '2025-03-03T11:00', effectiveness: 0.6, capacity: 0.9 }),
    c('c05', 'Priyanka Dovar', 'She/Her', ['Woman'], ['English', 'Hindi', 'Tamil'], [RP],
      ['Gender-affirming care (TGNB)', 'Anxiety', 'Life Coaching', 'Trauma'], ['#D2D5D5', '#8C9292', '#232727', 'long'],
      { availability: [FE, WD], next: '2025-02-28T16:00', effectiveness: 0.85, capacity: 0.4 }),
    c('c06', 'Callum Ardent', 'He/Him', ['Man'], ['English'], [RP, CC],
      ['Anger management', 'Depression', 'Life Coaching', 'Anxiety'], ['#C5CACA', '#AEB3B3', '#5A6060', 'none'],
      { availability: [FE, WD, WE], next: '2025-02-26T11:00', effectiveness: 0.7, capacity: 0.9 }),
    c('c07', 'Noor Alvarez', 'She/Her, They/Them', ['Woman', 'Non-Binary'], ['English', 'French', 'Arabic'], [CC, SW],
      ['Chronic illness or pain', 'Life Coaching', 'Parenting', 'Stress'], ['#D9DCDC', '#979D9D', '#2E3333', 'bob'],
      { availability: [FB, FE, WD], format: ['Voice'], next: '2025-03-01T09:30', effectiveness: 0.8, capacity: 0.5 }),
    c('c08', 'Theo Brandt', 'He/Him', ['Man'], ['English', 'German'], [SW, CC],
      ['Body Positivity', 'Anxiety', 'Continuous displacement or homelessness', 'Learning or intellectual disabilities'], ['#CBCFCF', '#B9BEBE', '#6A7070', 'short'],
      { availability: [FE, WE], next: '2025-03-02T15:00', effectiveness: 0.65, capacity: 0.7 }),
    c('c09', 'Esme Calloway', 'She/Her', ['Woman'], ['English'], [PSY, RP],
      ['Trauma', 'Depression', 'Grief and Loss', 'Anxiety'], ['#D4D7D7', '#8F9595', '#262A2A', 'long'],
      { availability: [FB, FE, WD], next: '2025-02-27T13:00', effectiveness: 0.95, capacity: 0.5 }),
    c('c10', 'Wren Sutherland', 'They/Them', ['Non-Binary'], ['English', 'Spanish'], [SW, CC],
      ['Gender-affirming care (TGNB)', 'Anxiety', 'Body Positivity', 'Depression'], ['#C7CBCB', '#A3A9A9', '#3F4444', 'curly'],
      { availability: [FE, WE], next: '2025-02-28T12:00', effectiveness: 0.75, capacity: 0.6 }),
  ];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ordinal = (n) => { const v = n % 100; return (v >= 11 && v <= 13) ? n + 'th' : n + (['th', 'st', 'nd', 'rd'][n % 10] || 'th'); };
  function nextLabel(iso) {
    const m = iso.match(/(\d+)-(\d+)-(\d+)T(\d+):(\d+)/);
    const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    const h = d.getHours();
    return DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + ordinal(d.getDate()) + ', ' + (h % 12 === 0 ? 12 : h % 12) + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  const hasRequiredLanguage = (l) => l.includes('English') || l.includes('French');
  const hasRequiredFormat = (f) => f.includes('Video') || f.includes('Voice');
  function categoryDraftError(catId, draft) {
    if (catId === 'language' && !hasRequiredLanguage(draft.language)) return 'language';
    if (catId === 'format' && !hasRequiredFormat(draft.format)) return 'modality';
    return null;
  }
  /* Language is the only hard filter. Everything else changes order only. */
  function evaluate(cn, applied) {
    let raw = 0; let meets = 0;
    CATEGORIES.forEach((cat) => {
      const sel = applied[cat.id];
      if (!sel.length) return;
      const hit = sel.filter((v) => cn[FIELD[cat.id]].includes(v));
      if (cat.id === 'language' || cat.id === 'format') { meets += hit.length; return; }
      raw += cat.weight * (hit.length / sel.length);
      meets += hit.length;
    });
    raw += cn.effectiveness + cn.capacity;
    return { c: cn, raw, meets };
  }
  function computeResults(applied, sort) {
    const rows = COUNSELLORS.filter((cn) => applied.language.some((l) => cn.languages.includes(l))).map((cn) => evaluate(cn, applied));
    const byName = (a, b) => a.c.name.localeCompare(b.c.name);
    const byNext = (a, b) => a.c.next.localeCompare(b.c.next) || byName(a, b);
    if (sort === 'next') rows.sort(byNext); else rows.sort((a, b) => (b.raw - a.raw) || byNext(a, b));
    return rows;
  }
  function avatarSvg(av) {
    const [bg, skin, hair, style] = av;
    const hairShape = {
      bob: '<path d="M26 54c-2-22 8-34 24-34s26 12 24 34c-3-8-5-14-6-20-8 4-24 4-36 0-2 6-3 12-6 20z" fill="' + hair + '"/>',
      short: '<path d="M30 40c0-14 8-20 20-20s20 6 20 20c-6-6-12-8-20-8s-14 2-20 8z" fill="' + hair + '"/>',
      long: '<path d="M26 74c-4-30 0-54 24-54s28 24 24 54c-4-6-6-12-6-24-8 4-28 4-36 0 0 12-2 18-6 24z" fill="' + hair + '"/>',
      curly: '<g fill="' + hair + '"><circle cx="30" cy="38" r="9"/><circle cx="40" cy="28" r="10"/><circle cx="52" cy="26" r="10"/><circle cx="64" cy="30" r="10"/><circle cx="71" cy="42" r="8"/></g>',
      none: '',
    }[style] || '';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 128"><rect width="100" height="128" fill="' + bg + '"/>' +
      '<path d="M8 128c2-26 20-38 42-38s40 12 42 38z" fill="#6E7575"/><rect x="43" y="74" width="14" height="20" fill="' + skin + '"/>' +
      '<ellipse cx="50" cy="52" rx="19" ry="23" fill="' + skin + '"/>' + hairShape + '</svg>');
  }
  return { CATEGORIES, COUNSELLORS, INITIAL_STATE, DESIGNATION_DISPLAY, computeResults, categoryDraftError, nextLabel, avatarSvg };
})();
