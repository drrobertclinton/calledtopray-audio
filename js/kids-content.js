// Kids version: simple, original prayers and a short list of Bible verses.
// Scripture is read from the app's own public-domain texts (BSB, KJV); nothing here is quoted from a licensed translation.

// Verses for children. References are looked up in the Bible text the person already chose.
export const KID_VERSES = [
  'Genesis 1:1', 'Psalms 23:1', 'Psalms 56:3', 'Psalms 118:24', 'Psalms 139:14', 'Psalms 119:105',
  'Proverbs 3:5-6', 'Isaiah 41:10', 'Matthew 7:7', 'Matthew 19:14', 'John 3:16', 'John 15:12',
  'Ephesians 4:32', 'Philippians 4:13', 'Colossians 3:20', '1 John 4:19', '1 Thessalonians 5:16-18',
  'Joshua 1:9', 'Luke 6:31', 'Psalms 136:1',
];

// Highlight colors. Each one has a job, so children learn why we highlight.
export const HL_COLORS = [
  { k: 'y', n: 'Favorite', hint: 'Words I love', css: '#FFE066' },
  { k: 'g', n: 'Do it', hint: 'Something God wants me to do', css: '#8EE3A4' },
  { k: 'p', n: 'Loved', hint: 'Words that tell me God loves me', css: '#FFA6C9' },
  { k: 'b', n: 'Remember', hint: 'Words to remember', css: '#8CCBFF' },
];

// Kid-friendly A.C.T.S. with plain words ("supplication" is just a fancy name for asking).
export const KID_ACTS = [
  { l: 'A', t: 'Awesome God', say: 'Tell God how great He is.', ex: 'God, You are so big and so good. You made the stars, the sea and me!' },
  { l: 'C', t: 'Clean heart', say: 'Tell God you are sorry for the wrong things you did.', ex: 'God, I am sorry for the times I was unkind or did not obey. Please forgive me and help me do better.' },
  { l: 'T', t: 'Thank You', say: 'Thank God for what He gave you.', ex: 'Thank You for my family, my food, my friends and this new day.' },
  { l: 'S', t: 'Say what I need', say: 'This is a fancy word called supplication. It just means asking God for what you need, and for other people.', ex: 'Please help my friend who is sick. Please help me be brave. Please keep my family safe.' },
];

// Short guided prayers. Each step is one screen; children tap to go on.
export const KID_PRAYERS = [
  { id: 'morning', n: 'Good morning prayer', e: 'sun', steps: [
    'Take a deep breath. God is right here with you.',
    'Say: Good morning, God. Thank You for a brand new day.',
    'Think of one thing you are excited about today. Tell God about it.',
    'Say: Please help me to be kind and brave today.',
    'Say: Amen. That means “I mean it!”' ] },
  { id: 'night', n: 'Bedtime prayer', e: 'moon', steps: [
    'Get cozy. Close your eyes if you like. God is right here with you.',
    'Think of one good thing that happened today. Say: Thank You, God, for that.',
    'Is there anything you want to say sorry for? Tell God. He forgives you.',
    'Think of someone you love. Ask God to take care of them tonight.',
    'Say: God, I am going to sleep now. Thank You for watching over me. Amen.' ] },
  { id: 'thanks', n: 'Thank-You prayer', e: 'heart', steps: [
    'Count three things you are thankful for. Hold up a finger for each one.',
    'Say: Thank You, God, for each one of them.',
    'Think of a person who helped you this week. Thank God for them.',
    'Say: Thank You, God, that You love me. Amen.' ] },
  { id: 'meal', n: 'Mealtime prayer', e: 'bread', steps: [
    'Look at your food. Someone worked hard to bring it to you.',
    'Say: Thank You, God, for this food and for the people who made it.',
    'Say: Please help children everywhere to have food too. Amen.' ] },
  { id: 'scared', n: 'When I feel scared', e: 'shield', steps: [
    'It is okay to feel scared. Take a slow breath in, and a slow breath out.',
    'Tell God what you are afraid of. He is listening.',
    'Say: God, I am scared, but You are with me. Please help me feel brave.',
    'Remember: God is with you wherever you go. Amen.' ] },
  { id: 'sorry', n: 'Saying sorry prayer', e: 'sparkle', steps: [
    'Think about something you did that was not kind or not right.',
    'Tell God what it was. You can say it out loud or in your head.',
    'Say: I am sorry, God. Please forgive me. God loves to forgive.',
    'Ask God to help you do better. Maybe you can say sorry to someone too. Amen.' ] },
  { id: 'friend', n: 'Praying for someone', e: 'family', steps: [
    'Think of someone who needs help. It could be a friend, a grandparent or a neighbor.',
    'Tell God their name.',
    'Say: God, please help them and be close to them.',
    'Ask God if there is something kind you could do for them. Amen.' ] },
];

// One idea a day for the Home screen.
export const KID_DAILY = [
  'Thank God for three things you can see right now.',
  'Pray for someone in your family by name.',
  'Tell God about the best part of your day.',
  'Ask God to help you be kind to someone who is hard to be kind to.',
  'Pray for a friend who is having a hard day.',
  'Thank God for the food you ate today.',
  'Tell God one thing you are worried about, and ask for His help.',
  'Say sorry to God for something, then thank Him that He forgives.',
  'Pray for your teacher, your coach or your pastor.',
  'Thank God for something you are good at.',
  'Pray for people who do not have a home or enough food.',
  'Ask God to show you someone you can help today.',
  'Praise God for something He made: a tree, an animal, the sky.',
  'Pray for your pet, or an animal you love.',
];
