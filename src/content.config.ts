/**
 * Single Source of Truth Configuration for Mohuya's 18th Birthday Surprise Website.
 * Every name, date, PIN, text, button label, and photo list lives here so nothing
 * requires touching components to customize.
 */

export interface PhotoItem {
  id: string;
  src: string;
  alt: string;
  crop?: string;
}

export interface PolaroidSlotConfig {
  id: string;
  src: string;
  alt: string;
  caption: string;
  desktopLeft: number; // percent
  desktopTop: number;  // percent
  desktopWidth: number; // px
  rotation: number;    // deg
}

export interface TocRowConfig {
  number: string;
  title: string;
  caption: string;
}

export interface ThingAboutConfig {
  number: string;
  title: string;
  caption: string;
}

export interface FiveReasonConfig {
  number: string;
  title: string;
  line: string;
  thumb: string;
}

// Local high-resolution curated photos — replace these paths with Mohuya's own photos in /public/assets/
const PHOTOS = {
  silhouetteSunset: '/src/assets/images/silhouette_sunset_1796299679822.jpg',
  ribbonCover: '/src/assets/images/editorial_ribbon_cover_1796299692997.jpg',
  gardenBlossoms: '/src/assets/images/garden_blossoms_1796299705743.jpg',
  goldenSunset: '/src/assets/images/golden_lake_sunset_1796299718248.jpg',
  cozyBook: '/src/assets/images/cozy_book_cafe_1796299731138.jpg',
  meadowDream: '/src/assets/images/sunlit_meadow_dream_1796299743267.jpg',
} as const;

/** Named photo lists per screen (Section 11) */
export const ringPhotos: PhotoItem[] = [
  { id: 'ring-01', src: PHOTOS.ribbonCover, alt: 'Mohuya golden profile with satin bow', crop: 'object-top' },
  { id: 'ring-02', src: PHOTOS.gardenBlossoms, alt: 'Mohuya smiling among blooming pink roses', crop: 'object-center' },
  { id: 'ring-03', src: PHOTOS.cozyBook, alt: 'Mohuya reading by sunlit cafe window', crop: 'object-center' },
  { id: 'ring-04', src: PHOTOS.goldenSunset, alt: 'Mohuya gazing at mountain sunset', crop: 'object-center' },
  { id: 'ring-05', src: PHOTOS.meadowDream, alt: 'Mohuya holding daisies in sunlit meadow', crop: 'object-top' },
  { id: 'ring-06', src: PHOTOS.silhouetteSunset, alt: 'Mohuya twilight silhouette by the shore', crop: 'object-center' },
  { id: 'ring-07', src: PHOTOS.gardenBlossoms, alt: 'Mohuya rose garden afternoon light', crop: 'object-top' },
  { id: 'ring-08', src: PHOTOS.ribbonCover, alt: 'Mohuya editorial ribbon portrait', crop: 'object-center' },
  { id: 'ring-09', src: PHOTOS.meadowDream, alt: 'Mohuya golden wildflowers moment', crop: 'object-center' },
  { id: 'ring-10', src: PHOTOS.cozyBook, alt: 'Mohuya quiet afternoon with vintage book', crop: 'object-left' },
  { id: 'ring-11', src: PHOTOS.goldenSunset, alt: 'Mohuya dusk horizon with floral pins', crop: 'object-left' },
  { id: 'ring-12', src: PHOTOS.gardenBlossoms, alt: 'Mohuya sunlit blossoms portrait', crop: 'object-bottom' },
  { id: 'ring-13', src: PHOTOS.ribbonCover, alt: 'Mohuya warm window light portrait', crop: 'object-top' },
  { id: 'ring-14', src: PHOTOS.meadowDream, alt: 'Mohuya laughing in meadow grass', crop: 'object-top' },
];

export const garlandPhotos: PhotoItem[] = ringPhotos;

export const polaroidPhotos: PolaroidSlotConfig[] = [
  { id: 'pol-01', src: PHOTOS.goldenSunset, alt: 'Mohuya overlooking sunset hills', caption: 'Cutie 😊', desktopLeft: 6, desktopTop: 14, desktopWidth: 170, rotation: -5 },
  { id: 'pol-02', src: PHOTOS.cozyBook, alt: 'Mohuya reading in afternoon sun', caption: 'Baddie 😎', desktopLeft: 24, desktopTop: 8, desktopWidth: 160, rotation: 4 },
  { id: 'pol-03', src: PHOTOS.ribbonCover, alt: 'Mohuya profile with champagne ribbon', caption: 'Always You 🫶', desktopLeft: 41, desktopTop: 16, desktopWidth: 185, rotation: -3 },
  { id: 'pol-04', src: PHOTOS.meadowDream, alt: 'Mohuya holding wildflowers in sunshine', caption: 'My Sunshine ☀️', desktopLeft: 60, desktopTop: 7, desktopWidth: 165, rotation: 6 },
  { id: 'pol-05', src: PHOTOS.gardenBlossoms, alt: 'Mohuya framed by blooming roses', caption: 'Pure Magic ✨', desktopLeft: 78, desktopTop: 15, desktopWidth: 175, rotation: -6 },
  { id: 'pol-06', src: PHOTOS.silhouetteSunset, alt: 'Mohuya silhouette under amber twilight', caption: 'Forever Mine 💗', desktopLeft: 10, desktopTop: 52, desktopWidth: 180, rotation: 5 },
  { id: 'pol-07', src: PHOTOS.cozyBook, alt: 'Mohuya quiet coffee table chapter', caption: 'Little Moments 🌸', desktopLeft: 29, desktopTop: 46, desktopWidth: 160, rotation: -4 },
  { id: 'pol-08', src: PHOTOS.gardenBlossoms, alt: 'Mohuya soft garden smile', caption: 'My Favorite 🤍', desktopLeft: 49, desktopTop: 55, desktopWidth: 190, rotation: 3 },
  { id: 'pol-09', src: PHOTOS.ribbonCover, alt: 'Mohuya golden window silhouette', caption: 'Moho 🦋', desktopLeft: 68, desktopTop: 50, desktopWidth: 170, rotation: -5 },
  { id: 'pol-10', src: PHOTOS.meadowDream, alt: 'Mohuya golden hour daisies', caption: 'Mine 💞', desktopLeft: 84, desktopTop: 56, desktopWidth: 150, rotation: 7 },
];

export const magazinePhotos: PhotoItem[] = [
  { id: 'mag-01', src: PHOTOS.ribbonCover, alt: 'Mohuya cover portrait' },
  { id: 'mag-02', src: PHOTOS.gardenBlossoms, alt: 'Mohuya rose garden portrait' },
  { id: 'mag-03', src: PHOTOS.cozyBook, alt: 'Mohuya sunlit book cafe' },
  { id: 'mag-04', src: PHOTOS.meadowDream, alt: 'Mohuya wildflower meadow' },
  { id: 'mag-05', src: PHOTOS.goldenSunset, alt: 'Mohuya sunset ridge horizon' },
  { id: 'mag-06', src: PHOTOS.silhouetteSunset, alt: 'Mohuya shoreline twilight silhouette' },
];

export const heartPhotos: PhotoItem[] = [
  { id: 'hrt-01', src: PHOTOS.ribbonCover, alt: 'Mohuya heart mosaic 1' },
  { id: 'hrt-02', src: PHOTOS.gardenBlossoms, alt: 'Mohuya heart mosaic 2' },
  { id: 'hrt-03', src: PHOTOS.cozyBook, alt: 'Mohuya heart mosaic 3' },
  { id: 'hrt-04', src: PHOTOS.meadowDream, alt: 'Mohuya heart mosaic 4' },
  { id: 'hrt-05', src: PHOTOS.goldenSunset, alt: 'Mohuya heart mosaic 5' },
  { id: 'hrt-06', src: PHOTOS.silhouetteSunset, alt: 'Mohuya heart mosaic 6' },
  { id: 'hrt-07', src: PHOTOS.gardenBlossoms, alt: 'Mohuya heart mosaic 7' },
  { id: 'hrt-08', src: PHOTOS.ribbonCover, alt: 'Mohuya heart mosaic 8' },
  { id: 'hrt-09', src: PHOTOS.meadowDream, alt: 'Mohuya heart mosaic 9' },
  { id: 'hrt-10', src: PHOTOS.cozyBook, alt: 'Mohuya heart mosaic 10' },
  { id: 'hrt-11', src: PHOTOS.goldenSunset, alt: 'Mohuya heart mosaic 11' },
  { id: 'hrt-12', src: PHOTOS.gardenBlossoms, alt: 'Mohuya heart mosaic 12' },
  { id: 'hrt-13', src: PHOTOS.ribbonCover, alt: 'Mohuya heart mosaic 13' },
  { id: 'hrt-14', src: PHOTOS.meadowDream, alt: 'Mohuya heart mosaic 14' },
  { id: 'hrt-15', src: PHOTOS.cozyBook, alt: 'Mohuya heart mosaic 15' },
];

export const chatAvatar: string = PHOTOS.ribbonCover;

export const contentConfig = {
  // Core Identity & Gate
  name: 'Mohuya',
  nickname: 'Moho',
  pin: '1122',
  age: 18,
  birthdayDate: '2026-12-19T00:00:00',

  // Named Photo Collections
  ringPhotos,
  garlandPhotos,
  polaroidPhotos,
  magazinePhotos,
  heartPhotos,
  chatAvatar,

  // Audio Settings
  audio: {
    songFile: '',
    songTitle: 'Birthday Song for Mohuya',
    artist: 'Made with love · Acoustic Piano',
    coverArt: PHOTOS.ribbonCover,
  },

  // Screen 1: Intro (untouched)
  intro: {
    subtitle: 'Something special is waiting for you',
    buttonLabel: 'Open Your Surprise',
    topStripPhotos: [
      { id: 'ts-1', src: PHOTOS.ribbonCover, alt: 'Mohuya golden hour profile' },
      { id: 'ts-2', src: PHOTOS.cozyBook, alt: 'Mohuya reading by sunlit window' },
      { id: 'ts-3', src: PHOTOS.gardenBlossoms, alt: 'Mohuya in blooming rose garden' },
      { id: 'ts-4', src: PHOTOS.goldenSunset, alt: 'Mohuya gazing at mountain sunset' },
    ] as PhotoItem[],
    bottomStripPhotos: [
      { id: 'bs-1', src: PHOTOS.meadowDream, alt: 'Mohuya holding wildflowers in meadow' },
      { id: 'bs-2', src: PHOTOS.gardenBlossoms, alt: 'Mohuya smiling among roses' },
      { id: 'bs-3', src: PHOTOS.ribbonCover, alt: 'Mohuya editorial portrait with silk bow' },
      { id: 'bs-4', src: PHOTOS.cozyBook, alt: 'Mohuya enjoying a quiet afternoon' },
    ] as PhotoItem[],
  },

  // Screen 2: Lock Screen (untouched)
  lock: {
    heading: 'Enter Passcode',
    subheading: 'A private birthday surprise for Mohuya',
    errorText: 'Incorrect passcode. Try again.',
    hintLabel: '4-digit private code',
    backdropPhoto: PHOTOS.goldenSunset,
  },

  // Screen 3: Curtain Screen (untouched)
  curtain: {
    title: "Mohuya's Birthday",
    subtitle: 'forever yours, made with all my love for Mohuya ♥',
    scrollHint: 'Scroll down to curtain call',
    buttonLabel: 'Open Curtain',
  },

  // Screen 4: Age Screen (only hand-off button updated per Section 10)
  ageScreen: {
    silhouettePhoto: PHOTOS.silhouetteSunset,
    tapPrompt: 'Tap the number to light the spark',
    celebrationLine: 'Welcome to 18, Mohuya',
    storyButtonLabel: 'Story →',
  },

  // Screen A: Happy Birthday Page (Ring + Garland)
  happyBirthday: {
    headingLine1: 'Happy',
    headingLine2: 'Birthday',
    headingLine3: 'Mohuya',
    wishesParagraph:
      'Wishing you a day filled with warm laughter, gentle surprises, and all the happiness your heart can hold. Turning 18 looks luminous on you, Moho—may this new chapter bring you endless joy, quiet magic, and unforgettable memories.',
    ringHint: 'Tap the ring',
    ringNudgeHint: 'Tap the ring first',
    garlandHint: 'Hover or tap any hanging photo to bring it to color',
    buttonLabel: 'Step to the Polaroid Wall →',
  },

  // Screen B: Polaroid Wall
  polaroidWall: {
    wallHeading: 'Moments I keep forever',
    messageTime: '9:41',
    messageStatus: 'now',
    messageText:
      "Looks like you're really good at catching butterflies... no wonder you caught my heart so effortlessly. 💗",
    continueButtonLabel: 'Open the Magazine →',
    polaroids: polaroidPhotos,
  },

  // Screen C: 18-Page Editorial Magazine Flipbook (Zero emojis inside magazine body text)
  magazine: {
    brandLogo: 'Mohuya Editorial',
    masthead: 'MOHUYA',
    issueLine: 'ISSUE NO. 18 · 2026',
    coverKicker: 'THE GIRL WHO HOLDS MY HEART',
    coverBigWord: 'BIRTHDAY',
    coverSubWord: 'SPECIAL EDITION',
    coverFeaturing: 'FEATURING: MOHUYA, THE HEART OF THIS STORY',
    barcodeCode: 'BDAY-18-2026',
    coverPhoto: PHOTOS.ribbonCover,

    insideFrontPhoto: PHOTOS.gardenBlossoms,
    insideFrontCredit: 'photographed with love',

    tocLabel: 'TABLE OF CONTENTS',
    tocRows: [
      { number: '01', title: 'Editorial Letter', caption: 'a few words from me' },
      { number: '02', title: 'Who Is Mohuya', caption: 'the girl behind the smile' },
      { number: '03', title: 'The Gallery', caption: 'moments worth framing' },
      { number: '04', title: 'Things About Mohuya', caption: 'twelve little details' },
      { number: '05', title: 'Her Smile', caption: 'a feature of its own' },
      { number: '06', title: 'Five Reasons', caption: 'why you own my heart' },
      { number: '07', title: 'Little Memories', caption: 'pinned and kept' },
      { number: '08', title: 'My Only Love', caption: 'made of you' },
      { number: '09', title: 'Birthday Wishes', caption: 'for the day and always' },
      { number: '10', title: 'Yours Forever', caption: 'the last page' },
    ] as TocRowConfig[],
    tocGridPhotos: [
      PHOTOS.ribbonCover,
      PHOTOS.gardenBlossoms,
      PHOTOS.cozyBook,
      PHOTOS.meadowDream,
      PHOTOS.goldenSunset,
      PHOTOS.silhouetteSunset,
      PHOTOS.cozyBook,
      PHOTOS.ribbonCover,
      PHOTOS.meadowDream,
      PHOTOS.gardenBlossoms,
      PHOTOS.goldenSunset,
      PHOTOS.ribbonCover,
    ],

    editorialLetter: {
      title: 'Editorial Letter',
      dropCap: 'D',
      bodyAfterDropCap:
        'ear Mohuya, some people arrive like a quiet sunrise: no noise, no warning, just light slowly filling every corner. That is how you came into my life. Today you turn eighteen, and I wanted to give you something that feels like you: soft, warm and a little bit unforgettable. Every page of this magazine is a piece of what I see when I look at you. Happy birthday, my Moho.',
      signature: 'Yours, always',
      rightPhoto: PHOTOS.meadowDream,
      rightCaption: 'the day I knew',
    },

    whoIsMohuya: {
      kicker: 'COVER STORY',
      leftPhoto: PHOTOS.gardenBlossoms,
      stats: [
        { target: 18, display: '18', label: 'YEARS OF MAGIC' },
        { target: 1, display: '1', label: 'SMILE THAT CHANGES MY DAY' },
        { target: null, display: '∞', label: 'REASONS TO LOVE HER' },
      ],
    },

    gallery: {
      collagePhotos: [
        { src: PHOTOS.cozyBook, alt: 'Mohuya reading in warm light', rotation: -3 },
        { src: PHOTOS.ribbonCover, alt: 'Mohuya silk ribbon portrait', rotation: 2.5 },
        { src: PHOTOS.gardenBlossoms, alt: 'Mohuya blooming garden', rotation: -2 },
        { src: PHOTOS.meadowDream, alt: 'Mohuya wildflowers smile', rotation: 3 },
      ],
      rightLargePhoto: PHOTOS.goldenSunset,
      rightSmallPhoto: PHOTOS.cozyBook,
      quote: 'She laughs, and the whole day feels lighter.',
    },

    thingsAbout: {
      kicker: 'THINGS ABOUT',
      title: 'MOHUYA',
      subtitle: 'twelve little details I could never forget',
      largePhoto: PHOTOS.gardenBlossoms,
      overlapPhoto: PHOTOS.ribbonCover,
      stripPhotos: [
        PHOTOS.ribbonCover,
        PHOTOS.cozyBook,
        PHOTOS.gardenBlossoms,
        PHOTOS.meadowDream,
        PHOTOS.goldenSunset,
        PHOTOS.silhouetteSunset,
      ],
      items: [
        { number: '01', title: 'Her Smile', caption: 'the one that fixes my worst days' },
        { number: '02', title: 'Her Eyes', caption: 'calm, deep, impossible to look away from' },
        { number: '03', title: 'Her Laugh', caption: 'my favorite sound in the world' },
        { number: '04', title: 'Her Kindness', caption: 'quiet, real and never for show' },
        { number: '05', title: 'Her Voice', caption: 'home, in a few words' },
        { number: '06', title: 'Her Style', caption: 'effortless without even trying' },
        { number: '07', title: 'Her Hair', caption: 'somehow perfect in the wind' },
        { number: '08', title: 'Her Mood', caption: 'soft sunsets and slow evenings' },
        { number: '09', title: 'Her Strength', caption: 'gentle, but never small' },
        { number: '10', title: 'Her Dreams', caption: 'big enough to make me proud' },
        { number: '11', title: 'Her Texts', caption: 'the notification I wait for' },
        { number: '12', title: 'Her Hugs', caption: 'where the world finally slows down' },
      ] as ThingAboutConfig[],
    },

    herSmile: {
      photo: PHOTOS.meadowDream,
      pullQuote: 'Her smile is my favorite place to be.',
      credit: '— ABOUT MOHUYA',
    },

    fiveReasons: {
      title: '5 reasons you own my heart..',
      subtitle: 'reasons why you are the best thing in my life',
      items: [
        { number: '01', title: 'Your Smile', line: 'it rewrites my whole day', thumb: PHOTOS.meadowDream },
        { number: '02', title: 'Your Heart', line: 'kind in ways you never notice', thumb: PHOTOS.gardenBlossoms },
        { number: '03', title: 'Your Laugh', line: 'I would do anything to hear it again', thumb: PHOTOS.cozyBook },
        { number: '04', title: 'Your Presence', line: 'calm in the middle of any chaos', thumb: PHOTOS.goldenSunset },
        { number: '05', title: 'Just You', line: 'no explanation needed', thumb: PHOTOS.ribbonCover },
      ] as FiveReasonConfig[],
      polaroidPhoto: PHOTOS.gardenBlossoms,
      polaroidCaption: 'Wishing my birthday princess',
      polaroidSubCaption: 'made with all my love',
    },

    myOnlyLove: {
      title: 'My only love',
      closingLine: 'To the girl who holds my whole heart, happy birthday, Mohuya. Forever yours.',
      photos: heartPhotos,
    },

    signOff: {
      sunsetPhoto: PHOTOS.goldenSunset,
      signature: 'Yours Boyfriend ♡',
      caption: 'forever and always',
    },

    backCover: {
      title: 'Happy Birthday, Mohuya',
      barcodeCode: 'BDAY-18-2026',
      continueButtonLabel: 'Open Your Last Surprise →',
    },
  },

  // Screen D: ID Card on Lanyard
  lanyard: {
    topText: 'HAPPY BIRTHDAY',
    nameText: 'MOHUYA',
    continueButtonLabel: 'Read Your Message →',
  },

  // Screen E: Phone Chat (Final Screen)
  phoneChat: {
    statusTime: '11:32 AM',
    contactName: 'Mohuya ♥️',
    contactStatus: 'iMessage · active now',
    dayLabel: 'TODAY 11:32 AM',
    avatar: chatAvatar,
    autoTypedMessage: 'Happyyyyy birthday!!',
    replies: [
      { id: 'rep-1', text: 'Aww, thank you! 🥺' },
      { id: 'rep-2', text: 'You remembered... of course you did.' },
      { id: 'rep-3', text: 'Best birthday surprise ever. I love you. 💗' },
    ],
    footerText: 'FOR MOHUYA — WITH ALL MY LOVE',
    replayButtonLabel: 'Replay ↺',
  },
};

/** Flat list of all unique photo URLs for background preloading & error fallback */
export const ALL_IMAGE_URLS: string[] = Array.from(new Set(Object.values(PHOTOS)));
