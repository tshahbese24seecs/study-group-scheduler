export const courses = [
  { code: 'PHY-102', name: 'Applied Physics' },
  { code: 'MATH-101', name: 'Calculus and Analytical Geometry' },
  { code: 'MATH-121', name: 'Linear Algebra and ODEs' },
  { code: 'CS-212', name: 'OOP' },
  { code: 'CS-252', name: 'DSA' },
  { code: 'CS-344', name: 'Web Engineering' }
];

// Each entry becomes a seeded user; username = name.toLowerCase().
// They all share SEED_PASSWORD from the environment.
export const seedUsers = [
  { name: 'Admin', username: 'admin', role: 'admin' },
  'Ali',
  'Ahmed',
  'Asad',
  'Arsalan',
  'Adil',
  'Fatima',
  'Anam',
  'Noor',
  'Sadia',
  'Khadija',
  'Abdullah',
  'Haroon',
  'Hamza',
  'Hashim',
  'Zainab',
  'Bilal',
  'Hira',
  'Usman',
  'Hassan',
  'Maryam',
  'Daniyal',
  'Sadiqa'
];

// `offset` is days from today. Attendees and waitlist are usernames.
export const sessions = [
  {
    courseCode: 'PHY-102',
    topic: 'Electromagnetism',
    offset: 1,
    start: '18:00',
    end: '20:00',
    capacity: 5,
    location: 'C2',
    organizer: 'ali',
    attendees: ['ali', 'ahmed', 'asad', 'arsalan', 'adil'],
    waitlist: ['maryam']
  },
  {
    courseCode: 'MATH-101',
    topic: 'Differentiability',
    offset: 1,
    start: '20:00',
    end: '21:00',
    capacity: 8,
    location: 'C2',
    organizer: 'fatima',
    attendees: ['fatima', 'anam', 'noor', 'sadia', 'khadija']
  },
  {
    courseCode: 'MATH-121',
    topic: 'Vector Spaces',
    offset: 8,
    start: '17:00',
    end: '19:00',
    capacity: 4,
    location: 'Retro',
    organizer: 'abdullah',
    attendees: ['abdullah', 'haroon', 'hamza', 'hashim']
  },
  {
    courseCode: 'CS-212',
    topic: 'Implicit Constructors',
    offset: 5,
    start: '09:00',
    end: '12:00',
    capacity: 6,
    location: 'Library',
    organizer: 'zainab',
    attendees: ['zainab', 'bilal', 'hira']
  },
  {
    courseCode: 'MATH-101',
    topic: 'Rules of Differentiation',
    offset: 4,
    start: '12:00',
    end: '14:00',
    capacity: 2,
    location: 'Library',
    organizer: 'usman',
    attendees: ['usman']
  },
  {
    courseCode: 'CS-252',
    topic: 'AVL Trees',
    offset: 4,
    start: '17:00',
    end: '18:00',
    capacity: 4,
    location: 'Computing Lab 3',
    organizer: 'hassan',
    attendees: ['hassan', 'maryam']
  },
  {
    courseCode: 'CS-344',
    topic: 'Node.js',
    offset: 8,
    start: '16:00',
    end: '18:00',
    capacity: 3,
    location: 'Retro',
    organizer: 'daniyal',
    attendees: ['daniyal', 'sadiqa']
  }
];
