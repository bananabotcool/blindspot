const bcrypt = require('bcrypt');
const { db, init } = require('./db');

const SALT_ROUNDS = 10;

async function seed() {
  init();

  db.exec(`
    DELETE FROM notifications;
    DELETE FROM comments;
    DELETE FROM likes;
    DELETE FROM follows;
    DELETE FROM posts;
    DELETE FROM users;
  `);

  const hash = await bcrypt.hash('password123', SALT_ROUNDS);
  const guestHash1 = await bcrypt.hash('guest1', SALT_ROUNDS);
  const guestHash2 = await bcrypt.hash('guest2', SALT_ROUNDS);

  // --- Users ---
  const insertUser = db.prepare(
    'INSERT INTO users (username, email, password_hash, display_name, bio) VALUES (?, ?, ?, ?, ?)'
  );

  const usersData = [
    ['guest1',  'guest1@blindspot.app',  guestHash1, 'Guest Explorer',  'Just browsing the blind side'],
    ['guest2',  'guest2@blindspot.app',  guestHash2, 'Guest Voyeur',    'Seeing what you can\'t'],
    ['alice',   'alice@example.com',     hash, 'Alice Chen',      'Thoughts at midnight'],
    ['bob',     'bob@example.com',       hash, 'Bob Martinez',    'Building things that matter'],
    ['charlie', 'charlie@example.com',   hash, 'Charlie Kim',     'Photography & philosophy'],
    ['diana',   'diana@example.com',     hash, 'Diana Okafor',    'Design is how it works'],
    ['echo',    'echo@example.com',      hash, 'Echo Tanaka',     'Code poet'],
    ['frankie', 'frankie@example.com',   hash, 'Frankie Rivers',  'Music makes the world spin'],
    ['gigi',    'gigi@example.com',      hash, 'Gigi Moreau',     'Collecting sunsets'],
    ['hank',    'hank@example.com',      hash, 'Hank Wilson',     'Dad jokes and deep thoughts'],
  ];

  const uid = {};
  for (const u of usersData) {
    const r = insertUser.run(...u);
    uid[u[0]] = Number(r.lastInsertRowid);
  }

  // --- Posts (50+) ---
  const insertPost = db.prepare(
    "INSERT INTO posts (user_id, content, created_at) VALUES (?, ?, datetime('now', ?))"
  );

  const postsData = [
    // alice (7)
    [uid.alice, "Can't sleep. Brain won't stop compiling.", '-1 hours'],
    [uid.alice, 'Hot take: the best meetings are the ones that get cancelled.', '-6 hours'],
    [uid.alice, 'Wrote 200 lines today. Deleted 180. Net positive.', '-1 days'],
    [uid.alice, 'Does anyone else rehearse conversations that will never happen, or is that just a me thing?', '-2 days'],
    [uid.alice, 'Coffee is just a socially acceptable addiction and I am here for it.', '-3 days'],
    [uid.alice, 'The older I get the more I realize nobody knows what they\'re doing. Somehow that\'s comforting.', '-5 days'],
    [uid.alice, 'Midnight thought: what if the blind spot is the point?', '-7 days'],

    // bob (6)
    [uid.bob, 'Shipped the thing. Finally. Now I can breathe.', '-2 hours'],
    [uid.bob, 'Every great product started as a terrible prototype. Keep building.', '-8 hours'],
    [uid.bob, 'I don\'t trust people who say they enjoy writing documentation. But I respect them.', '-1 days'],
    [uid.bob, 'Spent an hour debugging. The bug was a typo. The typo was mine. Classic.', '-3 days'],
    [uid.bob, 'Thinking about building something weird this weekend. No plan. Just vibes.', '-4 days'],
    [uid.bob, 'The gap between "I have an idea" and "I shipped it" is where most dreams go to die. Don\'t let yours.', '-6 days'],

    // charlie (6)
    [uid.charlie, 'Caught the most insane golden hour today. The sky was literally on fire.', '-3 hours'],
    [uid.charlie, 'Philosophy question: if you never see your own impact, did you still make one?', '-10 hours'],
    [uid.charlie, 'New lens arrived. Time to see the world differently. Again.', '-1 days'],
    [uid.charlie, 'Street photography is 90% waiting and 10% pure luck.', '-3 days'],
    [uid.charlie, 'Been reading Camus. Existence is absurd but the coffee is good.', '-5 days'],
    [uid.charlie, 'Rainy days are the best days for thinking.', '-8 days'],

    // diana (6)
    [uid.diana, 'Redesigned the same button 14 times today. It\'s perfect now. I think.', '-1 hours'],
    [uid.diana, 'Good design is invisible. Bad design is unforgettable. Choose wisely.', '-7 hours'],
    [uid.diana, 'User testing humbles you faster than anything else on earth.', '-2 days'],
    [uid.diana, 'Just realized my entire aesthetic is "what if Dieter Rams had a Spotify playlist."', '-3 days'],
    [uid.diana, 'Accessibility isn\'t a feature. It\'s the baseline. Full stop.', '-5 days'],
    [uid.diana, 'Whitespace is not wasted space. Say it louder for the stakeholders in the back.', '-7 days'],

    // echo (6)
    [uid.echo, 'while (alive) { learn(); build(); break; // just kidding, never break }', '-4 hours'],
    [uid.echo, 'The best error message I ever wrote: "Something went wrong. We\'re not sure what. Good luck."', '-9 hours'],
    [uid.echo, 'Refactored a module today. It was like cleaning a room you\'ve been avoiding for months.', '-1 days'],
    [uid.echo, 'Silence between the keystrokes is where the real thinking happens.', '-4 days'],
    [uid.echo, 'Every codebase has a haunted file that nobody dares to touch. You know the one.', '-6 days'],
    [uid.echo, 'Poetry is just code with feelings.', '-9 days'],

    // frankie (6)
    [uid.frankie, 'New track dropping soon. Three months of late nights compressed into 3 minutes.', '-2 hours'],
    [uid.frankie, 'Heard a stranger humming my melody on the train today. Made my entire year.', '-5 hours'],
    [uid.frankie, 'Hot take: the best songs are written between 1 and 4 AM. Science hasn\'t proven this but I have.', '-2 days'],
    [uid.frankie, 'Vinyl sounds better. I will not elaborate.', '-4 days'],
    [uid.frankie, 'Music is the only language where silence is part of the vocabulary.', '-6 days'],
    [uid.frankie, 'Played an open mic last night. Forgot the lyrics. Improvised. Got the loudest cheer. Life is weird.', '-8 days'],

    // gigi (6)
    [uid.gigi, 'Tonight\'s sunset was peach and lavender and everything good in the world.', '-1 hours'],
    [uid.gigi, 'I have 4,000 sunset photos and I regret nothing.', '-6 hours'],
    [uid.gigi, 'Traveled somewhere new. Got lost. Found the best bakery. 10/10 strategy.', '-2 days'],
    [uid.gigi, 'The world is so loud. Find your quiet corner.', '-3 days'],
    [uid.gigi, 'Made pasta from scratch today. It took 3 hours and tasted like love.', '-5 days'],
    [uid.gigi, 'Collecting moments > collecting things. Always.', '-7 days'],

    // hank (6)
    [uid.hank, 'My kid asked me what I do at work. I said "I talk to computers." She said "that\'s sad." She\'s right.', '-3 hours'],
    [uid.hank, 'Dad joke of the day: I told my WiFi we need to talk. It said it felt a weak connection.', '-8 hours'],
    [uid.hank, 'Getting older means Googling "is it normal to..." more often.', '-1 days'],
    [uid.hank, 'The meaning of life is probably something boring like "be kind and drink water."', '-3 days'],
    [uid.hank, 'Tried to explain memes to my parents. I have never felt more alone.', '-5 days'],
    [uid.hank, 'Deep thought: we park in driveways and drive on parkways. English is unhinged.', '-9 days'],

    // guest1 (2)
    [uid.guest1, 'Just signed up. This "blind spot" concept is fascinating. Can I really not see my own stats?', '-30 minutes'],
    [uid.guest1, 'Testing testing... hello world?', '-1 hours'],

    // guest2 (1)
    [uid.guest2, 'Interesting. I can see everyone else\'s numbers but not mine. This changes everything about how I post.', '-20 minutes'],
  ];

  const postIds = [];
  for (const p of postsData) {
    const r = insertPost.run(...p);
    postIds.push(Number(r.lastInsertRowid));
  }

  // --- Likes (100+) ---
  const insertLike = db.prepare('INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, ?)');

  // Helper: like a post from multiple users
  function likePost(postIndex, ...userKeys) {
    for (const k of userKeys) insertLike.run(uid[k], postIds[postIndex]);
  }

  let likeCount = 0;
  const like = (pi, ...uks) => { likePost(pi, ...uks); likeCount += uks.length; };

  // alice posts (0-6)
  like(0, 'bob', 'charlie', 'echo', 'frankie', 'gigi');
  like(1, 'bob', 'diana', 'hank', 'echo');
  like(2, 'echo', 'diana', 'charlie');
  like(3, 'bob', 'gigi', 'frankie', 'hank', 'diana');
  like(4, 'bob', 'charlie', 'frankie', 'gigi', 'hank', 'guest1');
  like(5, 'diana', 'echo', 'hank', 'gigi');
  like(6, 'charlie', 'echo', 'frankie');

  // bob posts (7-12)
  like(7, 'alice', 'charlie', 'diana', 'echo', 'frankie', 'gigi', 'hank');
  like(8, 'alice', 'diana', 'echo', 'hank');
  like(9, 'alice', 'charlie', 'echo', 'frankie');
  like(10, 'alice', 'charlie', 'diana');
  like(11, 'alice', 'echo', 'gigi');
  like(12, 'alice', 'charlie', 'diana', 'frankie', 'gigi', 'hank');

  // charlie posts (13-18)
  like(13, 'alice', 'bob', 'gigi', 'diana', 'frankie');
  like(14, 'alice', 'echo', 'hank', 'diana');
  like(15, 'bob', 'frankie');
  like(16, 'alice', 'bob', 'gigi');
  like(17, 'alice', 'diana', 'echo', 'hank');
  like(18, 'gigi', 'frankie', 'echo');

  // diana posts (19-24)
  like(19, 'alice', 'bob', 'charlie', 'echo', 'gigi');
  like(20, 'bob', 'charlie', 'echo', 'frankie', 'hank', 'guest1');
  like(21, 'alice', 'charlie', 'hank');
  like(22, 'bob', 'echo', 'frankie', 'gigi');
  like(23, 'alice', 'bob', 'charlie', 'echo', 'frankie', 'gigi', 'hank');
  like(24, 'alice', 'bob', 'charlie', 'frankie', 'gigi');

  // echo posts (25-30)
  like(25, 'alice', 'bob', 'charlie', 'diana', 'frankie');
  like(26, 'bob', 'diana', 'hank');
  like(27, 'alice', 'diana', 'gigi');
  like(28, 'frankie', 'gigi', 'hank');
  like(29, 'alice', 'bob', 'charlie', 'diana', 'frankie', 'gigi');
  like(30, 'alice', 'charlie', 'diana', 'gigi');

  // frankie posts (31-36)
  like(31, 'alice', 'bob', 'charlie', 'diana', 'echo', 'gigi', 'hank', 'guest2');
  like(32, 'alice', 'bob', 'gigi', 'hank');
  like(33, 'charlie', 'echo', 'diana');
  like(34, 'echo', 'gigi');
  like(35, 'alice', 'bob', 'charlie', 'echo', 'hank');
  like(36, 'bob', 'diana', 'gigi', 'hank');

  // gigi posts (37-42)
  like(37, 'alice', 'bob', 'frankie', 'hank', 'diana');
  like(38, 'frankie', 'hank', 'charlie');
  like(39, 'alice', 'bob', 'diana', 'frankie');
  like(40, 'echo', 'frankie', 'hank');
  like(41, 'alice', 'bob', 'charlie', 'diana', 'echo');
  like(42, 'alice', 'frankie', 'hank', 'diana');

  // hank posts (43-48)
  like(43, 'alice', 'bob', 'charlie', 'diana', 'echo', 'frankie', 'gigi', 'guest1');
  like(44, 'alice', 'bob', 'frankie', 'gigi');
  like(45, 'charlie', 'diana', 'echo');
  like(46, 'alice', 'echo', 'gigi', 'frankie');
  like(47, 'bob', 'charlie', 'diana');
  like(48, 'alice', 'bob', 'echo', 'frankie', 'gigi');

  // guest posts (49-51)
  like(49, 'alice', 'hank');
  like(50, 'bob');
  like(51, 'alice', 'charlie', 'echo');

  // --- Comments (30+) ---
  const insertComment = db.prepare('INSERT INTO comments (user_id, post_id, content) VALUES (?, ?, ?)');

  const comments = [
    [uid.bob,     postIds[0],  'The 3 AM brain compile is real. Ship it and sleep.'],
    [uid.echo,    postIds[0],  'Same. Except my brain runs an infinite loop.'],
    [uid.charlie, postIds[1],  'The best meetings are the ones that were emails.'],
    [uid.hank,    postIds[3],  'I rehearse arguments with people I haven\'t even met yet.'],
    [uid.gigi,    postIds[4],  'Coffee is a love language and I am fluent.'],
    [uid.frankie, postIds[6],  'The blind spot IS the point. That\'s the whole philosophy right there.'],
    [uid.alice,   postIds[7],  'Congrats! What did you ship?'],
    [uid.diana,   postIds[7],  'The relief of shipping is better than any vacation.'],
    [uid.echo,    postIds[10], 'The typo was in line 1. It\'s always in line 1.'],
    [uid.alice,   postIds[12], 'This hit hard. Saving this one.'],
    [uid.gigi,    postIds[12], 'Needed to read this today. Thank you.'],
    [uid.alice,   postIds[13], 'Golden hour photography is basically cheating and I love it.'],
    [uid.bob,     postIds[14], 'Yes. Even if you never see the numbers.'],
    [uid.echo,    postIds[17], 'Camus + coffee = the entire human condition.'],
    [uid.bob,     postIds[19], 'Only 14 times? Rookie numbers.'],
    [uid.alice,   postIds[20], 'Louder for the people using 8px font on buttons.'],
    [uid.charlie, postIds[23], 'Preach. Accessibility is not optional.'],
    [uid.hank,    postIds[23], 'This should be printed on every monitor.'],
    [uid.alice,   postIds[25], 'I need this on a t-shirt.'],
    [uid.diana,   postIds[25], 'The semicolons are the punctuation of the soul.'],
    [uid.bob,     postIds[29], 'We don\'t talk about legacy.js. We don\'t even look at it.'],
    [uid.alice,   postIds[31], 'When is the drop? Need this in my rotation.'],
    [uid.gigi,    postIds[32], 'That must have been surreal. Beautiful.'],
    [uid.echo,    postIds[35], 'This needs to be a movie scene.'],
    [uid.frankie, postIds[37], 'Peach and lavender sunsets are elite.'],
    [uid.alice,   postIds[41], 'The best recipe is 3 hours of love.'],
    [uid.diana,   postIds[41], 'Homemade pasta changes a person.'],
    [uid.bob,     postIds[43], 'Your kid is wise beyond her years.'],
    [uid.alice,   postIds[43], 'I\'m crying. This is too real.'],
    [uid.frankie, postIds[43], 'Tell her you also argue with the computers. That\'s even sadder.'],
    [uid.gigi,    postIds[44], 'I felt that weak connection joke in my soul.'],
    [uid.echo,    postIds[48], 'English really said "consistency is for losers."'],
    [uid.alice,   postIds[49], 'Welcome! And yes, you really can\'t. That\'s the magic.'],
    [uid.hank,    postIds[51], 'It does change everything. You\'ll see. Well, you won\'t see. That\'s the point.'],
  ];

  for (const c of comments) insertComment.run(...c);

  // --- Follows (everyone follows 3-5) ---
  const insertFollow = db.prepare('INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)');

  const followPairs = [
    // guest1 follows popular people
    [uid.guest1, uid.alice], [uid.guest1, uid.hank], [uid.guest1, uid.frankie],
    // guest2
    [uid.guest2, uid.bob], [uid.guest2, uid.diana], [uid.guest2, uid.echo],
    // alice
    [uid.alice, uid.bob], [uid.alice, uid.charlie], [uid.alice, uid.echo], [uid.alice, uid.gigi],
    // bob
    [uid.bob, uid.alice], [uid.bob, uid.diana], [uid.bob, uid.frankie], [uid.bob, uid.hank],
    // charlie
    [uid.charlie, uid.alice], [uid.charlie, uid.echo], [uid.charlie, uid.gigi],
    // diana
    [uid.diana, uid.alice], [uid.diana, uid.bob], [uid.diana, uid.charlie], [uid.diana, uid.echo], [uid.diana, uid.frankie],
    // echo
    [uid.echo, uid.alice], [uid.echo, uid.charlie], [uid.echo, uid.diana], [uid.echo, uid.frankie],
    // frankie
    [uid.frankie, uid.alice], [uid.frankie, uid.bob], [uid.frankie, uid.gigi], [uid.frankie, uid.hank],
    // gigi
    [uid.gigi, uid.alice], [uid.gigi, uid.charlie], [uid.gigi, uid.frankie], [uid.gigi, uid.diana],
    // hank
    [uid.hank, uid.alice], [uid.hank, uid.bob], [uid.hank, uid.frankie], [uid.hank, uid.gigi], [uid.hank, uid.echo],
  ];

  for (const [a, b] of followPairs) insertFollow.run(a, b);

  // --- Notifications (sample from likes/comments/follows) ---
  const insertNotif = db.prepare(
    'INSERT INTO notifications (user_id, type, from_user_id, post_id, read) VALUES (?, ?, ?, ?, ?)'
  );

  const notifs = [
    // Follow notifs
    [uid.alice, 'follow', uid.bob,     null, 1],
    [uid.alice, 'follow', uid.charlie, null, 1],
    [uid.alice, 'follow', uid.diana,   null, 0],
    [uid.alice, 'follow', uid.guest1,  null, 0],
    [uid.bob,   'follow', uid.alice,   null, 1],
    [uid.bob,   'follow', uid.diana,   null, 0],
    [uid.diana, 'follow', uid.bob,     null, 1],
    [uid.echo,  'follow', uid.charlie, null, 0],
    [uid.frankie,'follow', uid.diana,  null, 0],
    [uid.gigi,  'follow', uid.charlie, null, 1],
    [uid.hank,  'follow', uid.bob,     null, 0],

    // Like notifs (recent)
    [uid.alice,   'like', uid.bob,     postIds[0],  0],
    [uid.alice,   'like', uid.echo,    postIds[0],  0],
    [uid.bob,     'like', uid.alice,   postIds[7],  0],
    [uid.bob,     'like', uid.diana,   postIds[7],  0],
    [uid.charlie, 'like', uid.alice,   postIds[13], 0],
    [uid.diana,   'like', uid.bob,     postIds[19], 0],
    [uid.echo,    'like', uid.alice,   postIds[25], 0],
    [uid.frankie, 'like', uid.alice,   postIds[31], 1],
    [uid.hank,    'like', uid.alice,   postIds[43], 0],
    [uid.hank,    'like', uid.bob,     postIds[43], 0],

    // Comment notifs
    [uid.alice,   'comment', uid.bob,     postIds[0],  0],
    [uid.alice,   'comment', uid.echo,    postIds[0],  0],
    [uid.bob,     'comment', uid.alice,   postIds[7],  0],
    [uid.bob,     'comment', uid.diana,   postIds[7],  0],
    [uid.diana,   'comment', uid.bob,     postIds[19], 0],
    [uid.hank,    'comment', uid.bob,     postIds[43], 0],
    [uid.hank,    'comment', uid.frankie, postIds[43], 0],
  ];

  for (const n of notifs) insertNotif.run(...n);

  console.log('Seed complete:');
  console.log(`  ${usersData.length} users (incl. 2 guest accounts)`);
  console.log(`  ${postsData.length} posts`);
  console.log(`  ${likeCount} likes`);
  console.log(`  ${comments.length} comments`);
  console.log(`  ${followPairs.length} follows`);
  console.log(`  ${notifs.length} notifications`);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
