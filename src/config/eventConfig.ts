import singingStageImage from '../assets/images/activity_singing_stage_1795754517337.jpg';
import danceInclusiveImage from '../assets/images/activity_dance_inclusive_1795801103271.jpg';
import actingInclusiveImage from '../assets/images/activity_acting_inclusive_1795801102126.jpg';

export type ActivityId = 'singing' | 'dance' | 'acting';

export interface ActivityConfig {
  id: ActivityId;
  indexLabel: string;
  title: string;
  subtitle: string;
  tagline: string;
  description: string;
  image: string;
  imageAlt: string;
  accentToken: 'violet' | 'cyan' | 'magenta';
  formats: string[];
  stageGuide: string;
  durationPlaceholder: string;
  requiresAudioSubmission: boolean;
  audioReminderText?: string;
}

export interface NoticeItem {
  id: string;
  title: string;
  category: 'Schedule' | 'Registration' | 'Guidelines';
  dateLabel: string;
  summary: string;
  documentLabel?: string;
  documentFilename?: string;
  documentBody?: string;
}

export interface TeamMemberPlaceholder {
  id: string;
  initials: string;
  displayName: string;
  role: string;
  responsibility: string;
  description: string;
  photoUrl?: string;
  photoFit?: 'cover-top' | 'zoom-out';
}

export interface FacultyMember {
  id: string;
  initials: string;
  displayName: string;
  designation?: string;
  secondaryRole?: string;
  photoUrl?: string;
}

/**
 * UTKARSH MEMORIES — SHARED GOOGLE DRIVE FOLDER URL
 * Replace the placeholder below with your real HTTPS Google Drive folder link
 * (e.g. https://drive.google.com/drive/folders/<folder-id>) to activate direct new-tab access.
 * Note: "Anyone with the link – Viewer" makes the folder viewable by anyone who obtains the link.
 */
export const UTKARSH_MEMORIES_DRIVE_URL =
  'https://drive.google.com/drive/folders/REPLACE_WITH_UTKARSH_MEMORIES_FOLDER_ID';

const ASSET_BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.BASE_URL : '/';

export const UTKARSH_STUDENT_INVITATION_URL = `${ASSET_BASE_URL}assets/aistudio/Student__Invitation_5dab13d4.jpeg`;
export const UTKARSH_FACULTY_INVITATION_URL = `${ASSET_BASE_URL}assets/aistudio/Utkarsh_Faculty_Invitation_30e4b8ee.html`;
export const UTKARSH_BOYS_DRESS_CODE_URL = `${ASSET_BASE_URL}assets/aistudio/Dress_code_456f481d.jpeg`;
export const UTKARSH_GIRLS_DRESS_CODE_URL = `${ASSET_BASE_URL}assets/aistudio/Dress_code_girl_0ac55def.jpeg`;

/**
 * CENTRALIZED EVENT CONFIGURATION
 * UTKARSH — Freshers' Party 2026 · M.A. Education Technology
 * NCERT – Regional Institute of Education, Nellore
 */
export const EVENT_CONFIG = {
  brand: {
    title: 'UTKARSH',
    year: '2026',
    shortTitle: 'UTKARSH 2026',
    eventContext: "Freshers' Party 2026",
    fullTitle: "UTKARSH — Freshers' Party 2026",
    name: "UTKARSH — Freshers' Party 2026",
    welcomePrefix: 'Welcome to',
    tagline: 'New Faces. New Stories. One Unforgettable Celebration.',
    editionLabel: 'M.A. Education Technology',
    institution: 'NCERT – Regional Institute of Education, Nellore',
    institutionShort: 'Regional Institute of Education, Nellore',
    programme: 'M.A. Education Technology',
    organisingBatch: '2025–2027',
    welcomingBatch: '2026–2028',
    organizer: 'M.A. Education Technology · Batch 2025–2027',
    closingNote:
      'Organised by M.A. Education Technology Batch 2025–2027 to warmly welcome Batch 2026–2028 at NCERT – Regional Institute of Education, Nellore.',
  },

  hero: {
    welcomeLead:
      'Step into your first chapter at NCERT – Regional Institute of Education, Nellore. A vibrant day of live vocals, choreography, stage storytelling, and lasting friendships awaits Batch 2026–2028.',
    primaryCta: 'Explore Activities',
    secondaryCta: 'View Invitation',
    floatingHeadlineLines: ['Welcome', 'to', 'UTKARSH'] as const,
  },

  details: {
    date: '4 December 2026',
    time: '10 AM Onward',
    venueName: 'Seminar Hall (106)',
    previousVenueName: 'Room Number 107',
    venueInstitution: 'Regional Institute of Education, Nellore',
    venueFull: 'Seminar Hall (106), Regional Institute of Education, Nellore',
    venueFinalNote:
      'Venue updated from Room Number 107 to Seminar Hall (106), Regional Institute of Education, Nellore. Seminar Hall (106) is the final confirmed venue — please follow this updated venue even though the integrated invitation card still displays Room 107.',
    venueShortStarNote:
      'Venue updated from Room Number 107 to Seminar Hall (106) — Final Confirmed Venue.',
  },

  welcome: {
    eyebrow: 'Welcome, Batch 2026–2028',
    heading: 'Your campus story begins under the stage lights.',
    paragraphs: [
      'Stepping into a new academic chapter brings fresh faces, inspiring corridors, and the excitement of a brand-new journey. Organised by Batch 2025–2027, UTKARSH turns classmates into lifelong friends.',
      'Whether you love holding the microphone, owning the dance floor, bringing a script to life, or cheering from the front row, there is a place for your voice at UTKARSH — Freshers\' Party 2026.',
    ],
  },

  highlights: [
    {
      label: 'Event Date',
      value: '4 December 2026',
      note: 'Mark your calendar for UTKARSH — Freshers\' Party 2026.',
    },
    {
      label: 'Programme Time',
      value: '10 AM Onward',
      note: 'Join us from 10 AM onward for the inaugural welcome and stage showcase.',
    },
    {
      label: 'Venue',
      value: 'Seminar Hall (106)',
      previousValue: 'Room Number 107',
      note: 'Updated from Room Number 107. Equipped with stage lighting, sound, and acoustics for live cultural performances.',
    },
    {
      label: 'Organising & Welcoming Batches',
      value: 'Batch 2025–2027 → Batch 2026–2028',
      note: 'Organised by Batch 2025–2027 to warmly welcome the incoming Batch 2026–2028.',
    },
    {
      label: 'Main Attractions',
      value: 'Singing, Dance, Acting & Freshers Spotlight',
      note: 'Curated cultural performances, interactive ice-breakers, and celebratory moments on stage.',
    },
  ],

  activities: [
    {
      id: 'singing',
      indexLabel: '01',
      title: 'Singing',
      subtitle: 'Acoustic Waves & Live Vocals',
      tagline: 'Step up to the mic and set the frequency for the celebration.',
      description:
        'From soulful classical melodies and unplugged acoustic ballads to energetic regional and indie hits. Perform solo with backing tracks or harmonize as a vocal group.',
      image: singingStageImage,
      imageAlt:
        'Condenser microphone on a concert stage bathed in violet and cyan volumetric lighting',
      accentToken: 'violet',
      formats: ['Solo Vocal', 'Duet / Group Harmony', 'Backing Track or Acoustic'],
      stageGuide: 'Stage microphones provided; share your backing audio track with the organising team ahead of the event.',
      durationPlaceholder: '3 – 5 mins',
      requiresAudioSubmission: true,
      audioReminderText:
        'Please keep your karaoke or performance audio track ready to share with the organising team (Batch 2025–2027) before soundcheck.',
    },
    {
      id: 'dance',
      indexLabel: '02',
      title: 'Dance',
      subtitle: 'Kinetic Motion & Choreography',
      tagline: 'Turn rhythm, energy, and teamwork into an unforgettable stage performance.',
      description:
        'Bring classical grace, contemporary storytelling, hip-hop grooves, folk rhythms, or energetic fusion medleys. Solo showcases and synchronized team performances are both welcome.',
      image: danceInclusiveImage,
      imageAlt:
        'College male and female dancers performing synchronized choreography under violet and cyan stage spotlights',
      accentToken: 'cyan',
      formats: ['Solo Choreography', 'Group Formation', 'Classical, Folk & Contemporary'],
      stageGuide: 'Prepare your final trimmed audio track in advance for smooth cueing on stage.',
      durationPlaceholder: '3 – 6 mins',
      requiresAudioSubmission: true,
      audioReminderText:
        'Please prepare your final performance audio file (MP3/WAV) and share it with the organising team ahead of rehearsals.',
    },
    {
      id: 'acting',
      indexLabel: '03',
      title: 'Acting',
      subtitle: 'Spotlight, Dialogue & Expression',
      tagline: 'Bring stories, comedy, and expression to life under the spotlight.',
      description:
        'Take center stage with sharp comic timing, expressive mime, poignant monologues, campus-life skits, or original short plays.',
      image: actingInclusiveImage,
      imageAlt:
        'College male and female performers acting together in an expressive live skit under theatre spotlights',
      accentToken: 'magenta',
      formats: ['Monologue / Solo Act', 'Group Skit / Short Play', 'Mime & Stand-Up'],
      stageGuide: 'Minimal props encouraged; coordinate stage lighting cues with the organising team.',
      durationPlaceholder: '4 – 8 mins',
      requiresAudioSubmission: false,
    },
  ] as ActivityConfig[],

  formOptions: {
    songLanguages: [
      'Hindi',
      'English',
      'Odia',
      'Sambalpuri',
      'Telugu',
      'Tamil',
      'Malayalam',
      'Kannada',
      'Bengali',
      'Other',
    ],
    actingTypes: ['Monologue', 'Skit', 'Mime', 'Stand-Up / Improv', 'Short Play', 'Other'],
  },

  memories: {
    heading: 'UTKARSH MEMORIES',
    supportingHeading: 'Every celebration leaves behind memories worth keeping.',
    description:
      'From unforgettable moments to wonderful memories, this is where our UTKARSH journey will live on. Explore the photographs and videos that capture the spirit of our celebration.',
    ctaLabel: 'EXPLORE MEMORIES',
    driveUrl: UTKARSH_MEMORIES_DRIVE_URL,
    comingSoonTitle: 'UTKARSH Memories Gallery Opening Soon',
    comingSoonMessage:
      'Photographs and videos from the celebration will be published in our shared Google Drive folder right here soon. Check back after the festivities!',
  },

  // Public teaser copy only — keep completely decoupled from active registration activities.
  secretReveal: {
    badge: 'TOP SECRET · UTKARSH EXCLUSIVE',
    heading: 'SOMETHING BIG IS COMING!',
    description:
      "An unexpected opportunity. An unforgettable experience. A surprise you haven't seen coming.",
    closingMessage: 'The secret is locked. The reveal is approaching.',
    ctaLabel: 'STAY TUNED',
    whisperText: 'THE REVEAL IS COMING...',
    modal: {
      heading: 'YOU FOUND THE SECRET!',
      lead: 'Well, not quite!',
      bodyPrimary: 'Something special is being prepared behind the scenes for UTKARSH.',
      bodySecondary: 'The mystery will be revealed soon. Until then, keep your excitement alive!',
      footerWhisper: 'THE REVEAL IS COMING...',
    },
  },

  notices: [
    {
      id: 'notice-1',
      title: "Performer Registrations Open — UTKARSH | Freshers' Party 2026",
      category: 'Registration',
      dateLabel: '4 December 2026 · 10 AM Onward',
      summary:
        'Students of M.A. Education Technology interested in Singing, Dance, or Acting can register via the Activities page for solo or group performances.',
      documentLabel: 'Download Guidelines (.txt)',
      documentFilename: 'utkarsh-freshers-party-2026-guidelines.txt',
      documentBody:
        "UTKARSH — FRESHERS' PARTY 2026 · M.A. EDUCATION TECHNOLOGY\nNCERT – REGIONAL INSTITUTE OF EDUCATION, NELLORE\n\nDate: 4 December 2026\nTime: 10 AM Onward\nVenue: Seminar Hall (106), Regional Institute of Education, Nellore (*Updated from Room Number 107 — Final Venue)\nOrganised by: Batch 2025–2027 | Welcoming: Batch 2026–2028\n\n1. Categories: Singing, Dance, and Acting (Solo & Group).\n2. Audio Tracks: Singing and Dance participants should share backing tracks with the organising team prior to soundcheck.\n3. Check-in: Performers are requested to report to Seminar Hall (106) ahead of 10 AM.",
    },
    {
      id: 'notice-2',
      title: 'Audio Track Preparation for Singing & Dance Acts',
      category: 'Guidelines',
      dateLabel: 'Venue: Seminar Hall (106)',
      summary:
        'Participants registering for Singing or Dance can upload supporting files directly inside the registration form or submit their final MP3/WAV track to the Batch 2025–2027 audio desk.',
      documentLabel: 'Download Audio Checklist (.txt)',
      documentFilename: 'utkarsh-freshers-party-2026-audio-checklist.txt',
      documentBody:
        "UTKARSH — FRESHERS' PARTY 2026 · AUDIO SUBMISSION CHECKLIST\n\n- Preferred Format: MP3 (320 kbps) or WAV\n- Suggested Filename: Category_ParticipantOrTeamName_SongTitle.mp3\n- Keep a backup copy available on 4 December 2026 at Seminar Hall (106), Regional Institute of Education, Nellore (*Updated from Room Number 107).",
    },
    {
      id: 'notice-3',
      title: 'Venue & Arrival Schedule — Seminar Hall (106)',
      category: 'Schedule',
      dateLabel: '4 December 2026 · Final Venue',
      summary:
        'UTKARSH — Freshers\' Party 2026 begins at 10 AM onward at Seminar Hall (106), Regional Institute of Education, Nellore (*updated from Room Number 107 — final venue). All members of Batch 2026–2028 are warmly invited.',
    },
  ] as NoticeItem[],

  defaultContacts: [
    {
      id: 'contact-pradipta',
      name: 'PRADIPTA KUMAR NAIK',
      mobileNumber: '6372146134',
      email: 'pradiptanayak637@gmail.com',
      updatedAtIso: '2026-11-27T00:00:00.000Z',
    },
    {
      id: 'contact-deepak',
      name: 'DEEPAK KUMAR MAHTO',
      mobileNumber: '7903594418',
      email: 'dkmkatiyar@gmail.com',
      updatedAtIso: '2026-11-27T00:00:00.000Z',
    },
  ],

  about: {
    eyebrow: 'UTKARSH · About the Celebration',
    heading: 'Hosted with warmth for Batch 2026–2028.',
    institutionTitle: 'NCERT – Regional Institute of Education, Nellore',
    institutionDescription:
      'NCERT – Regional Institute of Education, Nellore is home to the M.A. Education Technology programme — a vibrant academic community dedicated to educational innovation, collaboration, and holistic student growth.',
    partyDescription:
      "UTKARSH — Freshers' Party 2026 is organised by the Second Year (3rd Semester) Batch 2025–2027 to welcome the incoming Batch 2026–2028. Held on 4 December 2026 from 10 AM onward at Seminar Hall (106), UTKARSH brings everyone together for music, dance, drama, and lasting friendships.",
    faculty: {
      eyebrow: 'Our RIE Family · Guidance & Presence',
      heading: 'Our Esteemed Faculty',
      intro:
        'As the senior batch of M.A. Education Technology (2025–2027), we take great joy in welcoming the incoming Batch 2026–2028 to NCERT – Regional Institute of Education, Nellore. What makes our institute feel like home is the RIE family we share — especially our faculty members, whose guidance, encouragement, and presence make UTKARSH truly meaningful. More than an event, this celebration reflects the warmth and togetherness of our academic community.',
      members: [
        {
          id: 'faculty-ramesh-babu',
          initials: 'RB',
          displayName: 'Prof. B. Ramesh Babu',
          designation: 'OSD',
          photoUrl: `${ASSET_BASE_URL}assets/aistudio/OSD_photo_b2d27de6.jpg`,
        },
        {
          id: 'faculty-vishwanathappa',
          initials: 'GV',
          displayName: 'Prof. G. Vishwanathappa',
          designation: 'Professor',
          photoUrl: `${ASSET_BASE_URL}assets/aistudio/resumeVis_e8b6bb69.jpeg`,
        },
        {
          id: 'faculty-prakash-badiger',
          initials: 'PB',
          displayName: 'Dr. Prakash K. Badiger',
          designation: 'Associate Professor',
          photoUrl: `${ASSET_BASE_URL}assets/aistudio/PKBG_photo_371cdf71.jpg`,
        },
        {
          id: 'faculty-laxmi-narsimha',
          initials: 'LN',
          displayName: 'Dr. M. Laxmi Narsimha',
          designation: 'Assistant Professor',
          secondaryRole: 'Programme Coordinator',
          photoUrl: `${ASSET_BASE_URL}assets/aistudio/Laxmi_photo_3214aca1.JPG`,
        },
        {
          id: 'faculty-navindra-bai',
          initials: 'NB',
          displayName: 'Dr. Navindra Bai',
          designation: 'Assistant Professor',
          photoUrl: `${ASSET_BASE_URL}assets/aistudio/NB_08ebd899.jpg`,
        },
        {
          id: 'faculty-st-singh',
          initials: 'SS',
          displayName: 'Mr. S. T. Singh',
          photoUrl: `${ASSET_BASE_URL}assets/aistudio/ST_2a16351a.jpg`,
        },
      ] as FacultyMember[],
    },
    teamHeading: 'Organising Team · Batch 2025–2027',
    teamSubheading: 'Second Year · 3rd Semester Students (Batch 2025–2027)',
    teamMembers: [
      {
        id: 'member-pradipta',
        initials: 'PN',
        displayName: 'Pradipta Kumar Naik',
        role: 'Second Year · 3rd Semester',
        responsibility: 'Developer',
        description: 'Batch 2025–2027 · Website Developer & Organising Team',
        photoUrl: `${ASSET_BASE_URL}assets/aistudio/passport-photo_45afc194.png`,
      },
      {
        id: 'member-anuthi',
        initials: 'AN',
        displayName: 'Anuthi Nayak',
        role: 'Second Year · 3rd Semester',
        responsibility: 'Organising Team',
        description: 'Batch 2025–2027 · Student Organiser',
        photoUrl: `${ASSET_BASE_URL}assets/aistudio/Anuthi_photo_5fbaf303.jpeg`,
      },
      {
        id: 'member-deepak',
        initials: 'DM',
        displayName: 'Deepak Kumar Mahto',
        role: 'Second Year · 3rd Semester',
        responsibility: 'Organising Team',
        description: 'Batch 2025–2027 · Student Organiser',
        photoUrl: `${ASSET_BASE_URL}assets/aistudio/deepak_photo_0bf199d6.jpeg`,
      },
      {
        id: 'member-dhrutitapa',
        initials: 'DM',
        displayName: 'Dhrutitapa Malik',
        role: 'Second Year · 3rd Semester',
        responsibility: 'Organising Team',
        description: 'Batch 2025–2027 · Student Organiser',
        photoUrl: `${ASSET_BASE_URL}assets/aistudio/Dhrutitapa_photo_3d8c6d94.jpeg`,
      },
      {
        id: 'member-gautami',
        initials: 'GK',
        displayName: 'Gautami Kandi',
        role: 'Second Year · 3rd Semester',
        responsibility: 'Organising Team',
        description: 'Batch 2025–2027 · Student Organiser',
        photoUrl: `${ASSET_BASE_URL}assets/aistudio/Goutami_photo_cbd86999.jpeg`,
      },
      {
        id: 'member-prakash',
        initials: 'PK',
        displayName: 'Prakash Kumar',
        role: 'Second Year · 3rd Semester',
        responsibility: 'UX/UI Designer',
        description: 'Batch 2025–2027 · UX/UI Designer & Organising Team',
        photoUrl: `${ASSET_BASE_URL}assets/aistudio/Prakash_photo_67468e8c.jpg`,
      },
      {
        id: 'member-shruti',
        initials: 'SC',
        displayName: 'Shruti Chetana',
        role: 'Second Year · 3rd Semester',
        responsibility: 'Organising Team',
        description: 'Batch 2025–2027 · Student Organiser',
        photoUrl: `${ASSET_BASE_URL}assets/aistudio/Shruti_photo_dd12f708.jpeg`,
      },
      {
        id: 'member-tanmaya',
        initials: 'TR',
        displayName: 'Tanmaya Ray',
        role: 'Second Year · 3rd Semester',
        responsibility: 'Organising Team',
        description: 'Batch 2025–2027 · Student Organiser',
        photoUrl: `${ASSET_BASE_URL}assets/aistudio/Tanmaya_photo_d2b817ae.jpeg`,
      },
    ] as TeamMemberPlaceholder[],
  },
} as const;
