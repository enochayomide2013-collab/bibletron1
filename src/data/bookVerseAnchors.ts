export interface BookVerseAnchorSet {
  openVerse: { c: number; v: number; t: string };
  midVerse: { c: number; v: number; t: string };
  closeVerse: { c: number; v: number; t: string };
  lastChapVerses: number;
}

export const BOOK_VERSE_ANCHORS: Record<string, BookVerseAnchorSet> = {
  "GEN": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "In the beginning, God created the heavens and the earth."
    },
    "midVerse": {
      "c": 25,
      "v": 1,
      "t": "Abraham took another wife, and her name was Keturah."
    },
    "closeVerse": {
      "c": 50,
      "v": 26,
      "t": "So Joseph died, being one hundred ten years old, and they embalmed him, and he was put in a coffin in Egypt."
    },
    "lastChapVerses": 26
  },
  "EXO": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Now these are the names of the sons of Israel, who came into Egypt (every man and his household came with Jacob):"
    },
    "midVerse": {
      "c": 20,
      "v": 2,
      "t": "“I am Yahweh your God, who brought you out of the land of Egypt, out of the house of bondage."
    },
    "closeVerse": {
      "c": 40,
      "v": 38,
      "t": "For the cloud of Yahweh was on the tabernacle by day, and there was fire in the cloud by night, in the sight of all the house of Israel, throughout all their journeys."
    },
    "lastChapVerses": 38
  },
  "LEV": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Yahweh called to Moses, and spoke to him from the Tent of Meeting, saying,"
    },
    "midVerse": {
      "c": 14,
      "v": 2,
      "t": "“This shall be the law of the leper in the day of his cleansing. He shall be brought to the priest,"
    },
    "closeVerse": {
      "c": 27,
      "v": 34,
      "t": "These are the commandments which Yahweh commanded Moses for the children of Israel on Mount Sinai."
    },
    "lastChapVerses": 34
  },
  "NUM": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Yahweh spoke to Moses in the wilderness of Sinai, in the Tent of Meeting, on the first day of the second month, in the second year after they had come out of the land of Egypt, saying,"
    },
    "midVerse": {
      "c": 18,
      "v": 1,
      "t": "Yahweh said to Aaron, “You and your sons and your fathers’ house with you shall bear the iniquity of the sanctuary; and you and your sons with you shall bear the iniquity of your priesthood."
    },
    "closeVerse": {
      "c": 36,
      "v": 13,
      "t": "These are the commandments and the ordinances which Yahweh commanded by Moses to the children of Israel in the plains of Moab by the Jordan at Jericho."
    },
    "lastChapVerses": 13
  },
  "DEU": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "These are the words which Moses spoke to all Israel beyond the Jordan in the wilderness, in the Arabah over against Suf, between Paran, Tophel, Laban, Hazeroth, and Dizahab."
    },
    "midVerse": {
      "c": 17,
      "v": 1,
      "t": "You shall not sacrifice to Yahweh your God an ox, or a sheep, in which is a defect, or anything evil; for that is an abomination to Yahweh your God."
    },
    "closeVerse": {
      "c": 34,
      "v": 12,
      "t": "and in all the mighty hand, and in all the awesome deeds, which Moses did in the sight of all Israel."
    },
    "lastChapVerses": 12
  },
  "JOS": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Now after the death of Moses the servant of Yahweh, Yahweh spoke to Joshua the son of Nun, Moses’ servant, saying,"
    },
    "midVerse": {
      "c": 12,
      "v": 1,
      "t": "Now these are the kings of the land, whom the children of Israel struck, and possessed their land beyond the Jordan toward the sunrise, from the valley of the Arnon to Mount Hermon, and all the Arabah eastward:"
    },
    "closeVerse": {
      "c": 24,
      "v": 33,
      "t": "Eleazar the son of Aaron died. They buried him in the hill of Phinehas his son, which was given him in the hill country of Ephraim."
    },
    "lastChapVerses": 33
  },
  "JDG": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "After the death of Joshua, the children of Israel asked of Yahweh, saying, “Who should go up for us first against the Canaanites, to fight against them?”"
    },
    "midVerse": {
      "c": 11,
      "v": 1,
      "t": "Now Jephthah the Gileadite was a mighty man of valor, and he was the son of a prostitute: and Gilead became the father of Jephthah."
    },
    "closeVerse": {
      "c": 21,
      "v": 25,
      "t": "In those days there was no king in Israel: every man did that which was right in his own eyes."
    },
    "lastChapVerses": 25
  },
  "RUT": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "In the days when the judges judged, there was a famine in the land. A certain man of Bethlehem Judah went to live in the country of Moab, he, and his wife, and his two sons."
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "Naomi had a kinsman of her husband’s, a mighty man of wealth, of the family of Elimelech, and his name was Boaz."
    },
    "closeVerse": {
      "c": 4,
      "v": 22,
      "t": "and Obed became the father of Jesse, and Jesse became the father of David."
    },
    "lastChapVerses": 22
  },
  "1SA": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Now there was a certain man of Ramathaim Zophim, of the hill country of Ephraim, and his name was Elkanah, the son of Jeroham, the son of Elihu, the son of Tohu, the son of Zuph, an Ephraimite:"
    },
    "midVerse": {
      "c": 16,
      "v": 2,
      "t": "Samuel said, “How can I go? If Saul hears it, he will kill me.” Yahweh said, “Take a heifer with you, and say, I have come to sacrifice to Yahweh."
    },
    "closeVerse": {
      "c": 31,
      "v": 13,
      "t": "They took their bones, and buried them under the tamarisk tree in Jabesh, and fasted seven days."
    },
    "lastChapVerses": 13
  },
  "2SA": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "After the death of Saul, when David had returned from the slaughter of the Amalekites, and David had stayed two days in Ziklag;"
    },
    "midVerse": {
      "c": 12,
      "v": 1,
      "t": "Yahweh sent Nathan to David. He came to him, and said to him, “There were two men in one city; the one rich, and the other poor."
    },
    "closeVerse": {
      "c": 24,
      "v": 25,
      "t": "David built an altar to Yahweh there, and offered burnt offerings and peace offerings. So Yahweh was entreated for the land, and the plague was stayed from Israel."
    },
    "lastChapVerses": 25
  },
  "1KI": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Now king David was old and stricken in years; and they covered him with clothes, but he couldn’t keep warm."
    },
    "midVerse": {
      "c": 11,
      "v": 1,
      "t": "Now king Solomon loved many foreign women, together with the daughter of Pharaoh, women of the Moabites, Ammonites, Edomites, Sidonians, and Hittites;"
    },
    "closeVerse": {
      "c": 22,
      "v": 53,
      "t": "He served Baal, and worshiped him, and provoked to anger Yahweh, the God of Israel, according to all that his father had done."
    },
    "lastChapVerses": 53
  },
  "2KI": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Moab rebelled against Israel after the death of Ahab."
    },
    "midVerse": {
      "c": 13,
      "v": 1,
      "t": "In the twenty-third year of Joash the son of Ahaziah, king of Judah, Jehoahaz the son of Jehu began to reign over Israel in Samaria for seventeen years."
    },
    "closeVerse": {
      "c": 25,
      "v": 30,
      "t": "and for his allowance, there was a continual allowance given him of the king, every day a portion, all the days of his life."
    },
    "lastChapVerses": 30
  },
  "1CH": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Adam, Seth, Enosh,"
    },
    "midVerse": {
      "c": 15,
      "v": 1,
      "t": "David made him houses in the city of David; and he prepared a place for the ark of God, and pitched for it a tent."
    },
    "closeVerse": {
      "c": 29,
      "v": 30,
      "t": "with all his reign and his might, and the times that went over him, and over Israel, and over all the kingdoms of the countries."
    },
    "lastChapVerses": 30
  },
  "2CH": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Solomon the son of David was strengthened in his kingdom, and Yahweh his God was with him, and magnified him exceedingly."
    },
    "midVerse": {
      "c": 18,
      "v": 1,
      "t": "Now Jehoshaphat had riches and honor in abundance; and he joined affinity with Ahab."
    },
    "closeVerse": {
      "c": 36,
      "v": 23,
      "t": "“Thus says Cyrus king of Persia, ‘Yahweh, the God of heaven, has given all the kingdoms of the earth to me; and he has commanded me to build him a house in Jerusalem, which is in Judah. Whoever there is among you of all his people, Yahweh his God be with him, and let him go up.’”"
    },
    "lastChapVerses": 23
  },
  "EZR": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Now in the first year of Cyrus king of Persia, that Yahweh’s word by the mouth of Jeremiah might be accomplished, Yahweh stirred up the spirit of Cyrus king of Persia, so that he made a proclamation throughout all his kingdom, and put it also in writing, saying,"
    },
    "midVerse": {
      "c": 5,
      "v": 1,
      "t": "Now the prophets, Haggai the prophet, and Zechariah the son of Iddo, prophesied to the Jews who were in Judah and Jerusalem; in the name of the God of Israel they prophesied to them."
    },
    "closeVerse": {
      "c": 10,
      "v": 44,
      "t": "All these had taken foreign wives; and some of them had wives by whom they had children."
    },
    "lastChapVerses": 44
  },
  "NEH": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The words of Nehemiah the son of Hacaliah. Now in the month Chislev, in the twentieth year, as I was in Shushan the palace,"
    },
    "midVerse": {
      "c": 7,
      "v": 1,
      "t": "Now when the wall was built, and I had set up the doors, and the porters and the singers and the Levites were appointed,"
    },
    "closeVerse": {
      "c": 13,
      "v": 31,
      "t": "and for the wood offering, at times appointed, and for the first fruits. Remember me, my God, for good."
    },
    "lastChapVerses": 31
  },
  "EST": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Now in the days of Ahasuerus (this is Ahasuerus who reigned from India even to Ethiopia, over one hundred twenty-seven provinces),"
    },
    "midVerse": {
      "c": 5,
      "v": 1,
      "t": "Now on the third day, Esther put on her royal clothing, and stood in the inner court of the king’s house, next to the king’s house. The king sat on his royal throne in the royal house, next to the entrance of the house."
    },
    "closeVerse": {
      "c": 10,
      "v": 3,
      "t": "For Mordecai the Jew was next to King Ahasuerus, and great among the Jews, and accepted by the multitude of his brothers, seeking the good of his people, and speaking peace to all his descendants."
    },
    "lastChapVerses": 3
  },
  "JOB": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "There was a man in the land of Uz, whose name was Job. That man was blameless and upright, and one who feared God, and turned away from evil."
    },
    "midVerse": {
      "c": 21,
      "v": 2,
      "t": "“Listen diligently to my speech. Let this be your consolation."
    },
    "closeVerse": {
      "c": 42,
      "v": 17,
      "t": "So Job died, being old and full of days."
    },
    "lastChapVerses": 17
  },
  "PSA": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Blessed is the man who doesn’t walk in the counsel of the wicked, nor stand on the path of sinners, nor sit in the seat of scoffers;"
    },
    "midVerse": {
      "c": 75,
      "v": 1,
      "t": "We give thanks to you, God. We give thanks, for your Name is near. Men tell about your wondrous works."
    },
    "closeVerse": {
      "c": 150,
      "v": 6,
      "t": "Let everything that has breath praise Yah! Praise Yah!"
    },
    "lastChapVerses": 6
  },
  "PRO": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The proverbs of Solomon, the son of David, king of Israel:"
    },
    "midVerse": {
      "c": 16,
      "v": 1,
      "t": "The plans of the heart belong to man, but the answer of the tongue is from Yahweh."
    },
    "closeVerse": {
      "c": 31,
      "v": 31,
      "t": "Give her of the fruit of her hands! Let her works praise her in the gates!"
    },
    "lastChapVerses": 31
  },
  "ECC": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The words of the Preacher, the son of David, king in Jerusalem:"
    },
    "midVerse": {
      "c": 6,
      "v": 1,
      "t": "There is an evil which I have seen under the sun, and it is heavy on men:"
    },
    "closeVerse": {
      "c": 12,
      "v": 14,
      "t": "For God will bring every work into judgment, with every hidden thing, whether it is good, or whether it is evil."
    },
    "lastChapVerses": 14
  },
  "SNG": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The Song of songs, which is Solomon’s. Beloved"
    },
    "midVerse": {
      "c": 4,
      "v": 1,
      "t": "Behold, you are beautiful, my love. Behold, you are beautiful. Your eyes are doves behind your veil. Your hair is as a flock of goats, that descend from Mount Gilead."
    },
    "closeVerse": {
      "c": 8,
      "v": 14,
      "t": "Come away, my beloved! Be like a gazelle or a young stag on the mountains of spices!"
    },
    "lastChapVerses": 14
  },
  "ISA": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The vision of Isaiah the son of Amoz, which he saw concerning Judah and Jerusalem, in the days of Uzziah, Jotham, Ahaz, and Hezekiah, kings of Judah."
    },
    "midVerse": {
      "c": 33,
      "v": 1,
      "t": "Woe to you who destroy, but you weren’t destroyed; and who betray, but nobody betrayed you! When you have finished destroying, you will be destroyed; and when you have made an end of betrayal, you will be betrayed."
    },
    "closeVerse": {
      "c": 66,
      "v": 24,
      "t": "“They shall go out, and look on the dead bodies of the men who have transgressed against me: for their worm shall not die, neither shall their fire be quenched; and they will be loathsome to all mankind.”"
    },
    "lastChapVerses": 24
  },
  "JER": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The words of Jeremiah the son of Hilkiah, of the priests who were in Anathoth in the land of Benjamin:"
    },
    "midVerse": {
      "c": 26,
      "v": 1,
      "t": "In the beginning of the reign of Jehoiakim the son of Josiah, king of Judah, came this word from Yahweh, saying,"
    },
    "closeVerse": {
      "c": 52,
      "v": 34,
      "t": "and for his allowance, there was a continual allowance given him by the king of Babylon, every day a portion until the day of his death, all the days of his life."
    },
    "lastChapVerses": 34
  },
  "LAM": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "How the city sits solitary, that was full of people! She has become as a widow, who was great among the nations! She who was a princess among the provinces has become tributary!"
    },
    "midVerse": {
      "c": 3,
      "v": 1,
      "t": "I am the man that has seen affliction by the rod of his wrath."
    },
    "closeVerse": {
      "c": 5,
      "v": 22,
      "t": "But you have utterly rejected us; You are very angry against us."
    },
    "lastChapVerses": 22
  },
  "EZK": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Now in the thirtieth year, in the fourth month, in the fifth of the month, as I was among the captives by the river Chebar, the heavens were opened, and I saw visions of God."
    },
    "midVerse": {
      "c": 24,
      "v": 1,
      "t": "Again, in the ninth year, in the tenth month, in the tenth day of the month, Yahweh’s word came to me, saying,"
    },
    "closeVerse": {
      "c": 48,
      "v": 35,
      "t": "It shall be eighteen thousand reeds around: and the name of the city from that day shall be, Yahweh is there."
    },
    "lastChapVerses": 35
  },
  "DAN": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "In the third year of the reign of Jehoiakim king of Judah came Nebuchadnezzar king of Babylon to Jerusalem, and besieged it."
    },
    "midVerse": {
      "c": 6,
      "v": 1,
      "t": "It pleased Darius to set over the kingdom one hundred twenty satraps, who should be throughout the whole kingdom;"
    },
    "closeVerse": {
      "c": 12,
      "v": 13,
      "t": "But go you your way until the end; for you shall rest, and shall stand in your lot, at the end of the days."
    },
    "lastChapVerses": 13
  },
  "HOS": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Yahweh’s word that came to Hosea the son of Beeri, in the days of Uzziah, Jotham, Ahaz, and Hezekiah, kings of Judah, and in the days of Jeroboam the son of Joash, king of Israel."
    },
    "midVerse": {
      "c": 7,
      "v": 1,
      "t": "When I would heal Israel, then the iniquity of Ephraim is uncovered, also the wickedness of Samaria; for they commit falsehood, and the thief enters in, and the gang of robbers ravages outside."
    },
    "closeVerse": {
      "c": 14,
      "v": 9,
      "t": "Who is wise, that he may understand these things? Who is prudent, that he may know them? For the ways of Yahweh are right, and the righteous walk in them; But the rebellious stumble in them."
    },
    "lastChapVerses": 9
  },
  "JOL": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Yahweh’s word that came to Joel, the son of Pethuel."
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "Blow the trumpet in Zion, and sound an alarm in my holy mountain! Let all the inhabitants of the land tremble, for the day of Yahweh comes, for it is close at hand:"
    },
    "closeVerse": {
      "c": 3,
      "v": 21,
      "t": "I will cleanse their blood, that I have not cleansed: for Yahweh dwells in Zion.”"
    },
    "lastChapVerses": 21
  },
  "AMO": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The words of Amos, who was among the herdsmen of Tekoa, which he saw concerning Israel in the days of Uzziah king of Judah, and in the days of Jeroboam the son of Joash king of Israel, two years before the earthquake."
    },
    "midVerse": {
      "c": 5,
      "v": 1,
      "t": "Listen to this word which I take up for a lamentation over you, O house of Israel."
    },
    "closeVerse": {
      "c": 9,
      "v": 15,
      "t": "I will plant them on their land, and they will no more be plucked up out of their land which I have given them,” says Yahweh your God."
    },
    "lastChapVerses": 15
  },
  "OBA": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The vision of Obadiah. This is what the Lord Yahweh says about Edom. We have heard news from Yahweh, and an ambassador is sent among the nations, saying, “Arise, and let’s rise up against her in battle."
    },
    "midVerse": {
      "c": 1,
      "v": 1,
      "t": "The vision of Obadiah. This is what the Lord Yahweh says about Edom. We have heard news from Yahweh, and an ambassador is sent among the nations, saying, “Arise, and let’s rise up against her in battle."
    },
    "closeVerse": {
      "c": 1,
      "v": 21,
      "t": "Saviors will go up on Mount Zion to judge the mountains of Esau, and the kingdom will be Yahweh’s."
    },
    "lastChapVerses": 21
  },
  "JON": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Now Yahweh’s word came to Jonah the son of Amittai, saying,"
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "Then Jonah prayed to Yahweh, his God, out of the fish’s belly."
    },
    "closeVerse": {
      "c": 4,
      "v": 11,
      "t": "Shouldn’t I be concerned for Nineveh, that great city, in which are more than one hundred twenty thousand persons who can’t discern between their right hand and their left hand; and also much livestock?”"
    },
    "lastChapVerses": 11
  },
  "MIC": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Yahweh’s word that came to Micah the Morashtite in the days of Jotham, Ahaz, and Hezekiah, kings of Judah, which he saw concerning Samaria and Jerusalem."
    },
    "midVerse": {
      "c": 4,
      "v": 1,
      "t": "But in the latter days, it will happen that the mountain of Yahweh’s temple will be established on the top of the mountains, and it will be exalted above the hills; and peoples will stream to it."
    },
    "closeVerse": {
      "c": 7,
      "v": 20,
      "t": "You will give truth to Jacob, and mercy to Abraham, as you have sworn to our fathers from the days of old."
    },
    "lastChapVerses": 20
  },
  "NAM": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "An oracle about Nineveh. The book of the vision of Nahum the Elkoshite."
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "He who dashes in pieces has come up against you. Keep the fortress! Watch the way! Strengthen your waist! Fortify your power mightily!"
    },
    "closeVerse": {
      "c": 3,
      "v": 19,
      "t": "There is no healing your wound, for your injury is fatal. All who hear the report of you clap their hands over you; for who hasn’t felt your endless cruelty?"
    },
    "lastChapVerses": 19
  },
  "HAB": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The oracle which Habakkuk the prophet saw."
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "I will stand at my watch, and set myself on the ramparts, and will look out to see what he will say to me, and what I will answer concerning my complaint."
    },
    "closeVerse": {
      "c": 3,
      "v": 19,
      "t": "Yahweh, the Lord, is my strength. He makes my feet like deer’s feet, and enables me to go in high places. For the music director, on my stringed instruments."
    },
    "lastChapVerses": 19
  },
  "ZEP": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Yahweh’s word which came to Zephaniah, the son of Cushi, the son of Gedaliah, the son of Amariah, the son of Hezekiah, in the days of Josiah, the son of Amon, king of Judah."
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "Gather yourselves together, yes, gather together, you nation that has no shame,"
    },
    "closeVerse": {
      "c": 3,
      "v": 20,
      "t": "At that time will I bring you in, and at that time will I gather you; for I will give you honor and praise among all the peoples of the earth, when I restore your fortunes before your eyes, says Yahweh."
    },
    "lastChapVerses": 20
  },
  "HAG": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "In the second year of Darius the king, in the sixth month, in the first day of the month, Yahweh’s word came by Haggai, the prophet, to Zerubbabel, the son of Shealtiel, governor of Judah, and to Joshua, the son of Jehozadak, the high priest, saying,"
    },
    "midVerse": {
      "c": 1,
      "v": 2,
      "t": "“This is what Yahweh of Armies says: These people say, ‘The time hasn’t yet come, the time for Yahweh’s house to be built.’”"
    },
    "closeVerse": {
      "c": 2,
      "v": 23,
      "t": "In that day, says Yahweh of Armies, will I take you, Zerubbabel, my servant, the son of Shealtiel,’ says Yahweh, ‘and will make you as a signet, for I have chosen you,’ says Yahweh of Armies.”"
    },
    "lastChapVerses": 23
  },
  "ZEC": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "In the eighth month, in the second year of Darius, Yahweh’s word came to Zechariah the son of Berechiah, the son of Iddo, the prophet, saying,"
    },
    "midVerse": {
      "c": 7,
      "v": 1,
      "t": "In the fourth year of king Darius, Yahweh’s word came to Zechariah in the fourth day of the ninth month, the month of Chislev."
    },
    "closeVerse": {
      "c": 14,
      "v": 21,
      "t": "Yes, every pot in Jerusalem and in Judah will be holy to Yahweh of Armies; and all those who sacrifice will come and take of them, and cook in them. In that day there will no longer be a Canaanite in the house of Yahweh of Armies."
    },
    "lastChapVerses": 21
  },
  "MAL": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "An oracle: Yahweh’s word to Israel by Malachi."
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "“Now, you priests, this commandment is for you."
    },
    "closeVerse": {
      "c": 4,
      "v": 6,
      "t": "He will turn the hearts of the fathers to the children, and the hearts of the children to their fathers, lest I come and strike the earth with a curse.”"
    },
    "lastChapVerses": 6
  },
  "MAT": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The book of the genealogy of Jesus Christ, the son of David, the son of Abraham."
    },
    "midVerse": {
      "c": 14,
      "v": 1,
      "t": "At that time, Herod the tetrarch heard the report concerning Jesus,"
    },
    "closeVerse": {
      "c": 28,
      "v": 20,
      "t": "teaching them to observe all things that I commanded you. Behold, I am with you always, even to the end of the age.” Amen."
    },
    "lastChapVerses": 20
  },
  "MRK": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The beginning of the Good News of Jesus Christ, the Son of God."
    },
    "midVerse": {
      "c": 8,
      "v": 1,
      "t": "In those days, when there was a very great multitude, and they had nothing to eat, Jesus called his disciples to himself, and said to them,"
    },
    "closeVerse": {
      "c": 16,
      "v": 20,
      "t": "They went out, and preached everywhere, the Lord working with them, and confirming the word by the signs that followed. Amen."
    },
    "lastChapVerses": 20
  },
  "LUK": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Since many have undertaken to set in order a narrative concerning those matters which have been fulfilled among us,"
    },
    "midVerse": {
      "c": 12,
      "v": 1,
      "t": "Meanwhile, when a multitude of many thousands had gathered together, so much so that they trampled on each other, he began to tell his disciples first of all, “Beware of the yeast of the Pharisees, which is hypocrisy."
    },
    "closeVerse": {
      "c": 24,
      "v": 53,
      "t": "and were continually in the temple, praising and blessing God. Amen."
    },
    "lastChapVerses": 53
  },
  "JHN": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "In the beginning was the Word, and the Word was with God, and the Word was God."
    },
    "midVerse": {
      "c": 11,
      "v": 1,
      "t": "Now a certain man was sick, Lazarus from Bethany, of the village of Mary and her sister, Martha."
    },
    "closeVerse": {
      "c": 21,
      "v": 25,
      "t": "There are also many other things which Jesus did, which if they would all be written, I suppose that even the world itself wouldn’t have room for the books that would be written."
    },
    "lastChapVerses": 25
  },
  "ACT": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The first book I wrote, Theophilus, concerned all that Jesus began both to do and to teach,"
    },
    "midVerse": {
      "c": 14,
      "v": 1,
      "t": "In Iconium, they entered together into the synagogue of the Jews, and so spoke that a great multitude both of Jews and of Greeks believed."
    },
    "closeVerse": {
      "c": 28,
      "v": 31,
      "t": "preaching the Kingdom of God, and teaching the things concerning the Lord Jesus Christ with all boldness, without hindrance."
    },
    "lastChapVerses": 31
  },
  "ROM": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, a servant of Jesus Christ, called to be an apostle, set apart for the Good News of God,"
    },
    "midVerse": {
      "c": 8,
      "v": 1,
      "t": "There is therefore now no condemnation to those who are in Christ Jesus, who don’t walk according to the flesh, but according to the Spirit."
    },
    "closeVerse": {
      "c": 16,
      "v": 24,
      "t": "The grace of our Lord Jesus Christ be with you all! Amen."
    },
    "lastChapVerses": 24
  },
  "1CO": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, called to be an apostle of Jesus Christ through the will of God, and our brother Sosthenes,"
    },
    "midVerse": {
      "c": 8,
      "v": 1,
      "t": "Now concerning things sacrificed to idols: We know that we all have knowledge. Knowledge puffs up, but love builds up."
    },
    "closeVerse": {
      "c": 16,
      "v": 24,
      "t": "My love to all of you in Christ Jesus. Amen."
    },
    "lastChapVerses": 24
  },
  "2CO": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, an apostle of Christ Jesus through the will of God, and Timothy our brother, to the assembly of God which is at Corinth, with all the saints who are in the whole of Achaia:"
    },
    "midVerse": {
      "c": 7,
      "v": 1,
      "t": "Having therefore these promises, beloved, let us cleanse ourselves from all defilement of flesh and spirit, perfecting holiness in the fear of God."
    },
    "closeVerse": {
      "c": 13,
      "v": 14,
      "t": "The grace of the Lord Jesus Christ, the love of God, and the fellowship of the Holy Spirit, be with you all. Amen."
    },
    "lastChapVerses": 14
  },
  "GAL": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, an apostle (not from men, neither through man, but through Jesus Christ, and God the Father, who raised him from the dead),"
    },
    "midVerse": {
      "c": 3,
      "v": 1,
      "t": "Foolish Galatians, who has bewitched you not to obey the truth, before whose eyes Jesus Christ was openly portrayed among you as crucified?"
    },
    "closeVerse": {
      "c": 6,
      "v": 18,
      "t": "The grace of our Lord Jesus Christ be with your spirit, brothers. Amen."
    },
    "lastChapVerses": 18
  },
  "EPH": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, an apostle of Christ Jesus through the will of God, to the saints who are at Ephesus, and the faithful in Christ Jesus:"
    },
    "midVerse": {
      "c": 3,
      "v": 1,
      "t": "For this cause I, Paul, am the prisoner of Christ Jesus on behalf of you Gentiles,"
    },
    "closeVerse": {
      "c": 6,
      "v": 24,
      "t": "Grace be with all those who love our Lord Jesus Christ with incorruptible love. Amen."
    },
    "lastChapVerses": 24
  },
  "PHP": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul and Timothy, servants of Jesus Christ; To all the saints in Christ Jesus who are at Philippi, with the overseers and servants:"
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "If there is therefore any exhortation in Christ, if any consolation of love, if any fellowship of the Spirit, if any tender mercies and compassion,"
    },
    "closeVerse": {
      "c": 4,
      "v": 23,
      "t": "The grace of the Lord Jesus Christ be with you all. Amen."
    },
    "lastChapVerses": 23
  },
  "COL": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, an apostle of Christ Jesus through the will of God, and Timothy our brother,"
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "For I desire to have you know how greatly I struggle for you, and for those at Laodicea, and for as many as have not seen my face in the flesh;"
    },
    "closeVerse": {
      "c": 4,
      "v": 18,
      "t": "The salutation of me, Paul, with my own hand: remember my bonds. Grace be with you. Amen."
    },
    "lastChapVerses": 18
  },
  "1TH": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, Silvanus, and Timothy, to the assembly of the Thessalonians in God the Father and the Lord Jesus Christ: Grace to you and peace from God our Father and the Lord Jesus Christ."
    },
    "midVerse": {
      "c": 3,
      "v": 1,
      "t": "Therefore when we couldn’t stand it any longer, we thought it good to be left behind at Athens alone,"
    },
    "closeVerse": {
      "c": 5,
      "v": 28,
      "t": "The grace of our Lord Jesus Christ be with you. Amen."
    },
    "lastChapVerses": 28
  },
  "2TH": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, Silvanus, and Timothy, to the assembly of the Thessalonians in God our Father, and the Lord Jesus Christ:"
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "Now, brothers, concerning the coming of our Lord Jesus Christ, and our gathering together to him, we ask you"
    },
    "closeVerse": {
      "c": 3,
      "v": 18,
      "t": "The grace of our Lord Jesus Christ be with you all. Amen."
    },
    "lastChapVerses": 18
  },
  "1TI": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, an apostle of Christ Jesus according to the commandment of God our Savior, and Christ Jesus our hope;"
    },
    "midVerse": {
      "c": 3,
      "v": 1,
      "t": "This is a faithful saying: if a man seeks the office of an overseer, he desires a good work."
    },
    "closeVerse": {
      "c": 6,
      "v": 21,
      "t": "which some professing have erred concerning the faith. Grace be with you. Amen."
    },
    "lastChapVerses": 21
  },
  "2TI": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, an apostle of Jesus Christ through the will of God, according to the promise of the life which is in Christ Jesus,"
    },
    "midVerse": {
      "c": 2,
      "v": 1,
      "t": "You therefore, my child, be strengthened in the grace that is in Christ Jesus."
    },
    "closeVerse": {
      "c": 4,
      "v": 22,
      "t": "The Lord Jesus Christ be with your spirit. Grace be with you. Amen."
    },
    "lastChapVerses": 22
  },
  "TIT": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, a servant of God, and an apostle of Jesus Christ, according to the faith of God’s chosen ones, and the knowledge of the truth which is according to godliness,"
    },
    "midVerse": {
      "c": 2,
      "v": 2,
      "t": "that older men should be temperate, sensible, sober minded, sound in faith, in love, and in patience:"
    },
    "closeVerse": {
      "c": 3,
      "v": 15,
      "t": "All who are with me greet you. Greet those who love us in faith. Grace be with you all. Amen."
    },
    "lastChapVerses": 15
  },
  "PHM": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, a prisoner of Christ Jesus, and Timothy our brother, to Philemon, our beloved fellow worker,"
    },
    "midVerse": {
      "c": 1,
      "v": 1,
      "t": "Paul, a prisoner of Christ Jesus, and Timothy our brother, to Philemon, our beloved fellow worker,"
    },
    "closeVerse": {
      "c": 1,
      "v": 25,
      "t": "The grace of our Lord Jesus Christ be with your spirit. Amen."
    },
    "lastChapVerses": 25
  },
  "HEB": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "God, having in the past spoken to the fathers through the prophets at many times and in various ways,"
    },
    "midVerse": {
      "c": 7,
      "v": 1,
      "t": "For this Melchizedek, king of Salem, priest of God Most High, who met Abraham returning from the slaughter of the kings and blessed him,"
    },
    "closeVerse": {
      "c": 13,
      "v": 25,
      "t": "Grace be with you all. Amen."
    },
    "lastChapVerses": 25
  },
  "JAS": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "James, a servant of God and of the Lord Jesus Christ, to the twelve tribes which are in the Dispersion: Greetings."
    },
    "midVerse": {
      "c": 3,
      "v": 1,
      "t": "Let not many of you be teachers, my brothers, knowing that we will receive heavier judgment."
    },
    "closeVerse": {
      "c": 5,
      "v": 20,
      "t": "let him know that he who turns a sinner from the error of his way will save a soul from death and will cover a multitude of sins."
    },
    "lastChapVerses": 20
  },
  "1PE": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Peter, an apostle of Jesus Christ, to the chosen ones who are living as foreigners in the Dispersion in Pontus, Galatia, Cappadocia, Asia, and Bithynia,"
    },
    "midVerse": {
      "c": 3,
      "v": 1,
      "t": "In the same way, wives, be in subjection to your own husbands; so that, even if any don’t obey the Word, they may be won by the behavior of their wives without a word;"
    },
    "closeVerse": {
      "c": 5,
      "v": 14,
      "t": "Greet one another with a kiss of love. Peace be to you all who are in Christ Jesus. Amen."
    },
    "lastChapVerses": 14
  },
  "2PE": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Simon Peter, a servant and apostle of Jesus Christ, to those who have obtained a like precious faith with us in the righteousness of our God and Savior, Jesus Christ:"
    },
    "midVerse": {
      "c": 2,
      "v": 2,
      "t": "Many will follow their immoral ways, and as a result, the way of the truth will be maligned."
    },
    "closeVerse": {
      "c": 3,
      "v": 18,
      "t": "But grow in the grace and knowledge of our Lord and Savior Jesus Christ. To him be the glory both now and forever. Amen."
    },
    "lastChapVerses": 18
  },
  "1JN": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "That which was from the beginning, that which we have heard, that which we have seen with our eyes, that which we saw, and our hands touched, concerning the Word of life"
    },
    "midVerse": {
      "c": 3,
      "v": 1,
      "t": "See how great a love the Father has bestowed on us, that we should be called children of God! For this cause the world doesn’t know us, because it didn’t know him."
    },
    "closeVerse": {
      "c": 5,
      "v": 21,
      "t": "Little children, keep yourselves from idols."
    },
    "lastChapVerses": 21
  },
  "2JN": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The elder, to the chosen lady and her children, whom I love in truth; and not I only, but also all those who know the truth;"
    },
    "midVerse": {
      "c": 1,
      "v": 1,
      "t": "The elder, to the chosen lady and her children, whom I love in truth; and not I only, but also all those who know the truth;"
    },
    "closeVerse": {
      "c": 1,
      "v": 13,
      "t": "The children of your chosen sister greet you. Amen."
    },
    "lastChapVerses": 13
  },
  "3JN": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "The elder to Gaius the beloved, whom I love in truth."
    },
    "midVerse": {
      "c": 1,
      "v": 1,
      "t": "The elder to Gaius the beloved, whom I love in truth."
    },
    "closeVerse": {
      "c": 1,
      "v": 14,
      "t": "but I hope to see you soon, and we will speak face to face. Peace be to you. The friends greet you. Greet the friends by name."
    },
    "lastChapVerses": 14
  },
  "JUD": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "Jude, a servant of Jesus Christ, and brother of James, to those who are called, sanctified by God the Father, and kept for Jesus Christ:"
    },
    "midVerse": {
      "c": 1,
      "v": 1,
      "t": "Jude, a servant of Jesus Christ, and brother of James, to those who are called, sanctified by God the Father, and kept for Jesus Christ:"
    },
    "closeVerse": {
      "c": 1,
      "v": 25,
      "t": "to God our Savior, who alone is wise, be glory and majesty, dominion and power, both now and forever. Amen."
    },
    "lastChapVerses": 25
  },
  "REV": {
    "openVerse": {
      "c": 1,
      "v": 1,
      "t": "This is the Revelation of Jesus Christ, which God gave him to show to his servants the things which must happen soon, which he sent and made known by his angel to his servant, John,"
    },
    "midVerse": {
      "c": 11,
      "v": 1,
      "t": "A reed like a rod was given to me. Someone said, “Rise, and measure God’s temple, and the altar, and those who worship in it."
    },
    "closeVerse": {
      "c": 22,
      "v": 21,
      "t": "The grace of the Lord Jesus Christ be with all the saints. Amen."
    },
    "lastChapVerses": 21
  }
};
