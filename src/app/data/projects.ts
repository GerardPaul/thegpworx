export interface Project {
  slug: string;           // url id: /projects/:slug
  title: string;
  tagline: string;        // one-liner for showcase cards
  description: string[];  // paragraphs for the detail page
  highlights?: string[];  // key features, shown as a list on the detail page
  tech: string[];
  platform: 'web' | 'mobile'; // home page toggle + device frame (laptop / phone)
  cover?: string;         // main screenshot; omit until provided -> placeholder
  screenshots?: Screenshot[]; // gallery on the detail page
  links?: { live?: string; repo?: string };
  tool?: string;          // route of a tool that runs on this site -> "Try it" button
  concept?: boolean;      // mock or pitch, not real client work -> "Concept" label
  year?: number;
}

export interface Screenshot {
  src: string;
  caption: string;         // shown under the image and used as its alt text
}

/** Card label; no label = archive (screenshots only). */
export const projectLabel = (p: Project): string | undefined =>
  p.tool ? 'Interactive' : p.concept ? 'Concept' : p.links?.live ? 'Live site' : undefined;

const img = (slug: string, file = 'cover.webp') => `assets/images/projects/${slug}/${file}`;

// Array order = display order. Projects without screenshots go after those with them.
export const projects: Project[] = [
  {
    slug: 'pulsebar',
    title: 'Pulsebar',
    tagline: 'Turn any sound recording into an audio visualizer video, right in your browser.',
    description: [
      'Pulsebar turns a sound recording into an MP4 video of spectrum bars that bounce with the audio, ready to share.',
      'Everything runs in the browser: the audio is decoded with the Web Audio API, split into frequency bands with an FFT, each frame is drawn on a canvas, and the video is encoded with WebCodecs. Nothing is uploaded, so recordings stay private and there is no server to pay for.',
    ],
    highlights: [
      'Exports MP4 (H.264 video + AAC audio), up to 2 minutes with a small watermark',
      'Renders faster than real time',
      'Audio never leaves your device',
    ],
    tech: ['Angular', 'Tailwind CSS', 'WebCodecs'],
    platform: 'web',
    cover: img('pulsebar'),
    screenshots: [
      { src: img('pulsebar', '01.webp'), caption: 'Mirrored pixel bars, the default look' },
      { src: img('pulsebar', '02.webp'), caption: 'Bottom bars with a gradient, peak caps and glow' },
      { src: img('pulsebar', '03.webp'), caption: 'Circle of 96 rainbow pixel bars with glow, a Pulsebar Pro look in the Android app' },
    ],
    tool: '/tools/pulsebar',
    year: 2026,
  },
  {
    slug: 'slmp',
    title: 'Surefire Local Marketing Platform',
    tagline: 'All-in-one marketing software that makes online marketing easy for local businesses.',
    description: [
      'Surefire Local Marketing Platform (SLMP) is an all-in-one marketing software that helps businesses make online marketing easy.',
      'Clients can create and publish content to all their social media channels, send marketing texts and emails to increase repeat business, track SEO results across keywords, update business info across 70+ channels at once, automate lead generation and sales, and streamline review management, monitoring and replies.',
      'I worked on SLMP at SLMP Digital Services Corporation from December 2015 to October 2026, growing from junior developer to senior developer and then team lead.',
    ],
    highlights: [
      'Publish content to every social channel at once',
      'SMS and email marketing campaigns',
      'SEO keyword tracking',
      'Business listings synced across 70+ channels',
      'Review management, monitoring and replies',
    ],
    tech: ['Laravel', 'Angular'],
    platform: 'web',
    cover: img('slmp'),
    year: 2015,
  },
  {
    slug: 'compendeon',
    title: 'Compendeon',
    tagline: 'A retro pixel-style Pokémon dex with a silhouette guessing game.',
    description: [
      'Compendeon is an unofficial, retro pixel-style Pokémon dex app for phones, with data from PokéAPI.',
      'Search the national dex by name, number or type, track the Pokémon you have seen and caught, and open a page for each one with stats, abilities, type matchups, dex entries and evolutions. Data and images are cached for offline use.',
      'Pokémon and all related names and images are trademarks and copyrights of Nintendo, Game Freak and The Pokémon Company. Compendeon is an unofficial fan project and is not affiliated with or endorsed by them.',
    ],
    highlights: [
      'National dex with search and type filters',
      'Generations, favorites and a seen/caught tracker',
      'Stats, abilities, type matchups and evolutions',
      'Pokémon of the day and a silhouette guessing game',
      'Offline caching, capped at 100 MB',
    ],
    tech: ['React Native', 'Expo', 'TypeScript', 'Tailwind CSS'],
    platform: 'mobile',
    cover: img('compendeon', 'cover.jpg'),
    screenshots: [
      { src: img('compendeon', '01.jpg'), caption: 'National dex grid with search and type filters' },
      { src: img('compendeon', '02.jpg'), caption: 'Charizard page showing base stats' },
      { src: img('compendeon', '03.jpg'), caption: 'Type matchups on a Pokémon page' },
      { src: img('compendeon', '04.jpg'), caption: 'Browse by generation' },
      { src: img('compendeon', '05.jpg'), caption: 'Silhouette guessing game' },
    ],
    year: 2026,
  },
  {
    slug: 'lotto-lab',
    title: 'Lotto Lab',
    tagline: 'PCSO lotto results, stats and line generator for the Philippines, on Android.',
    description: [
      'Lotto Lab is an Android app for PCSO lotto results in the Philippines. It keeps every 6-number draw since 2016, shows which games draw today, and generates lines from past draws using methods like most drawn, drawn together and overdue.',
      'Draws update straight from pcso.gov.ph with no server or account: the app reads the results table in a hidden WebView, validates the new rows and merges them with the saved draws. Every line has the same chance of winning; the methods follow past draws and do not improve the odds.',
    ],
    highlights: [
      "Today's draws, based on each game's recent schedule",
      'Six generation methods, 1 to 10 lines at a time',
      'Stats: number frequency, jackpots, top pairs and repeats',
      'Every draw since 2016, filterable and sortable',
      'Updates directly from PCSO, no server needed',
    ],
    tech: ['Android', 'JavaScript'],
    platform: 'mobile',
    cover: img('lotto-lab'),
    screenshots: [
      { src: img('lotto-lab', '01.webp'), caption: 'Generated lines with one marked as used' },
      { src: img('lotto-lab', '02.webp'), caption: 'Stats screen with number frequency chart' },
      { src: img('lotto-lab', '03.webp'), caption: 'Results screen listing past draws' },
    ],
    year: 2026,
  },
  {
    slug: 'onioncam',
    title: 'OnionCam',
    tagline: 'An Android camera for stop-motion animation, with onion skinning over the live view.',
    description: [
      'OnionCam is an Android camera made for stop-motion animation. It lays your previous frames over the live camera view (onion skinning) so you can line up each new shot.',
      'Frames are kept in projects with a frame strip for inserting, moving, retaking or deleting shots. Play the animation back at 6–24 fps, then export the frames or an MP4.',
    ],
    highlights: [
      'Onion skin of up to 3 past frames, with opacity, tint and a difference view',
      'Reference image, grid, timer and volume-key shutter',
      'Exposure and focus lock',
      'Frame strip to insert, move, retake or delete frames',
      'Export frames or an MP4 video',
    ],
    tech: ['Android', 'Kotlin'],
    platform: 'mobile',
    cover: img('onioncam', '02.jpg'),
    screenshots: [
      { src: img('onioncam', '01.jpg'), caption: 'Projects list with a stop-motion project' },
      { src: img('onioncam', '02.jpg'), caption: 'Camera view with the onion skin, frame strip and overlay controls' },
      { src: img('onioncam', '03.jpg'), caption: 'Playing back the animation at 12 fps' },
    ],
    year: 2026,
  },
  {
    slug: 'pocketeer',
    title: 'Pocketeer',
    tagline: 'A simple budget and expense tracker that keeps all your money data on your phone.',
    description: [
      'Pocketeer is a personal budget and expense tracker for iOS and Android. It tracks accounts and credit cards, monthly budgets per category, expenses, income and transfers, and shows how much is safe to spend per day.',
      'Everything stays on the phone: no login and no server. Data moves between devices with a backup file, and the app can be locked with Face ID, fingerprint or a passcode.',
    ],
    highlights: [
      'Accounts and credit cards with limits, cutoff and due days',
      'Monthly budgets and a "Safe to spend per day" figure',
      'History with search, filters and spending insights',
      'Savings goals, recurring transactions and reminders',
      'Backup file, CSV export and app lock',
    ],
    tech: ['React Native', 'Expo', 'TypeScript', 'SQLite'],
    platform: 'mobile',
    cover: img('pocketeer', '02.jpg'),
    screenshots: [
      { src: img('pocketeer', '01.jpg'), caption: 'Welcome screen' },
      { src: img('pocketeer', '02.jpg'), caption: 'Home with the balance, credit card debt and safe to spend per day' },
      { src: img('pocketeer', '03.jpg'), caption: 'History with the month summary and transactions' },
      { src: img('pocketeer', '04.jpg'), caption: 'Budget progress and spending by category' },
      { src: img('pocketeer', '05.jpg'), caption: 'Accounts, including a credit card with its due date' },
      { src: img('pocketeer', '06.jpg'), caption: 'Categories with monthly budgets' },
      { src: img('pocketeer', '07.jpg'), caption: 'Settings' },
    ],
    year: 2026,
  },
  {
    slug: 'mopac',
    title: 'MSU Mobile Library Catalog',
    tagline: 'Check if a book is available at the Mindanao State University library, right from your phone.',
    description: [
      'An Android app for checking the availability of publications housed in the Mindanao State University library.',
      'The app is called MOPAC, or Mobile OPAC (Online Public Access Catalog).',
    ],
    tech: ['Android', 'PHP'],
    platform: 'mobile',
    cover: img('mopac'),
    year: 2015,
  },
  {
    slug: 'avc-reservation',
    title: "St. Michael's College AVC Reservation",
    tagline: 'Equipment reservations for the Audio Visual Center, with dean approval and notifications.',
    description: [
      "An Android app built for a client at St. Michael's College, Iligan City. AVC Reservation stands for Audio Visual Center Reservation.",
      'Instructors browse the equipment available and submit a reservation, which waits for approval from their dean. Once approved, the app notifies the instructor that the equipment is ready for pickup at the Audio Visual Center.',
    ],
    highlights: [
      'Browse available equipment',
      'Dean approval workflow',
      'Push notification on approval',
    ],
    tech: ['Android', 'PHP'],
    platform: 'mobile',
    cover: img('avc-reservation'),
    year: 2014,
  },
  {
    slug: 'dts',
    title: 'Document Tracking System',
    tagline: 'Store, manage and track documents, with a private chat for every document.',
    description: [
      'A web portal used to store, manage and track electronic documents and electronic images of paper-based information.',
      'Each document is assigned to specific users, and the system creates a chat session for the document that only those users can join. Every user has a designation with its own privileges, and all users can edit their own profile.',
    ],
    highlights: [
      'Document assignment per user',
      'Per-document group chat',
      'Role-based privileges',
    ],
    tech: ['PHP', 'jQuery'],
    platform: 'web',
    cover: img('dts'),
    screenshots: [
      { src: img('dts', '01.webp'), caption: 'Sign in' },
      { src: img('dts', '02.webp'), caption: 'All documents with status icons, deadlines and search' },
      { src: img('dts', '03.webp'), caption: 'Users with their type and division' },
      { src: img('dts', '04.webp'), caption: 'Divisions of the office' },
      { src: img('dts', '05.webp'), caption: 'Activity log of every action taken' },
    ],
    year: 2015,
  },
  {
    slug: 'mak',
    title: 'MAK (Mobile AKAN)',
    tagline: 'Grades, enrollment and student records for MSU Marawi students, on Android.',
    description: [
      "Akan (pronounced Ak'un) is the student and employee online service of MSU Marawi campus, providing academic information such as grades, available online or through a kiosk at the College of Information Technology.",
      'This app lets students inquire about their enrollment and view and verify their grades and other records — everything the Akan kiosk does, in a more accessible and convenient way.',
    ],
    tech: ['Android', 'PHP'],
    platform: 'mobile',
    cover: img('mak'),
    screenshots: [
      { src: img('mak', '01.webp'), caption: 'Student AKAN menu' },
      { src: img('mak', '02.webp'), caption: 'Student profile with units, CGPA and course details' },
      { src: img('mak', '03.webp'), caption: 'Grades by semester with GPA' },
      { src: img('mak', '04.webp'), caption: 'Current class schedule, ready to save on the phone' },
      { src: img('mak', '05.webp'), caption: 'Saved class schedule by day, available offline' },
    ],
    year: 2013,
  },
  {
    slug: 'sig-inventory',
    title: 'SIG Online Inventory System',
    tagline: 'A web portal for tracking company inventory records, built during my internship.',
    description: [
      'A web portal I created as an intern to help the company track its inventory records.',
    ],
    tech: ['PHP', 'jQuery'],
    platform: 'web',
    cover: img('sig-inventory'),
    screenshots: [
      { src: img('sig-inventory', '01.webp'), caption: 'Sign in' },
      { src: img('sig-inventory', '02.webp'), caption: 'Inventory by floor: owner, location, computer, processor and RAM' },
      { src: img('sig-inventory', '03.webp'), caption: 'Paged inventory list' },
      { src: img('sig-inventory', '04.webp'), caption: 'Second floor tab' },
      { src: img('sig-inventory', '05.webp'), caption: 'Add entry form for a computer and its monitors' },
      { src: img('sig-inventory', '06.webp'), caption: 'Entry details, locked until Enable Edit is pressed' },
      { src: img('sig-inventory', '07.webp'), caption: 'Print options to pick which floors to print' },
    ],
    year: 2013,
  },
  {
    slug: 'ccam',
    title: "St. Michael's College Attendance Monitoring",
    tagline: 'Classroom attendance monitoring connected to the college records server.',
    description: [
      "An Android app for a client studying at St. Michael's College, Iligan City. CCAM stands for College Classroom Attendance Monitoring.",
      'The app connects to a web server holding all information about the college, its courses and students.',
    ],
    tech: ['Android', 'PHP'],
    platform: 'mobile',
    cover: img('ccam'),
    year: 2014,
  },
  {
    slug: 'portex',
    title: 'Portex Online Examination',
    tagline: 'Online enrollment and examination portal for students and instructors.',
    description: [
      'Portex is an online examination portal my partner and I built for one of our major subjects, CSc 181N.',
      'It handles both enrollment and examinations for students and instructors in our college.',
    ],
    tech: ['PHP', 'jQuery'],
    platform: 'web',
    cover: img('portex'),
    year: 2012,
  },
];
