import type {
  BiblicalCharacter,
  BiblicalEvent,
  BiblicalLocation,
  DiscoveryMission,
} from '../types/bibletron.ts';

export const BIBLE_WORLD_LOCATIONS: BiblicalLocation[] = [
  {
    id: 'jerusalem',
    name: 'Jerusalem',
    type: 'City',
    region: 'Judean Hill Country',
    era: 'Davidic Monarchy through Early Church',
    xPercent: 56,
    yPercent: 62,
    summary:
      'The central spiritual city of Israel, site of Solomon’s Temple, Jesus’ crucifixion and resurrection, and Pentecost.',
    historicalContext:
      'Perched on limestone ridges between the Kidron and Hinnom valleys, fortified by David and rebuilt under Nehemiah.',
    reconstructionImage: '/src/assets/images/bible_world_jerusalem_1796568459495.jpg',
    reconstructionLabel:
      'Artistic historical reconstruction of 10th-century BC Jerusalem & Temple Mount informed by 1 Kings 6–8 and archaeology; architectural details are interpretive.',
    eventsHere: [
      'David brings the Ark to Jerusalem (2 Samuel 6)',
      'Solomon dedicates the First Temple (1 Kings 8)',
      'Nehemiah rebuilds the city walls (Nehemiah 2–6)',
      'Jesus’ crucifixion, resurrection, and Pentecost (Luke 23–24, Acts 2)',
    ],
    relatedPeople: ['David', 'Solomon', 'Isaiah', 'Nehemiah', 'Jesus', 'Peter'],
    scriptures: [
      { bookId: '2SA', bookName: '2 Samuel', chapter: 5, verseStart: 7, label: '2 Samuel 5:7' },
      { bookId: 'PSA', bookName: 'Psalms', chapter: 122, verseStart: 1, label: 'Psalm 122:1' },
      { bookId: 'ACT', bookName: 'Acts', chapter: 2, verseStart: 1, label: 'Acts 2:1' },
    ],
    aiQuestions: [
      'Why did Jerusalem become central in Israel’s worship?',
      'How did Jerusalem look during Jesus’ ministry compared to Solomon’s era?',
    ],
  },
  {
    id: 'bethlehem',
    name: 'Bethlehem',
    type: 'City',
    region: 'Judah (6 miles south of Jerusalem)',
    era: 'Judges to Gospel Era',
    xPercent: 54,
    yPercent: 66,
    summary:
      'Town of Ruth and Boaz, hometown of King David, and birthplace of Jesus the Messiah.',
    historicalContext:
      'Known in early texts as Ephrathah ("fruitful"), surrounded by terraced barley fields and shepherd hillsides.',
    eventsHere: [
      'Ruth gleans in Boaz’s barley fields (Ruth 2)',
      'Samuel anoints young David (1 Samuel 16)',
      'Birth of Jesus (Luke 2:1–20)',
    ],
    relatedPeople: ['Ruth', 'Boaz', 'David', 'Mary', 'Joseph', 'Jesus'],
    scriptures: [
      { bookId: 'RUT', bookName: 'Ruth', chapter: 1, verseStart: 22, label: 'Ruth 1:22' },
      { bookId: 'MIC', bookName: 'Micah', chapter: 5, verseStart: 2, label: 'Micah 5:2' },
      { bookId: 'LUK', bookName: 'Luke', chapter: 2, verseStart: 4, label: 'Luke 2:4' },
    ],
    aiQuestions: [
      'Why is Bethlehem connected to both King David and Jesus?',
      'What does Ruth’s story teach about life in Bethlehem?',
    ],
  },
  {
    id: 'galilee',
    name: 'Sea of Galilee & Capernaum',
    type: 'Water',
    region: 'Northern Israel (Galilee)',
    era: '1st Century Ministry of Jesus',
    xPercent: 60,
    yPercent: 34,
    summary:
      'Freshwater lake surrounded by fishing harbors where Jesus called disciples, taught parables, and stilled storms.',
    historicalContext:
      'Sitting ~210 meters below sea level, sudden winds funnel down surrounding hills, creating fierce squalls on the water.',
    reconstructionImage: '/src/assets/images/bible_world_galilee_1796568460518.jpg',
    reconstructionLabel:
      'Artistic reconstruction of a 1st-century basalt fishing harbor at Capernaum; boat dimensions draw on the 1st-century Galilee Boat archaeological discovery.',
    eventsHere: [
      'Calling of Peter, Andrew, James, and John (Matthew 4:18–22)',
      'Jesus calms the storm (Mark 4:35–41)',
      'Sermon on the Mount overlooking the north shore (Matthew 5–7)',
    ],
    relatedPeople: ['Jesus', 'Peter', 'Andrew', 'James', 'John', 'Matthew'],
    scriptures: [
      { bookId: 'MAT', bookName: 'Matthew', chapter: 4, verseStart: 18, label: 'Matthew 4:18' },
      { bookId: 'MRK', bookName: 'Mark', chapter: 4, verseStart: 39, label: 'Mark 4:39' },
      { bookId: 'MAT', bookName: 'Matthew', chapter: 5, verseStart: 3, label: 'Matthew 5:3' },
    ],
    aiQuestions: [
      'Why did Jesus spend most of his public ministry around Galilee?',
      'What do archaeological finds tell us about 1st-century fishing on the lake?',
    ],
  },
  {
    id: 'nazareth',
    name: 'Nazareth',
    type: 'City',
    region: 'Lower Galilee',
    era: '1st Century Judea',
    xPercent: 54,
    yPercent: 37,
    summary:
      'Hillside agricultural village where Mary received Gabriel’s announcement and Jesus grew up in Joseph’s household.',
    historicalContext:
      'A modest village of a few hundred residents nestled in limestone hills overlooking the Jezreel Valley.',
    eventsHere: [
      'The Annunciation to Mary (Luke 1:26–38)',
      'Jesus’ boyhood years (Luke 2:39–52)',
      'Jesus reads Isaiah 61 in the synagogue (Luke 4:16–21)',
    ],
    relatedPeople: ['Mary', 'Joseph', 'Jesus'],
    scriptures: [
      { bookId: 'LUK', bookName: 'Luke', chapter: 1, verseStart: 26, label: 'Luke 1:26' },
      { bookId: 'LUK', bookName: 'Luke', chapter: 4, verseStart: 16, label: 'Luke 4:16' },
    ],
    aiQuestions: ['What was everyday village life like in 1st-century Nazareth?'],
  },
  {
    id: 'jericho',
    name: 'Jericho',
    type: 'City',
    region: 'Jordan Valley Oasis',
    era: 'Joshua through Gospel Era',
    xPercent: 59,
    yPercent: 59,
    summary:
      'Ancient desert oasis city near the Jordan River, Israel’s first city entered in Canaan and setting of Zacchaeus’ transformation.',
    historicalContext:
      'One of the lowest and oldest fortified oasis settlements in the world, watered by perennial springs.',
    eventsHere: [
      'Rahab shelters Israelite spies and walls fall (Joshua 2 & 6)',
      'Elijah & Elisha cross the Jordan nearby (2 Kings 2)',
      'Jesus heals Bartimaeus and dines with Zacchaeus (Luke 18–19)',
    ],
    relatedPeople: ['Joshua', 'Rahab', 'Elisha', 'Bartimaeus', 'Zacchaeus', 'Jesus'],
    scriptures: [
      { bookId: 'JOS', bookName: 'Joshua', chapter: 6, verseStart: 1, label: 'Joshua 6:1' },
      { bookId: 'LUK', bookName: 'Luke', chapter: 19, verseStart: 1, label: 'Luke 19:1' },
    ],
    aiQuestions: ['Why does Jericho appear at pivotal turning points in both Testaments?'],
  },
  {
    id: 'sinai',
    name: 'Mount Sinai & Wilderness',
    type: 'Mountain',
    region: 'Sinai Peninsula',
    era: 'Exodus (~1446–1250 BC)',
    xPercent: 44,
    yPercent: 84,
    summary:
      'Granite mountain where Moses encountered the burning bush and Israel received the Ten Commandments and Tabernacle covenant.',
    historicalContext:
      'Arid mountain ridges and desert wadis; the exact geographical peak remains a topic of scholarly discussion.',
    reconstructionImage: '/src/assets/images/bible_world_exodus_1796568459920.jpg',
    reconstructionLabel:
      'Artistic reconstruction of the Nile-to-Sinai transition; exact Red Sea crossing and Sinai peak locations remain uncertain among historians.',
    eventsHere: [
      'Burning bush call of Moses (Exodus 3)',
      'Giving of the Ten Commandments (Exodus 19–20)',
      'Elijah hears the gentle whisper (1 Kings 19)',
    ],
    relatedPeople: ['Moses', 'Aaron', 'Miriam', 'Joshua', 'Elijah'],
    scriptures: [
      { bookId: 'EXO', bookName: 'Exodus', chapter: 3, verseStart: 1, label: 'Exodus 3:1' },
      { bookId: 'EXO', bookName: 'Exodus', chapter: 20, verseStart: 1, label: 'Exodus 20:1' },
    ],
    aiQuestions: [
      'What happened at Mount Sinai after Israel crossed the Red Sea?',
      'Why do historians debate the exact location of Mount Sinai?',
    ],
  },
  {
    id: 'egypt',
    name: 'Egypt & Nile Delta',
    type: 'Region',
    region: 'Northeast Africa',
    era: 'Patriarchs, Exodus & Infancy of Jesus',
    xPercent: 24,
    yPercent: 78,
    summary:
      'Land of Joseph’s stewardship, Israel’s centuries of growth and slavery, the plagues and Passover, and later refuge for Mary, Joseph, and Jesus.',
    historicalContext:
      'The eastern Nile Delta (Goshen) bordered Canaanite trade roads and New Kingdom royal capitals.',
    reconstructionImage: '/src/assets/images/bible_world_exodus_1796568459920.jpg',
    reconstructionLabel:
      'Artistic landscape depicting the eastern Nile agricultural frontier bordering the Sinai desert.',
    eventsHere: [
      'Joseph rises to steward Egypt during famine (Genesis 41–45)',
      'Moses confronts Pharaoh & Passover deliverance (Exodus 5–12)',
      'Holy family flees Bethlehem to Egypt (Matthew 2:13–15)',
    ],
    relatedPeople: ['Joseph', 'Moses', 'Miriam', 'Pharaoh', 'Mary', 'Jesus'],
    scriptures: [
      { bookId: 'GEN', bookName: 'Genesis', chapter: 45, verseStart: 7, label: 'Genesis 45:7' },
      { bookId: 'EXO', bookName: 'Exodus', chapter: 14, verseStart: 13, label: 'Exodus 14:13' },
      { bookId: 'MAT', bookName: 'Matthew', chapter: 2, verseStart: 13, label: 'Matthew 2:13' },
    ],
    aiQuestions: [
      'Why did Moses confront Pharaoh?',
      'What was the significance of the first Passover in Egypt?',
    ],
  },
  {
    id: 'damascus',
    name: 'Damascus',
    type: 'City',
    region: 'Syria',
    era: 'Old & New Testament',
    xPercent: 68,
    yPercent: 25,
    summary:
      'Ancient oasis city where Saul of Tarsus encountered the risen Jesus on the road and began proclaiming the gospel.',
    historicalContext:
      'One of the oldest continuously inhabited cities, sitting along caravan routes east of Mount Hermon.',
    eventsHere: [
      'Naaman seeks healing in Israel (2 Kings 5)',
      'Conversion of Saul/Paul on the Damascus road (Acts 9)',
    ],
    relatedPeople: ['Naaman', 'Elisha', 'Paul', 'Ananias'],
    scriptures: [
      { bookId: 'ACT', bookName: 'Acts', chapter: 9, verseStart: 3, label: 'Acts 9:3' },
      { bookId: '2KI', bookName: '2 Kings', chapter: 5, verseStart: 1, label: '2 Kings 5:1' },
    ],
    aiQuestions: ['How did Saul’s encounter near Damascus reshape the early church?'],
  },
  {
    id: 'antioch',
    name: 'Antioch (Syria)',
    type: 'City',
    region: 'Orontes River Valley',
    era: 'Early Church (1st Century AD)',
    xPercent: 67,
    yPercent: 14,
    summary:
      'Cosmopolitan hub where disciples were first called "Christians" and Paul and Barnabas launched missionary journeys.',
    historicalContext:
      'Third-largest city of the Roman Empire, bridging Jewish synagogues and diverse Greco-Roman households.',
    eventsHere: [
      'Disciples first called Christians (Acts 11:26)',
      'Commissioning of Barnabas and Paul (Acts 13:1–3)',
    ],
    relatedPeople: ['Barnabas', 'Paul', 'Luke'],
    scriptures: [
      { bookId: 'ACT', bookName: 'Acts', chapter: 11, verseStart: 26, label: 'Acts 11:26' },
      { bookId: 'ACT', bookName: 'Acts', chapter: 13, verseStart: 1, label: 'Acts 13:1' },
    ],
    aiQuestions: ['Why was Antioch so influential for early Christian missions?'],
  },
];

export const BIBLICAL_CHARACTERS: BiblicalCharacter[] = [
  {
    id: 'moses',
    name: 'Moses',
    role: 'Prophet, Deliverer & Lawgiver',
    era: 'Exodus & Wilderness (~1446–1250 BC)',
    family: 'Son of Amram & Jochebed (tribe of Levi); brother of Miriam and Aaron; husband of Zipporah.',
    biography:
      'Born during Pharaoh’s decree against Hebrew sons, rescued from the Nile by Pharaoh’s daughter, raised in Egypt’s court, and called from Midian at the burning bush to lead Israel to freedom and covenant at Sinai.',
    importantEvents: [
      'Rescued in a basket on the Nile (Exodus 2)',
      'Call at the burning bush at Horeb (Exodus 3)',
      'Passover & Red Sea deliverance (Exodus 12–14)',
      'Receiving the Torah at Mount Sinai (Exodus 19–20)',
    ],
    relationships: ['Miriam (sister)', 'Aaron (brother & spokesman)', 'Joshua (apprentice)', 'Jethro (father-in-law)'],
    lessons: [
      'Reluctance and weakness do not disqualify someone God calls.',
      'True leadership intercedes for people rather than seeking personal glory.',
    ],
    scriptures: [
      { bookId: 'EXO', bookName: 'Exodus', chapter: 3, verseStart: 10, label: 'Exodus 3:10' },
      { bookId: 'EXO', bookName: 'Exodus', chapter: 14, verseStart: 13, label: 'Exodus 14:13' },
      { bookId: 'DEU', bookName: 'Deuteronomy', chapter: 34, verseStart: 10, label: 'Deuteronomy 34:10' },
    ],
    aiQuestions: [
      'Why did Moses feel unqualified at the burning bush?',
      'How does Deuteronomy describe Moses’ legacy as a prophet?',
    ],
  },
  {
    id: 'david',
    name: 'David',
    role: 'Shepherd, Psalmist & King of Israel',
    era: 'United Monarchy (~1040–970 BC)',
    family: 'Youngest son of Jesse of Bethlehem; father of Solomon; friend of Jonathan.',
    biography:
      'Anointed by Samuel while tending sheep, David trusted God against Goliath, composed dozens of Psalms during wilderness exile and kingship, united Jerusalem, and received an enduring covenant promise despite tragic moral failures.',
    importantEvents: [
      'Anointed in Bethlehem (1 Samuel 16)',
      'Facing Goliath in the Valley of Elah (1 Samuel 17)',
      'Establishing Jerusalem & bringing the Ark (2 Samuel 5–6)',
      'Honest repentance in Psalm 51 (2 Samuel 12)',
    ],
    relationships: ['Jonathan (covenant friend)', 'Samuel (prophet)', 'Nathan (counselor)', 'Solomon (son)'],
    lessons: [
      'God looks at the heart rather than outward stature.',
      'Honest repentance opens the way back to grace even after serious failure.',
    ],
    scriptures: [
      { bookId: '1SA', bookName: '1 Samuel', chapter: 16, verseStart: 7, label: '1 Samuel 16:7' },
      { bookId: 'PSA', bookName: 'Psalms', chapter: 23, verseStart: 1, label: 'Psalm 23:1' },
      { bookId: '2SA', bookName: '2 Samuel', chapter: 7, verseStart: 16, label: '2 Samuel 7:16' },
    ],
    aiQuestions: [
      'Why is David called a man after God’s own heart despite his flaws?',
      'How do the Psalms reflect David’s real experiences?',
    ],
  },
  {
    id: 'esther',
    name: 'Esther (Hadassah)',
    role: 'Queen in Susa & Deliverer of Her People',
    era: 'Persian Period (~483–473 BC)',
    family: 'Orphaned daughter of Abihail; raised by her older cousin Mordecai.',
    biography:
      'Brought into the royal Persian court of Susa, Esther risked her life by approaching King Xerxes uninvited to expose Haman’s decree and preserve the Jewish community.',
    importantEvents: [
      'Raised by Mordecai in Susa (Esther 2)',
      'Mordecai’s challenge: "for such a time as this" (Esther 4:14)',
      'Two banquets & courageous appeal before the king (Esther 5–7)',
    ],
    relationships: ['Mordecai (guardian & cousin)', 'King Xerxes (Ahasuerus)', 'Haman (adversary)'],
    lessons: [
      'God’s providence works even when God’s name is not spoken aloud.',
      'Courage means using one’s position to protect the vulnerable.',
    ],
    scriptures: [
      { bookId: 'EST', bookName: 'Esther', chapter: 4, verseStart: 14, label: 'Esther 4:14' },
      { bookId: 'EST', bookName: 'Esther', chapter: 4, verseStart: 16, label: 'Esther 4:16' },
    ],
    aiQuestions: ['Why does the Book of Esther never explicitly mention the word "God"?'],
  },
  {
    id: 'jesus',
    name: 'Jesus of Nazareth',
    role: 'Messiah, Teacher & Savior in Christian Faith',
    era: '1st Century Judea & Galilee',
    family: 'Born to Mary in Bethlehem; raised in Nazareth under Joseph’s care.',
    biography:
      'Proclaimed the Kingdom of God through parables, the Sermon on the Mount, compassion for outcasts, and healing signs; crucified under Pontius Pilate in Jerusalem and proclaimed risen on the third day.',
    importantEvents: [
      'Birth in Bethlehem & childhood in Nazareth (Luke 2)',
      'Sermon on the Mount in Galilee (Matthew 5–7)',
      'Conversation with Nicodemus (John 3)',
      'Crucifixion & Resurrection in Jerusalem (John 19–20)',
    ],
    relationships: ['Mary (mother)', 'Peter, James & John (apostles)', 'Mary Magdalene', 'Lazarus, Martha & Mary'],
    lessons: [
      'Love of God and neighbor stands at the center of all Scripture.',
      'True greatness is expressed through humble service and peacemaking.',
    ],
    scriptures: [
      { bookId: 'JHN', bookName: 'John', chapter: 1, verseStart: 14, label: 'John 1:14' },
      { bookId: 'JHN', bookName: 'John', chapter: 3, verseStart: 16, label: 'John 3:16' },
      { bookId: 'MAT', bookName: 'Matthew', chapter: 5, verseStart: 9, label: 'Matthew 5:9' },
    ],
    aiQuestions: [
      'Why did Jesus teach primarily through parables?',
      'How do the four Gospels complement each other in portraying Jesus?',
    ],
  },
  {
    id: 'paul',
    name: 'Paul (Saul of Tarsus)',
    role: 'Apostle to the Nations & Epistles Author',
    era: 'Early Church (~33–67 AD)',
    family: 'Jewish Benjamite from Tarsus; Roman citizen; mentored Timothy and Titus.',
    biography:
      'Once a fierce persecutor of the early Jesus movement, Paul encountered the risen Christ near Damascus, traveled thousands of miles across the Mediterranean planting churches, and wrote thirteen New Testament letters.',
    importantEvents: [
      'Damascus road transformation (Acts 9)',
      'Commissioned from Antioch (Acts 13)',
      'Philippi, Athens & Corinth journeys (Acts 16–18)',
      'Letters from Rome & Ephesus (Romans, Philippians, Ephesians)',
    ],
    relationships: ['Barnabas (early partner)', 'Timothy (protégé)', 'Priscilla & Aquila', 'Luke (physician & companion)'],
    lessons: [
      'Grace transforms even deeply misguided zeal into humble service.',
      'Reconciled community transcends ethnic and social divisions.',
    ],
    scriptures: [
      { bookId: 'ACT', bookName: 'Acts', chapter: 9, verseStart: 3, label: 'Acts 9:3' },
      { bookId: 'ROM', bookName: 'Romans', chapter: 8, verseStart: 38, label: 'Romans 8:38' },
      { bookId: 'PHP', bookName: 'Philippians', chapter: 4, verseStart: 6, label: 'Philippians 4:6' },
    ],
    aiQuestions: [
      'How did Paul’s Roman citizenship and Jewish scholarship shape his ministry?',
      'What are the major themes of Paul’s letter to the Romans?',
    ],
  },
];

export const BIBLICAL_EVENTS: BiblicalEvent[] = [
  {
    id: 'moses_exodus',
    title: 'Moses — The Exodus',
    subtitle: 'From Egyptian bondage through the Red Sea to Sinai',
    era: '~1446–1250 BC · Old Testament',
    locationIds: ['egypt', 'sinai'],
    characterIds: ['moses'],
    summary:
      'Experience the six-step narrative of Israel’s liberation from slavery in Egypt, the Passover night, the crossing of the sea, and the covenant at Sinai.',
    reconstructionImage: '/src/assets/images/bible_world_exodus_1796568459920.jpg',
    reconstructionNotice:
      'Visuals are artistic historical reconstructions based on Exodus 1–20; exact archaeological dates and route markers remain actively studied by scholars.',
    achievementTitle: 'Exodus Explorer',
    steps: [
      {
        stepNumber: 1,
        title: 'Introduction — Bondage & the Burning Bush',
        narrative:
          'After Joseph’s generation passed away, a new Pharaoh enslaved the Israelites in Egypt. Moses, spared as an infant on the Nile, fled to Midian—where God spoke to him from a burning bush to return and lead his people out.',
        biblicalRecordNote: 'Biblical account: Exodus 1–4.',
        locationLabel: 'Egypt & Midian (Horeb)',
        scriptures: [{ bookId: 'EXO', bookName: 'Exodus', chapter: 3, verseStart: 10, label: 'Exodus 3:10' }],
        aiPrompts: ['Why did Moses confront Pharaoh?'],
      },
      {
        stepNumber: 2,
        title: 'Explore the Locations — Nile Delta to Red Sea',
        narrative:
          'Israel lived in Goshen along the eastern Nile Delta before traveling toward the edge of the Sea of Reeds ("Yam Suph") and southward into the granite wilderness of Sinai.',
        biblicalRecordNote: 'Geographical note: "Yam Suph" literally means Sea of Reeds; multiple crossing sites are discussed historically.',
        locationLabel: 'Goshen · Sea Crossing · Sinai',
        scriptures: [{ bookId: 'EXO', bookName: 'Exodus', chapter: 14, verseStart: 21, label: 'Exodus 14:21' }],
        aiPrompts: ['Where is the Red Sea crossing thought to have taken place?'],
      },
      {
        stepNumber: 3,
        title: 'Discover the Events — Plagues, Passover & Departure',
        narrative:
          'Ten signs confronted Egypt’s gods and Pharaoh’s hardened heart. On the night of Passover, Israel shared an unleavened meal in haste, marked their doorframes, and departed Egypt as a free people.',
        biblicalRecordNote: 'Biblical account: Exodus 7–12.',
        locationLabel: 'Egypt',
        scriptures: [{ bookId: 'EXO', bookName: 'Exodus', chapter: 12, verseStart: 1, label: 'Exodus 12:1' }],
        aiPrompts: ['What was the significance of Passover?'],
      },
      {
        stepNumber: 4,
        title: 'Scripture Connection — Standing Still at the Sea',
        narrative:
          'Cornered between Pharaoh’s pursuing chariots and deep water, Moses instructed the people: "Fear ye not, stand still, and see the salvation of the LORD." An east wind parted the waters for dry passage.',
        biblicalRecordNote: 'Direct text anchor: Exodus 14:13–22.',
        locationLabel: 'Red Sea Shore',
        scriptures: [{ bookId: 'EXO', bookName: 'Exodus', chapter: 14, verseStart: 13, verseEnd: 22, label: 'Exodus 14:13–22' }],
        aiPrompts: ['What happened at the Red Sea in Exodus 14?'],
      },
      {
        stepNumber: 5,
        title: 'Ask Bibletron — Deeper Inquiry',
        narrative:
          'Pause at Mount Sinai to examine why deliverance precedes the Ten Commandments: God frees Israel by grace before calling them into a covenant community of justice and worship.',
        biblicalRecordNote: 'Interpretive reflection grounded in Exodus 19–20.',
        locationLabel: 'Mount Sinai',
        scriptures: [{ bookId: 'EXO', bookName: 'Exodus', chapter: 20, verseStart: 1, label: 'Exodus 20:1' }],
        aiPrompts: [
          'Why did Moses confront Pharaoh?',
          'What was the significance of Passover?',
          'What happened at the Red Sea?',
        ],
      },
      {
        stepNumber: 6,
        title: 'Knowledge Challenge — Complete the Exploration',
        narrative:
          'Verify what you discovered across Egypt, the sea crossing, and Sinai to unlock your Exodus Explorer achievement.',
        biblicalRecordNote: 'Complete the challenge question below.',
        scriptures: [{ bookId: 'EXO', bookName: 'Exodus', chapter: 14, verseStart: 14, label: 'Exodus 14:14' }],
        aiPrompts: [],
      },
    ],
    challenge: {
      question:
        'According to Exodus 14:13–14, what did Moses tell the frightened Israelites before the sea parted?',
      options: [
        'Fear not, stand still, and see the salvation of the LORD',
        'Build ships across the Nile Delta',
        'Negotiate a treaty with Pharaoh’s captains',
      ],
      correctIndex: 0,
      explanation:
        'Moses called Israel to trust God’s deliverance: "The LORD shall fight for you, and ye shall hold your peace."',
      scriptureRef: { bookId: 'EXO', bookName: 'Exodus', chapter: 14, verseStart: 13, label: 'Exodus 14:13' },
    },
  },
  {
    id: 'david_goliath',
    title: 'David & Goliath in the Valley of Elah',
    subtitle: 'Faith over outward stature',
    era: '~1025 BC · Old Testament',
    locationIds: ['bethlehem', 'jerusalem'],
    characterIds: ['david'],
    summary:
      'Trace how a young shepherd from Bethlehem stepped into the Valley of Elah trusting God’s faithfulness rather than royal armor.',
    reconstructionNotice:
      'Narrative details follow 1 Samuel 17; Valley of Elah topography is known in modern Israel’s Judean foothills.',
    achievementTitle: 'Elah Valley Scholar',
    steps: [
      {
        stepNumber: 1,
        title: 'Two Armies Across the Valley',
        narrative:
          'Philistine and Israelite camps faced each other on opposite ridges of the Valley of Elah while Goliath issued a forty-day challenge.',
        biblicalRecordNote: 'Biblical account: 1 Samuel 17:1–16.',
        scriptures: [{ bookId: '1SA', bookName: '1 Samuel', chapter: 17, verseStart: 1, label: '1 Samuel 17:1' }],
        aiPrompts: ['Why was the Valley of Elah strategically important?'],
      },
      {
        stepNumber: 2,
        title: 'A Shepherd’s Trust & Five Smooth Stones',
        narrative:
          'Refusing Saul’s heavy bronze armor, David drew five smooth stones from the wadi brook, declaring that "the battle is the LORD’s."',
        biblicalRecordNote: 'Biblical account: 1 Samuel 17:38–47.',
        scriptures: [{ bookId: '1SA', bookName: '1 Samuel', chapter: 17, verseStart: 45, label: '1 Samuel 17:45' }],
        aiPrompts: ['What does David’s declaration in 1 Samuel 17:47 teach?'],
      },
    ],
    challenge: {
      question: 'Why did David decline King Saul’s armor before facing Goliath?',
      options: [
        'He had not tested it and trusted God’s rescue as he had while shepherding',
        'He planned to flee back to Bethlehem',
        'Saul forbade anyone else from wearing bronze',
      ],
      correctIndex: 0,
      explanation: 'In 1 Samuel 17:37–39, David explains he cannot walk in unfamiliar armor and recalls God rescuing him from lion and bear.',
      scriptureRef: { bookId: '1SA', bookName: '1 Samuel', chapter: 17, verseStart: 37, label: '1 Samuel 17:37' },
    },
  },
  {
    id: 'birth_of_jesus',
    title: 'The Birth of Jesus in Bethlehem',
    subtitle: 'Prophecy, humility & joy to all people',
    era: '~4 BC · Gospels',
    locationIds: ['nazareth', 'bethlehem', 'egypt'],
    characterIds: ['jesus'],
    summary:
      'Follow the journey from Nazareth to Bethlehem under Augustus’ census, the shepherds’ hillside visit, and the flight to Egypt.',
    reconstructionNotice:
      'Combines Luke 1–2 and Matthew 2; exact dates of the census and Magi visit are discussed in New Testament scholarship.',
    achievementTitle: 'Bethlehem Chronicler',
    steps: [
      {
        stepNumber: 1,
        title: 'From Nazareth to Bethlehem',
        narrative:
          'Joseph and Mary traveled roughly 90 miles south from Nazareth in Galilee to David’s ancestral town of Bethlehem in Judea.',
        biblicalRecordNote: 'Biblical account: Luke 2:1–7.',
        scriptures: [{ bookId: 'LUK', bookName: 'Luke', chapter: 2, verseStart: 4, label: 'Luke 2:4' }],
        aiPrompts: ['Why was Jesus born in Bethlehem instead of Nazareth?'],
      },
      {
        stepNumber: 2,
        title: 'Shepherds & Good News of Great Joy',
        narrative:
          'Instead of royal courtiers, humble shepherds keeping watch outside Bethlehem were first to hear the announcement of peace.',
        biblicalRecordNote: 'Biblical account: Luke 2:8–20.',
        scriptures: [{ bookId: 'MIC', bookName: 'Micah', chapter: 5, verseStart: 2, label: 'Micah 5:2' }],
        aiPrompts: ['Why did Luke highlight shepherds visiting the newborn Jesus?'],
      },
    ],
    challenge: {
      question: 'Which Old Testament prophet foretold that a ruler would come forth from Bethlehem?',
      options: ['Micah', 'Jonah', 'Nahum'],
      correctIndex: 0,
      explanation: 'Micah 5:2 names Bethlehem Ephrathah as the birthplace of Israel’s promised ruler.',
      scriptureRef: { bookId: 'MIC', bookName: 'Micah', chapter: 5, verseStart: 2, label: 'Micah 5:2' },
    },
  },
  {
    id: 'pauls_journeys',
    title: 'Paul’s Mediterranean Journeys',
    subtitle: 'From Damascus & Antioch across the Roman world',
    era: '~46–62 AD · Acts & Epistles',
    locationIds: ['jerusalem', 'damascus', 'antioch'],
    characterIds: ['paul'],
    summary:
      'Trace the expansion of the early church along Roman roads and sea lanes from Antioch to Philippi, Corinth, Ephesus, and Rome.',
    reconstructionNotice:
      'Follows Acts 9–28 and Paul’s epistles; dates of individual journeys are approximate.',
    achievementTitle: 'Mediterranean Witness',
    steps: [
      {
        stepNumber: 1,
        title: 'Damascus Road & Antioch Commissioning',
        narrative:
          'Transformed outside Damascus, Saul became Paul and served alongside Barnabas in Antioch, where believers were first called Christians.',
        biblicalRecordNote: 'Biblical account: Acts 9 & Acts 11–13.',
        scriptures: [{ bookId: 'ACT', bookName: 'Acts', chapter: 11, verseStart: 26, label: 'Acts 11:26' }],
        aiPrompts: ['How did Paul’s missionary strategy use major Roman cities?'],
      },
      {
        stepNumber: 2,
        title: 'Letters Shaping the Churches',
        narrative:
          'Even during imprisonment, Paul wrote enduring letters to Romans, Corinthians, Ephesians, and Philippians.',
        biblicalRecordNote: 'Direct text anchor: Philippians 4:6–7 & Romans 8.',
        scriptures: [{ bookId: 'PHP', bookName: 'Philippians', chapter: 4, verseStart: 6, label: 'Philippians 4:6' }],
        aiPrompts: ['Which letters did Paul write while imprisoned?'],
      },
    ],
    challenge: {
      question: 'In which city were followers of Jesus first called "Christians"?',
      options: ['Antioch', 'Corinth', 'Jericho'],
      correctIndex: 0,
      explanation: 'Acts 11:26 records that the disciples were first called Christians in Antioch.',
      scriptureRef: { bookId: 'ACT', bookName: 'Acts', chapter: 11, verseStart: 26, label: 'Acts 11:26' },
    },
  },
];

export const DISCOVERY_MISSIONS: DiscoveryMission[] = [
  {
    id: 'mission_exodus',
    title: 'Mission 01 · Trail of the Exodus',
    theme: 'Egypt to Mount Sinai',
    description:
      'Follow Scripture clues from Goshen through the parted waters to the foot of Mount Sinai.',
    achievementTitle: 'Exodus Explorer',
    xpReward: 150,
    clues: [
      {
        id: 'me_1',
        prompt: 'In Exodus 3, where was Moses tending sheep when he encountered the burning bush?',
        options: ['Horeb (Mount Sinai)', 'Jericho', 'Damascus'],
        correctIndex: 0,
        scriptureHint: { bookId: 'EXO', bookName: 'Exodus', chapter: 3, verseStart: 1, label: 'Exodus 3:1' },
        explanation: 'Exodus 3:1 places Moses at Horeb, the mountain of God.',
      },
      {
        id: 'me_2',
        prompt: 'What wind did God use throughout the night in Exodus 14:21 to drive back the sea?',
        options: ['A strong east wind', 'A calm northern breeze', 'A winter snowstorm'],
        correctIndex: 0,
        scriptureHint: { bookId: 'EXO', bookName: 'Exodus', chapter: 14, verseStart: 21, label: 'Exodus 14:21' },
        explanation: 'Exodus 14:21 notes a strong east wind caused the sea to recede and made dry ground.',
      },
    ],
  },
  {
    id: 'mission_galilee',
    title: 'Mission 02 · Shores of Galilee',
    theme: '1st-Century Ministry of Jesus',
    description:
      'Investigate the towns and lakeside hills where Jesus taught the Beatitudes and calmed the storm.',
    achievementTitle: 'Galilee Navigator',
    xpReward: 150,
    clues: [
      {
        id: 'mg_1',
        prompt: 'Which Galilean village was Jesus’ boyhood home prior to moving his base toward Capernaum?',
        options: ['Nazareth', 'Bethlehem', 'Antioch'],
        correctIndex: 0,
        scriptureHint: { bookId: 'LUK', bookName: 'Luke', chapter: 4, verseStart: 16, label: 'Luke 4:16' },
        explanation: 'Luke 4:16 describes Nazareth as the place where Jesus had been brought up.',
      },
      {
        id: 'mg_2',
        prompt: 'Who are called "the light of the world" and "a city set on a hill" in Matthew 5:14?',
        options: ['Jesus’ disciples listening on the hillside', 'Roman governors', 'Temple guards'],
        correctIndex: 0,
        scriptureHint: { bookId: 'MAT', bookName: 'Matthew', chapter: 5, verseStart: 14, label: 'Matthew 5:14' },
        explanation: 'In Matthew 5:14–16, Jesus tells his followers to let their light shine through good works.',
      },
    ],
  },
  {
    id: 'mission_early_church',
    title: 'Mission 03 · Roads of the Early Church',
    theme: 'Jerusalem to Damascus & Antioch',
    description:
      'Trace the movement of the first believers beyond Judea across Syria and the Mediterranean.',
    achievementTitle: 'Acts Historian',
    xpReward: 150,
    clues: [
      {
        id: 'mec_1',
        prompt: 'On the road to which city did Saul experience a bright light and hear Jesus’ voice in Acts 9?',
        options: ['Damascus', 'Bethlehem', 'Nineveh'],
        correctIndex: 0,
        scriptureHint: { bookId: 'ACT', bookName: 'Acts', chapter: 9, verseStart: 3, label: 'Acts 9:3' },
        explanation: 'Acts 9:3 places Saul’s transformative encounter as he neared Damascus.',
      },
      {
        id: 'mec_2',
        prompt: 'In Acts 11:26, which church hosted Paul and Barnabas for a full year of teaching?',
        options: ['Antioch', 'Jericho', 'Sinai'],
        correctIndex: 0,
        scriptureHint: { bookId: 'ACT', bookName: 'Acts', chapter: 11, verseStart: 26, label: 'Acts 11:26' },
        explanation: 'Barnabas brought Saul from Tarsus to Antioch, where they taught for a whole year.',
      },
    ],
  },
];
