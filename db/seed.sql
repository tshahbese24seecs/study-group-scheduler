INSERT OR IGNORE INTO courses (code, name) VALUES
  ('PHY-102', 'Applied Physics'),
  ('MATH-101','Calculus and Analytical Geometry'),
  ('MATH-121','Linear Algebra and ODEs'),
  ('CS-212',  'OOP'),
  ('CS-252',  'DSA'),
  ('CS-344',  'Web Engineering');

INSERT OR IGNORE INTO sessions (id, course_code, topic, session_date, start_time, end_time, capacity, location, organizer) VALUES
  (1, 'PHY-102',  'Electromagnetism',          '2026-11-18','18:00','20:00', 5, 'C2',              'Ali'),
  (2, 'MATH-101', 'Differentiability',         '2026-11-18','20:00','21:00', 8, 'C2',              'Fatima'),
  (3, 'MATH-121', 'Vector Spaces',             '2026-11-25','17:00','19:00', 4, 'Retro',           'Abdullah'),
  (4, 'CS-212',   'Implicit Constructors',     '2026-11-22','09:00','12:00', 6, 'Library',         'Zainab'),
  (5, 'MATH-101', 'Rules of Differentiation',  '2026-11-21','12:00','14:00', 2, 'Library',         'Usman'),
  (6, 'CS-252',   'AVL Trees',                 '2026-11-21','17:00','18:00', 4, 'Computing Lab 3', 'Hassan'),
  (7, 'CS-344',   'Node.js',                   '2026-11-25','16:00','18:00', 3, 'Retro',           'Daniyal');

INSERT OR IGNORE INTO attendees (session_id, user_name) VALUES
  (1,'Ali'),    (1,'Ahmed'),  (1,'Asad'),   (1,'Arsalan'), (1,'Adil'),
  (2,'Fatima'), (2,'Anam'),   (2,'Noor'),   (2,'Sadia'),   (2,'Khadija'),
  (3,'Abdullah'),(3,'Haroon'),(3,'Hamza'),  (3,'Hashim'),
  (4,'Zainab'), (4,'Bilal'),  (4,'Hira'),
  (5,'Usman'),
  (6,'Hassan'), (6,'Maryam'),
  (7,'Daniyal'),(7,'Sadiqa');
