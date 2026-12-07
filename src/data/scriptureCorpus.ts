import { BOOK_MAP } from './bibleBooks.ts';
import type { BibleVerse, TranslationId } from '../types/bibletron.ts';

type VersePair = { verse: number; kjv: string; web: string };

const BUILTIN_CHAPTERS: Record<string, VersePair[]> = {
  'GEN:1': [
    { verse: 1, kjv: 'In the beginning God created the heaven and the earth.', web: 'In the beginning, God created the heavens and the earth.' },
    { verse: 2, kjv: 'And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.', web: 'The earth was formless and empty. Darkness was on the surface of the deep and God’s Spirit was hovering over the surface of the waters.' },
    { verse: 3, kjv: 'And God said, Let there be light: and there was light.', web: 'God said, “Let there be light,” and there was light.' },
    { verse: 4, kjv: 'And God saw the light, that it was good: and God divided the light from the darkness.', web: 'God saw the light, and saw that it was good. God divided the light from the darkness.' },
    { verse: 5, kjv: 'And God called the light Day, and the darkness he called Night. And the evening and the morning were the first day.', web: 'God called the light “day”, and the darkness he called “night”. There was evening and there was morning, the first day.' },
    { verse: 26, kjv: 'And God said, Let us make man in our image, after our likeness: and let them have dominion over the fish of the sea, and over the fowl of the air, and over the cattle, and over all the earth.', web: 'God said, “Let’s make man in our image, after our likeness. Let them have dominion over the fish of the sea, and over the birds of the sky, and over the livestock, and over all the earth.”' },
    { verse: 27, kjv: 'So God created man in his own image, in the image of God created he him; male and female created he them.', web: 'God created man in his own image. In God’s image he created him; male and female he created them.' },
    { verse: 31, kjv: 'And God saw every thing that he had made, and, behold, it was very good. And the evening and the morning were the sixth day.', web: 'God saw everything that he had made, and, behold, it was very good. There was evening and there was morning, a sixth day.' },
  ],
  'GEN:3': [
    { verse: 15, kjv: 'And I will put enmity between thee and the woman, and between thy seed and her seed; it shall bruise thy head, and thou shalt bruise his heel.', web: 'I will put hostility between you and the woman, and between your offspring and her offspring. He will bruise your head, and you will bruise his heel.' },
  ],
  'GEN:12': [
    { verse: 1, kjv: 'Now the LORD had said unto Abram, Get thee out of thy country, and from thy kindred, and from thy father’s house, unto a land that I will shew thee:', web: 'Now Yahweh said to Abram, “Leave your country, and your relatives, and your father’s house, and go to the land that I will show you.' },
    { verse: 2, kjv: 'And I will make of thee a great nation, and I will bless thee, and make thy name great; and thou shalt be a blessing:', web: 'I will make of you a great nation. I will bless you and make your name great. You will be a blessing.' },
    { verse: 3, kjv: 'And I will bless them that bless thee, and curse him that curseth thee: and in thee shall all families of the earth be blessed.', web: 'I will bless those who bless you, and I will curse him who treats you with contempt. All the families of the earth will be blessed through you.”' },
  ],
  'EXO:3': [
    { verse: 14, kjv: 'And God said unto Moses, I AM THAT I AM: and he said, Thus shalt thou say unto the children of Israel, I AM hath sent me unto you.', web: 'God said to Moses, “I AM WHO I AM,” and he said, “You shall tell the children of Israel this: ‘I AM has sent me to you.’”' },
  ],
  'EXO:14': [
    { verse: 13, kjv: 'And Moses said unto the people, Fear ye not, stand still, and see the salvation of the LORD, which he will shew to you to day.', web: 'Moses said to the people, “Don’t be afraid. Stand still, and see the salvation of Yahweh, which he will work for you today.”' },
    { verse: 14, kjv: 'The LORD shall fight for you, and ye shall hold your peace.', web: 'Yahweh will fight for you, and you shall be still.' },
    { verse: 21, kjv: 'And Moses stretched out his hand over the sea; and the LORD caused the sea to go back by a strong east wind all that night, and made the sea dry land, and the waters were divided.', web: 'Moses stretched out his hand over the sea, and Yahweh caused the sea to go back by a strong east wind all night, and made the sea dry land, and the waters were divided.' },
    { verse: 22, kjv: 'And the children of Israel went into the midst of the sea upon the dry ground: and the waters were a wall unto them on their right hand, and on their left.', web: 'The children of Israel went into the middle of the sea on the dry ground, and the waters were a wall to them on their right hand and on their left.' },
  ],
  'EXO:20': [
    { verse: 2, kjv: 'I am the LORD thy God, which have brought thee out of the land of Egypt, out of the house of bondage.', web: '“I am Yahweh your God, who brought you out of the land of Egypt, out of the house of bondage.' },
    { verse: 3, kjv: 'Thou shalt have no other gods before me.', web: 'You shall have no other gods before me.' },
    { verse: 12, kjv: 'Honour thy father and thy mother: that thy days may be long upon the land which the LORD thy God giveth thee.', web: '“Honor your father and your mother, that your days may be long in the land which Yahweh your God gives you.' },
  ],
  'DEU:6': [
    { verse: 4, kjv: 'Hear, O Israel: The LORD our God is one LORD:', web: 'Hear, Israel: Yahweh is our God. Yahweh is one.' },
    { verse: 5, kjv: 'And thou shalt love the LORD thy God with all thine heart, and with all thy soul, and with all thy might.', web: 'You shall love Yahweh your God with all your heart, with all your soul, and with all your might.' },
  ],
  'JOS:1': [
    { verse: 8, kjv: 'This book of the law shall not depart out of thy mouth; but thou shalt meditate therein day and night, that thou mayest observe to do according to all that is written therein: for then thou shalt make thy way prosperous, and then thou shalt have good success.', web: 'This book of the law shall not depart from your mouth, but you shall meditate on it day and night, that you may observe to do according to all that is written therein: for then you shall make your way prosperous, and then you shall have good success.' },
    { verse: 9, kjv: 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.', web: 'Haven’t I commanded you? Be strong and courageous. Don’t be afraid. Don’t be dismayed, for Yahweh your God is with you wherever you go.”' },
  ],
  'RUT:1': [
    { verse: 16, kjv: 'And Ruth said, Intreat me not to leave thee, or to return from following after thee: for whither thou goest, I will go; and where thou lodgest, I will lodge: thy people shall be my people, and thy God my God:', web: 'Ruth said, “Don’t urge me to leave you, and to return from following you, for where you go, I will go; and where you stay, I will stay. Your people will be my people, and your God my God.' },
  ],
  '1SA:16': [
    { verse: 7, kjv: 'But the LORD said unto Samuel, Look not on his countenance, or on the height of his stature; because I have refused him: for the LORD seeth not as man seeth; for man looketh on the outward appearance, but the LORD looketh on the heart.', web: 'But Yahweh said to Samuel, “Don’t look on his face, or on the height of his stature, because I have rejected him; for I don’t see as man sees. For man looks at the outward appearance, but Yahweh looks at the heart.”' },
  ],
  '1SA:17': [
    { verse: 45, kjv: 'Then said David to the Philistine, Thou comest to me with a sword, and with a spear, and with a shield: but I come to thee in the name of the LORD of hosts, the God of the armies of Israel, whom thou hast defied.', web: 'Then David said to the Philistine, “You come to me with a sword, with a spear, and with a javelin; but I come to you in the name of Yahweh of Armies, the God of the armies of Israel, whom you have defied.' },
    { verse: 47, kjv: 'And all this assembly shall know that the LORD saveth not with sword and spear: for the battle is the LORD’s, and he will give you into our hands.', web: 'and that all this assembly may know that Yahweh doesn’t save with sword and spear; for the battle is Yahweh’s, and he will give you into our hand.”' },
  ],
  '2CH:7': [
    { verse: 14, kjv: 'If my people, which are called by my name, shall humble themselves, and pray, and seek my face, and turn from their wicked ways; then will I hear from heaven, and will forgive their sin, and will heal their land.', web: 'if my people who are called by my name will humble themselves, pray, seek my face, and turn from their wicked ways, then I will hear from heaven, will forgive their sin, and will heal their land.' },
  ],
  'PSA:1': [
    { verse: 1, kjv: 'Blessed is the man that walketh not in the counsel of the ungodly, nor standeth in the way of sinners, nor sitteth in the seat of the scornful.', web: 'Blessed is the man who doesn’t walk in the counsel of the wicked, nor stand on the path of sinners, nor sit in the seat of scoffers;' },
    { verse: 2, kjv: 'But his delight is in the law of the LORD; and in his law doth he meditate day and night.', web: 'but his delight is in Yahweh’s law. On his law he meditates day and night.' },
    { verse: 3, kjv: 'And he shall be like a tree planted by the rivers of water, that bringeth forth his fruit in his season; his leaf also shall not wither; and whatsoever he doeth shall prosper.', web: 'He will be like a tree planted by the streams of water, that produces its fruit in its season, whose leaf also does not wither. Whatever he does shall prosper.' },
  ],
  'PSA:19': [
    { verse: 1, kjv: 'The heavens declare the glory of God; and the firmament sheweth his handywork.', web: 'The heavens declare the glory of God. The expanse shows his handiwork.' },
    { verse: 14, kjv: 'Let the words of my mouth, and the meditation of my heart, be acceptable in thy sight, O LORD, my strength, and my redeemer.', web: 'Let the words of my mouth and the meditation of my heart be acceptable in your sight, Yahweh, my rock, and my redeemer.' },
  ],
  'PSA:23': [
    { verse: 1, kjv: 'The LORD is my shepherd; I shall not want.', web: 'Yahweh is my shepherd; I shall lack nothing.' },
    { verse: 2, kjv: 'He maketh me to lie down in green pastures: he leadeth me beside the still waters.', web: 'He makes me lie down in green pastures. He leads me beside still waters.' },
    { verse: 3, kjv: 'He restoreth my soul: he leadeth me in the paths of righteousness for his name’s sake.', web: 'He restores my soul. He guides me in the paths of righteousness for his name’s sake.' },
    { verse: 4, kjv: 'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.', web: 'Even though I walk through the valley of the shadow of death, I will fear no evil, for you are with me. Your rod and your staff, they comfort me.' },
    { verse: 5, kjv: 'Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over.', web: 'You prepare a table before me in the presence of my enemies. You anoint my head with oil. My cup runs over.' },
    { verse: 6, kjv: 'Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.', web: 'Surely goodness and loving kindness shall follow me all the days of my life, and I will dwell in Yahweh’s house forever.' },
  ],
  'PSA:46': [
    { verse: 1, kjv: 'God is our refuge and strength, a very present help in trouble.', web: 'God is our refuge and strength, a very present help in trouble.' },
    { verse: 10, kjv: 'Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.', web: '“Be still, and know that I am God. I will be exalted among the nations. I will be exalted in the earth.”' },
  ],
  'PSA:51': [
    { verse: 10, kjv: 'Create in me a clean heart, O God; and renew a right spirit within me.', web: 'Create in me a clean heart, O God. Renew a right spirit within me.' },
    { verse: 17, kjv: 'The sacrifices of God are a broken spirit: a broken and a contrite heart, O God, thou wilt not despise.', web: 'The sacrifices of God are a broken spirit. A broken and contrite heart, O God, you will not despise.' },
  ],
  'PSA:91': [
    { verse: 1, kjv: 'He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty.', web: 'He who dwells in the secret place of the Most High will rest in the shadow of the Almighty.' },
    { verse: 2, kjv: 'I will say of the LORD, He is my refuge and my fortress: my God; in him will I trust.', web: 'I will say of Yahweh, “He is my refuge and my fortress; my God, in whom I trust.”' },
  ],
  'PSA:119': [
    { verse: 11, kjv: 'Thy word have I hid in mine heart, that I might not sin against thee.', web: 'I have hidden your word in my heart, that I might not sin against you.' },
    { verse: 105, kjv: 'Thy word is a lamp unto my feet, and a light unto my path.', web: 'Your word is a lamp to my feet, and a light for my path.' },
  ],
  'PSA:139': [
    { verse: 14, kjv: 'I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.', web: 'I will give thanks to you, for I am fearfully and wonderfully made. Your works are wonderful. My soul knows that very well.' },
    { verse: 23, kjv: 'Search me, O God, and know my heart: try me, and know my thoughts:', web: 'Search me, God, and know my heart. Try me, and know my thoughts.' },
  ],
  'PRO:3': [
    { verse: 5, kjv: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.', web: 'Trust in Yahweh with all your heart, and don’t lean on your own understanding.' },
    { verse: 6, kjv: 'In all thy ways acknowledge him, and he shall direct thy paths.', web: 'In all your ways acknowledge him, and he will make your paths straight.' },
    { verse: 13, kjv: 'Happy is the man that findeth wisdom, and the man that getteth understanding.', web: 'Happy is the man who finds wisdom, the man who gets understanding.' },
  ],
  'PRO:15': [
    { verse: 1, kjv: 'A soft answer turneth away wrath: but grievous words stir up anger.', web: 'A gentle answer turns away wrath, but a harsh word stirs up anger.' },
  ],
  'PRO:27': [
    { verse: 17, kjv: 'Iron sharpeneth iron; so a man sharpeneth the countenance of his friend.', web: 'Iron sharpens iron; so a man sharpens his friend’s countenance.' },
  ],
  'ECC:3': [
    { verse: 1, kjv: 'To every thing there is a season, and a time to every purpose under the heaven:', web: 'For everything there is a season, and a time for every purpose under heaven:' },
  ],
  'ISA:9': [
    { verse: 6, kjv: 'For unto us a child is born, unto us a son is given: and the government shall be upon his shoulder: and his name shall be called Wonderful, Counsellor, The mighty God, The everlasting Father, The Prince of Peace.', web: 'For a child is born to us. A son is given to us; and the government will be on his shoulders. His name will be called Wonderful Counselor, Mighty God, Everlasting Father, Prince of Peace.' },
  ],
  'ISA:26': [
    { verse: 3, kjv: 'Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee.', web: 'You will keep whoever’s mind is steadfast in perfect peace, because he trusts in you.' },
  ],
  'ISA:40': [
    { verse: 28, kjv: 'Hast thou not known? hast thou not heard, that the everlasting God, the LORD, the Creator of the ends of the earth, fainteth not, neither is weary? there is no searching of his understanding.', web: 'Haven’t you known? Haven’t you heard? The everlasting God, Yahweh, the Creator of the ends of the earth, doesn’t faint. He isn’t weary. His understanding is unsearchable.' },
    { verse: 29, kjv: 'He giveth power to the faint; and to them that have no might he increaseth strength.', web: 'He gives power to the weak. He increases the strength of him who has no might.' },
    { verse: 31, kjv: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.', web: 'But those who wait for Yahweh will renew their strength. They will mount up with wings like eagles. They will run, and not be weary. They will walk, and not faint.' },
  ],
  'ISA:41': [
    { verse: 10, kjv: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.', web: 'Don’t you be afraid, for I am with you. Don’t be dismayed, for I am your God. I will strengthen you. Yes, I will help you. Yes, I will uphold you with the right hand of my righteousness.' },
  ],
  'ISA:53': [
    { verse: 5, kjv: 'But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed.', web: 'But he was pierced for our transgressions. He was crushed for our iniquities. The punishment that brought our peace was on him; and by his wounds we are healed.' },
  ],
  'JER:29': [
    { verse: 11, kjv: 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.', web: '“For I know the thoughts that I think toward you,” says Yahweh, “thoughts of peace, and not of evil, to give you hope and a future.' },
    { verse: 13, kjv: 'And ye shall seek me, and find me, when ye shall search for me with all your heart.', web: 'You shall seek me, and find me, when you search for me with all your heart.' },
  ],
  'LAM:3': [
    { verse: 22, kjv: 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not.', web: 'It is because of Yahweh’s loving kindnesses that we are not consumed, because his compassion doesn’t fail.' },
    { verse: 23, kjv: 'They are new every morning: great is thy faithfulness.', web: 'They are new every morning. Great is your faithfulness.' },
  ],
  'MIC:5': [
    { verse: 2, kjv: 'But thou, Bethlehem Ephratah, though thou be little among the thousands of Judah, yet out of thee shall he come forth unto me that is to be ruler in Israel; whose goings forth have been from of old, from everlasting.', web: 'But you, Bethlehem Ephrathah, being small among the clans of Judah, out of you one will come out to me that is to be ruler in Israel; whose goings out are from of old, from ancient times.' },
  ],
  'MIC:6': [
    { verse: 8, kjv: 'He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?', web: 'He has shown you, O man, what is good. What does Yahweh require of you, but to act justly, to love mercy, and to walk humbly with your God?' },
  ],
  'HAB:2': [
    { verse: 4, kjv: 'Behold, his soul which is lifted up is not upright in him: but the just shall live by his faith.', web: 'Behold, his soul is puffed up. It is not upright in him, but the righteous will live by his faith.' },
  ],
  'ZEC:4': [
    { verse: 6, kjv: 'Then he answered and spake unto me, saying, This is the word of the LORD unto Zerubbabel, saying, Not by might, nor by power, but by my spirit, saith the LORD of hosts.', web: 'Then he answered and spoke to me, saying, “This is Yahweh’s word to Zerubbabel, saying, ‘Not by might, nor by power, but by my Spirit,’ says Yahweh of Armies.”' },
  ],
  'MAT:5': [
    { verse: 3, kjv: 'Blessed are the poor in spirit: for theirs is the kingdom of heaven.', web: 'Blessed are the poor in spirit, for theirs is the Kingdom of Heaven.' },
    { verse: 4, kjv: 'Blessed are they that mourn: for they shall be comforted.', web: 'Blessed are those who mourn, for they shall be comforted.' },
    { verse: 5, kjv: 'Blessed are the meek: for they shall inherit the earth.', web: 'Blessed are the gentle, for they shall inherit the earth.' },
    { verse: 6, kjv: 'Blessed are they which do hunger and thirst after righteousness: for they shall be filled.', web: 'Blessed are those who hunger and thirst for righteousness, for they shall be filled.' },
    { verse: 7, kjv: 'Blessed are the merciful: for they shall obtain mercy.', web: 'Blessed are the merciful, for they shall obtain mercy.' },
    { verse: 8, kjv: 'Blessed are the pure in heart: for they shall see God.', web: 'Blessed are the pure in heart, for they shall see God.' },
    { verse: 9, kjv: 'Blessed are the peacemakers: for they shall be called the children of God.', web: 'Blessed are the peacemakers, for they shall be called children of God.' },
    { verse: 14, kjv: 'Ye are the light of the world. A city that is set on an hill cannot be hid.', web: 'You are the light of the world. A city located on a hill can’t be hidden.' },
    { verse: 16, kjv: 'Let your light so shine before men, that they may see your good works, and glorify your Father which is in heaven.', web: 'Even so, let your light shine before men, that they may see your good works and glorify your Father who is in heaven.' },
  ],
  'MAT:6': [
    { verse: 9, kjv: 'After this manner therefore pray ye: Our Father which art in heaven, Hallowed be thy name.', web: 'Pray like this: “Our Father in heaven, may your name be kept holy.' },
    { verse: 10, kjv: 'Thy kingdom come. Thy will be done in earth, as it is in heaven.', web: 'Let your Kingdom come. Let your will be done on earth as it is in heaven.' },
    { verse: 14, kjv: 'For if ye forgive men their trespasses, your heavenly Father will also forgive you:', web: 'For if you forgive men their trespasses, your heavenly Father will also forgive you.' },
    { verse: 15, kjv: 'But if ye forgive not men their trespasses, neither will your Father forgive your trespasses.', web: 'But if you don’t forgive men their trespasses, neither will your Father forgive your trespasses.' },
    { verse: 33, kjv: 'But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.', web: 'But seek first God’s Kingdom and his righteousness; and all these things will be given to you as well.' },
  ],
  'MAT:11': [
    { verse: 28, kjv: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.', web: '“Come to me, all you who labor and are heavily burdened, and I will give you rest.' },
    { verse: 29, kjv: 'Take my yoke upon you, and learn of me; for I am meek and lowly in heart: and ye shall find rest unto your souls.', web: 'Take my yoke upon you and learn from me, for I am gentle and humble in heart; and you will find rest for your souls.' },
  ],
  'MAT:22': [
    { verse: 37, kjv: 'Jesus said unto him, Thou shalt love the Lord thy God with all thy heart, and with all thy soul, and with all thy mind.', web: 'Jesus said to him, “‘You shall love the Lord your God with all your heart, with all your soul, and with all your mind.’' },
    { verse: 39, kjv: 'And the second is like unto it, Thou shalt love thy neighbour as thyself.', web: 'A second likewise is this, ‘You shall love your neighbor as yourself.’' },
  ],
  'MAT:28': [
    { verse: 19, kjv: 'Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost:', web: 'Go and make disciples of all nations, baptizing them in the name of the Father and of the Son and of the Holy Spirit,' },
    { verse: 20, kjv: 'Teaching them to observe all things whatsoever I have commanded you: and, lo, I am with you always, even unto the end of the world. Amen.', web: 'teaching them to observe all things that I commanded you. Behold, I am with you always, even to the end of the age.” Amen.' },
  ],
  'MRK:10': [
    { verse: 45, kjv: 'For even the Son of man came not to be ministered unto, but to minister, and to give his life a ransom for many.', web: 'For the Son of Man also came not to be served, but to serve, and to give his life as a ransom for many.”' },
  ],
  'LUK:2': [
    { verse: 10, kjv: 'And the angel said unto them, Fear not: for, behold, I bring you good tidings of great joy, which shall be to all people.', web: 'The angel said to them, “Don’t be afraid, for behold, I bring you good news of great joy which will be to all the people.' },
    { verse: 11, kjv: 'For unto you is born this day in the city of David a Saviour, which is Christ the Lord.', web: 'For there is born to you today, in David’s city, a Savior, who is Christ the Lord.' },
  ],
  'LUK:19': [
    { verse: 10, kjv: 'For the Son of man is come to seek and to save that which was lost.', web: 'For the Son of Man came to seek and to save that which was lost.”' },
  ],
  'JHN:1': [
    { verse: 1, kjv: 'In the beginning was the Word, and the Word was with God, and the Word was God.', web: 'In the beginning was the Word, and the Word was with God, and the Word was God.' },
    { verse: 4, kjv: 'In him was life; and the life was the light of men.', web: 'In him was life, and the life was the light of men.' },
    { verse: 5, kjv: 'And the light shineth in darkness; and the darkness comprehended it not.', web: 'The light shines in the darkness, and the darkness hasn’t overcome it.' },
    { verse: 14, kjv: 'And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the Father,) full of grace and truth.', web: 'The Word became flesh and lived among us. We saw his glory, such glory as of the one and only Son of the Father, full of grace and truth.' },
  ],
  'JHN:3': [
    { verse: 1, kjv: 'There was a man of the Pharisees, named Nicodemus, a ruler of the Jews:', web: 'Now there was a man of the Pharisees named Nicodemus, a ruler of the Jews.' },
    { verse: 3, kjv: 'Jesus answered and said unto him, Verily, verily, I say unto thee, Except a man be born again, he cannot see the kingdom of God.', web: 'Jesus answered him, “Most certainly I tell you, unless one is born anew, he can’t see God’s Kingdom.”' },
    { verse: 16, kjv: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.', web: 'For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.' },
    { verse: 17, kjv: 'For God sent not his Son into the world to condemn the world; but that the world through him might be saved.', web: 'For God didn’t send his Son into the world to judge the world, but that the world should be saved through him.' },
  ],
  'JHN:8': [
    { verse: 12, kjv: 'Then spake Jesus again unto them, saying, I am the light of the world: he that followeth me shall not walk in darkness, but shall have the light of life.', web: 'Again, therefore, Jesus spoke to them, saying, “I am the light of the world. He who follows me will not walk in the darkness, but will have the light of life.”' },
    { verse: 32, kjv: 'And ye shall know the truth, and the truth shall make you free.', web: 'You will know the truth, and the truth will make you free.”' },
  ],
  'JHN:10': [
    { verse: 10, kjv: 'The thief cometh not, but for to steal, and to kill, and to destroy: I am come that they might have life, and that they might have it more abundantly.', web: 'The thief only comes to steal, kill, and destroy. I came that they may have life, and may have it abundantly.' },
    { verse: 11, kjv: 'I am the good shepherd: the good shepherd giveth his life for the sheep.', web: 'I am the good shepherd. The good shepherd lays down his life for the sheep.' },
  ],
  'JHN:11': [
    { verse: 25, kjv: 'Jesus said unto her, I am the resurrection, and the life: he that believeth in me, though he were dead, yet shall he live:', web: 'Jesus said to her, “I am the resurrection and the life. He who believes in me will still live, even if he dies.' },
  ],
  'JHN:14': [
    { verse: 6, kjv: 'Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me.', web: 'Jesus said to him, “I am the way, the truth, and the life. No one comes to the Father, except through me.' },
    { verse: 27, kjv: 'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you. Let not your heart be troubled, neither let it be afraid.', web: 'Peace I leave with you. My peace I give to you; not as the world gives, I give to you. Don’t let your heart be troubled, neither let it be fearful.' },
  ],
  'JHN:15': [
    { verse: 5, kjv: 'I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.', web: 'I am the vine. You are the branches. He who remains in me and I in him bears much fruit, for apart from me you can do nothing.' },
    { verse: 13, kjv: 'Greater love hath no man than this, that a man lay down his life for his friends.', web: 'Greater love has no one than this, that someone lay down his life for his friends.' },
  ],
  'ACT:1': [
    { verse: 8, kjv: 'But ye shall receive power, after that the Holy Ghost is come upon you: and ye shall be witnesses unto me both in Jerusalem, and in all Judaea, and in Samaria, and unto the uttermost part of the earth.', web: 'But you will receive power when the Holy Spirit has come upon you. You will be witnesses to me in Jerusalem, in all Judea and Samaria, and to the uttermost parts of the earth.”' },
  ],
  'ACT:2': [
    { verse: 38, kjv: 'Then Peter said unto them, Repent, and be baptized every one of you in the name of Jesus Christ for the remission of sins, and ye shall receive the gift of the Holy Ghost.', web: 'Peter said to them, “Repent and be baptized, every one of you, in the name of Jesus Christ for the forgiveness of sins, and you will receive the gift of the Holy Spirit.' },
    { verse: 42, kjv: 'And they continued stedfastly in the apostles’ doctrine and fellowship, and in breaking of bread, and in prayers.', web: 'They continued steadfastly in the apostles’ teaching and fellowship, in the breaking of bread, and prayer.' },
  ],
  'ACT:4': [
    { verse: 12, kjv: 'Neither is there salvation in any other: for there is none other name under heaven given among men, whereby we must be saved.', web: 'There is salvation in none other, for neither is there any other name under heaven, that is given among men, by which we must be saved!”' },
  ],
  'ROM:3': [
    { verse: 23, kjv: 'For all have sinned, and come short of the glory of God;', web: 'for all have sinned, and fall short of the glory of God;' },
  ],
  'ROM:5': [
    { verse: 1, kjv: 'Therefore being justified by faith, we have peace with God through our Lord Jesus Christ:', web: 'Being therefore justified by faith, we have peace with God through our Lord Jesus Christ,' },
    { verse: 8, kjv: 'But God commendeth his love toward us, in that, while we were yet sinners, Christ died for us.', web: 'But God commends his own love toward us, in that while we were yet sinners, Christ died for us.' },
  ],
  'ROM:6': [
    { verse: 23, kjv: 'For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord.', web: 'For the wages of sin is death, but the free gift of God is eternal life in Christ Jesus our Lord.' },
  ],
  'ROM:8': [
    { verse: 1, kjv: 'There is therefore now no condemnation to them which are in Christ Jesus, who walk not after the flesh, but after the Spirit.', web: 'There is therefore now no condemnation to those who are in Christ Jesus, who don’t walk according to the flesh, but according to the Spirit.' },
    { verse: 28, kjv: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.', web: 'We know that all things work together for good for those who love God, for those who are called according to his purpose.' },
    { verse: 38, kjv: 'For I am persuaded, that neither death, nor life, nor angels, nor principalities, nor powers, nor things present, nor things to come,', web: 'For I am persuaded, that neither death, nor life, nor angels, nor principalities, nor things present, nor things to come,' },
    { verse: 39, kjv: 'Nor height, nor depth, nor any other creature, shall be able to separate us from the love of God, which is in Christ Jesus our Lord.', web: 'nor powers, nor height, nor depth, nor any other created thing will be able to separate us from God’s love which is in Christ Jesus our Lord.' },
  ],
  'ROM:10': [
    { verse: 9, kjv: 'That if thou shalt confess with thy mouth the Lord Jesus, and shalt believe in thine heart that God hath raised him from the dead, thou shalt be saved.', web: 'that if you will confess with your mouth that Jesus is Lord, and believe in your heart that God raised him from the dead, you will be saved.' },
    { verse: 17, kjv: 'So then faith cometh by hearing, and hearing by the word of God.', web: 'So faith comes by hearing, and hearing by the word of God.' },
  ],
  'ROM:12': [
    { verse: 1, kjv: 'I beseech you therefore, brethren, by the mercies of God, that ye present your bodies a living sacrifice, holy, acceptable unto God, which is your reasonable service.', web: 'Therefore I urge you, brothers, by the mercies of God, to present your bodies a living sacrifice, holy, acceptable to God, which is your spiritual service.' },
    { verse: 2, kjv: 'And be not conformed to this world: but be ye transformed by the renewing of your mind, that ye may prove what is that good, and acceptable, and perfect, will of God.', web: 'Don’t be conformed to this world, but be transformed by the renewing of your mind, so that you may prove what is the good, well-pleasing, and perfect will of God.' },
  ],
  '1CO:10': [
    { verse: 13, kjv: 'There hath no temptation taken you but such as is common to man: but God is faithful, who will not suffer you to be tempted above that ye are able; but will with the temptation also make a way to escape, that ye may be able to bear it.', web: 'No temptation has taken you except what is common to man. God is faithful, who will not allow you to be tempted above what you are able, but will with the temptation also make the way of escape, that you may be able to endure it.' },
  ],
  '1CO:13': [
    { verse: 4, kjv: 'Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up,', web: 'Love is patient and is kind. Love doesn’t envy. Love doesn’t brag, is not proud,' },
    { verse: 7, kjv: 'Beareth all things, believeth all things, hopeth all things, endureth all things.', web: 'bears all things, believes all things, hopes all things, and endures all things.' },
    { verse: 13, kjv: 'And now abideth faith, hope, charity, these three; but the greatest of these is charity.', web: 'But now faith, hope, and love remain—these three. The greatest of these is love.' },
  ],
  '2CO:5': [
    { verse: 17, kjv: 'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.', web: 'Therefore if anyone is in Christ, he is a new creation. The old things have passed away. Behold, all things have become new.' },
  ],
  '2CO:12': [
    { verse: 9, kjv: 'And he said unto me, My grace is sufficient for thee: for my strength is made perfect in weakness. Most gladly therefore will I rather glory in my infirmities, that the power of Christ may rest upon me.', web: 'He has said to me, “My grace is sufficient for you, for my power is made perfect in weakness.” Most gladly therefore I will rather glory in my weaknesses, that the power of Christ may rest on me.' },
  ],
  'GAL:2': [
    { verse: 20, kjv: 'I am crucified with Christ: nevertheless I live; yet not I, but Christ liveth in me: and the life which I now live in the flesh I live by the faith of the Son of God, who loved me, and gave himself for me.', web: 'I have been crucified with Christ, and it is no longer I who live, but Christ lives in me. That life which I now live in the flesh, I live by faith in the Son of God, who loved me, and gave himself up for me.' },
  ],
  'GAL:5': [
    { verse: 22, kjv: 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith,', web: 'But the fruit of the Spirit is love, joy, peace, patience, kindness, goodness, faith,' },
    { verse: 23, kjv: 'Meekness, temperance: against such there is no law.', web: 'gentleness, and self-control. Against such things there is no law.' },
  ],
  'EPH:2': [
    { verse: 8, kjv: 'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God:', web: 'for by grace you have been saved through faith, and that not of yourselves; it is the gift of God,' },
    { verse: 9, kjv: 'Not of works, lest any man should boast.', web: 'not of works, that no one would boast.' },
    { verse: 10, kjv: 'For we are his workmanship, created in Christ Jesus unto good works, which God hath before ordained that we should walk in them.', web: 'For we are his workmanship, created in Christ Jesus for good works, which God prepared before that we would walk in them.' },
  ],
  'EPH:4': [
    { verse: 32, kjv: 'And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ’s sake hath forgiven you.', web: 'And be kind to one another, tenderhearted, forgiving each other, just as God also in Christ forgave you.' },
  ],
  'EPH:6': [
    { verse: 10, kjv: 'Finally, my brethren, be strong in the Lord, and in the power of his might.', web: 'Finally, be strong in the Lord, and in the strength of his might.' },
    { verse: 11, kjv: 'Put on the whole armour of God, that ye may be able to stand against the wiles of the devil.', web: 'Put on the whole armor of God, that you may be able to stand against the wiles of the devil.' },
  ],
  'PHP:4': [
    { verse: 6, kjv: 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.', web: 'In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God.' },
    { verse: 7, kjv: 'And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.', web: 'And the peace of God, which surpasses all understanding, will guard your hearts and your thoughts in Christ Jesus.' },
    { verse: 8, kjv: 'Finally, brethren, whatsoever things are true, whatsoever things are honest, whatsoever things are just, whatsoever things are pure, whatsoever things are lovely, whatsoever things are of good report; if there be any virtue, and if there be any praise, think on these things.', web: 'Finally, brothers, whatever things are true, whatever things are honorable, whatever things are just, whatever things are pure, whatever things are lovely, whatever things are of good report: if there is any virtue and if there is any praise, think about these things.' },
    { verse: 13, kjv: 'I can do all things through Christ which strengtheneth me.', web: 'I can do all things through Christ, who strengthens me.' },
  ],
  'COL:3': [
    { verse: 12, kjv: 'Put on therefore, as the elect of God, holy and beloved, bowels of mercies, kindness, humbleness of mind, meekness, longsuffering;', web: 'Put on therefore, as God’s chosen ones, holy and beloved, a heart of compassion, kindness, lowliness, humility, and perseverance;' },
    { verse: 23, kjv: 'And whatsoever ye do, do it heartily, as to the Lord, and not unto men;', web: 'And whatever you do, work heartily, as for the Lord, and not for men,' },
  ],
  '1TH:5': [
    { verse: 16, kjv: 'Rejoice evermore.', web: 'Rejoice always.' },
    { verse: 17, kjv: 'Pray without ceasing.', web: 'Pray without ceasing.' },
    { verse: 18, kjv: 'In every thing give thanks: for this is the will of God in Christ Jesus concerning you.', web: 'In everything give thanks, for this is the will of God in Christ Jesus toward you.' },
  ],
  '2TI:1': [
    { verse: 7, kjv: 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.', web: 'For God didn’t give us a spirit of fear, but of power, love, and self-control.' },
  ],
  '2TI:3': [
    { verse: 16, kjv: 'All scripture is given by inspiration of God, and is profitable for doctrine, for reproof, for correction, for instruction in righteousness:', web: 'Every Scripture is God-breathed and profitable for teaching, for reproof, for correction, and for instruction in righteousness,' },
    { verse: 17, kjv: 'That the man of God may be perfect, throughly furnished unto all good works.', web: 'that each person who belongs to God may be complete, thoroughly equipped for every good work.' },
  ],
  'HEB:4': [
    { verse: 12, kjv: 'For the word of God is quick, and powerful, and sharper than any twoedged sword, piercing even to the dividing asunder of soul and spirit, and of the joints and marrow, and is a discerner of the thoughts and intents of the heart.', web: 'For the word of God is living and active, and sharper than any two-edged sword, piercing even to the dividing of soul and spirit, of both joints and marrow, and is able to discern the thoughts and intentions of the heart.' },
    { verse: 16, kjv: 'Let us therefore come boldly unto the throne of grace, that we may obtain mercy, and find grace to help in time of need.', web: 'Let’s therefore draw near with boldness to the throne of grace, that we may receive mercy and may find grace for help in time of need.' },
  ],
  'HEB:11': [
    { verse: 1, kjv: 'Now faith is the substance of things hoped for, the evidence of things not seen.', web: 'Now faith is assurance of things hoped for, proof of things not seen.' },
    { verse: 6, kjv: 'But without faith it is impossible to please him: for he that cometh to God must believe that he is, and that he is a rewarder of them that diligently seek him.', web: 'Without faith it is impossible to be well pleasing to him, for he who comes to God must believe that he exists, and that he is a rewarder of those who seek him.' },
  ],
  'HEB:12': [
    { verse: 1, kjv: 'Wherefore seeing we also are compassed about with so great a cloud of witnesses, let us lay aside every weight, and the sin which doth so easily beset us, and let us run with patience the race that is set before us,', web: 'Therefore let’s also, seeing we are surrounded by so great a cloud of witnesses, lay aside every weight and the sin which so easily entangles us, and let’s run with perseverance the race that is set before us,' },
    { verse: 2, kjv: 'Looking unto Jesus the author and finisher of our faith; who for the joy that was set before him endured the cross, despising the shame, and is set down at the right hand of the throne of God.', web: 'looking to Jesus, the author and perfecter of faith, who for the joy that was set before him endured the cross, despising its shame, and has sat down at the right hand of the throne of God.' },
  ],
  'HEB:13': [
    { verse: 8, kjv: 'Jesus Christ the same yesterday, and to day, and for ever.', web: 'Jesus Christ is the same yesterday, today, and forever.' },
  ],
  'JAS:1': [
    { verse: 5, kjv: 'If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.', web: 'But if any of you lacks wisdom, let him ask of God, who gives to all liberally and without reproach, and it will be given to him.' },
    { verse: 19, kjv: 'Wherefore, my beloved brethren, let every man be swift to hear, slow to speak, slow to wrath:', web: 'So, then, my beloved brothers, let every man be swift to hear, slow to speak, and slow to anger;' },
    { verse: 22, kjv: 'But be ye doers of the word, and not hearers only, deceiving your own selves.', web: 'But be doers of the word, and not only hearers, deluding your own selves.' },
  ],
  'JAS:2': [
    { verse: 17, kjv: 'Even so faith, if it hath not works, is dead, being alone.', web: 'Even so faith, if it has no works, is dead in itself.' },
    { verse: 26, kjv: 'For as the body without the spirit is dead, so faith without works is dead also.', web: 'For as the body apart from the spirit is dead, even so faith apart from works is dead.' },
  ],
  '1PE:5': [
    { verse: 7, kjv: 'Casting all your care upon him; for he careth for you.', web: 'casting all your worries on him, because he cares for you.' },
  ],
  '1JN:1': [
    { verse: 9, kjv: 'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.', web: 'If we confess our sins, he is faithful and righteous to forgive us the sins, and to cleanse us from all unrighteousness.' },
  ],
  '1JN:4': [
    { verse: 7, kjv: 'Beloved, let us love one another: for love is of God; and every one that loveth is born of God, and knoweth God.', web: 'Beloved, let us love one another, for love is of God; and everyone who loves has been born of God and knows God.' },
    { verse: 9, kjv: 'In this was manifested the love of God toward us, because that God sent his only begotten Son into the world, that we might live through him.', web: 'By this God’s love was revealed in us, that God has sent his one and only Son into the world that we might live through him.' },
    { verse: 10, kjv: 'Herein is love, not that we loved God, but that he loved us, and sent his Son to be the propitiation for our sins.', web: 'In this is love, not that we loved God, but that he loved us, and sent his Son as the atoning sacrifice for our sins.' },
  ],
  'REV:21': [
    { verse: 1, kjv: 'And I saw a new heaven and a new earth: for the first heaven and the first earth were passed away; and there was no more sea.', web: 'I saw a new heaven and a new earth, for the first heaven and the first earth have passed away, and the sea is no more.' },
    { verse: 4, kjv: 'And God shall wipe away all tears from their eyes; and there shall be no more death, neither sorrow, nor crying, neither shall there be any more pain: for the former things are passed away.', web: 'He will wipe away every tear from their eyes. Death will be no more; neither will there be mourning, nor crying, nor pain any more. The first things have passed away.' },
  ],
};

export function getAllBuiltinChapterKeys(): { bookId: string; chapter: number }[] {
  return Object.keys(BUILTIN_CHAPTERS).map((key) => {
    const [bookId, chapStr] = key.split(':');
    return { bookId, chapter: Number(chapStr) };
  });
}

export function getBuiltinChapter(
  bookId: string,
  bookName: string,
  chapter: number,
  translation: TranslationId
): BibleVerse[] | null {
  const key = `${bookId}:${chapter}`;
  const pairs = BUILTIN_CHAPTERS[key];
  if (!pairs) return null;
  return pairs.map((p) => ({
    translationId: translation,
    bookId,
    bookName,
    chapter,
    verse: p.verse,
    text: translation === 'KJV' || translation === 'ASV' ? p.kjv : p.web,
    reference: `${bookName} ${chapter}:${p.verse}`,
  }));
}

export function searchBuiltinScripture(query: string, translation: TranslationId): BibleVerse[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results: BibleVerse[] = [];
  for (const [key, list] of Object.entries(BUILTIN_CHAPTERS)) {
    const [bookId, chapStr] = key.split(':');
    const chapter = Number(chapStr);
    const bookName = BOOK_MAP[bookId]?.name || bookId;
    for (const item of list) {
      const text = translation === 'KJV' || translation === 'ASV' ? item.kjv : item.web;
      const ref = `${bookName} ${chapter}:${item.verse}`;
      if (text.toLowerCase().includes(q) || ref.toLowerCase().includes(q)) {
        results.push({
          translationId: translation,
          bookId,
          bookName,
          chapter,
          verse: item.verse,
          text,
          reference: ref,
        });
      }
    }
  }
  return results;
}
