/**
 * Per-species 3D anatomical appearance & morphing profiles for all 13 Thai hornbills.
 * Drives the real-time vertex + fragment anatomical shader and 3D crown/tail accessories.
 */
export const SPECIES_VISUALS = {
  wreathed: {
    casqueScale: 0.56,
    casqueCurve: 0.0,
    casqueColor: 0xe2c78a,
    billColor: 0xf4eac8,
    pouchBar: true,
    tailMode: 0, // 0 = pure white, 1 = white + black mid band, 2 = half black + half white, 3 = dark + white tip
    bellyWhite: false,
    crest: 'none',
    tailStreamers: false,
    male: { head: 0x7c3b20, neck: 0xf6f3ea, body: 0x1a1c1e, pouch: 0xfacc15 },
    female: { head: 0x191b1d, neck: 0x191b1d, body: 0x1a1c1e, pouch: 0x38bdf8 },
  },
  great: {
    casqueScale: 1.05,
    casqueCurve: 0.0,
    casqueColor: 0xf5be2e,
    billColor: 0xf8d147,
    pouchBar: false,
    tailMode: 1, // white + bold black central band
    bellyWhite: false,
    crest: 'none',
    tailStreamers: false,
    male: { head: 0x1b1d1f, neck: 0xf6e6a8, body: 0x181a1c, pouch: 0xf6e6a8 },
    female: { head: 0x1b1d1f, neck: 0xf3e8bc, body: 0x181a1c, pouch: 0xf3e8bc },
  },
  rhinoceros: {
    casqueScale: 1.05,
    casqueCurve: 0.28, // dramatic upturned rhinoceros horn framed cleanly in viewport
    casqueColor: 0xe64517,
    billColor: 0xf6e3b8,
    pouchBar: false,
    tailMode: 1, // white + black band
    bellyWhite: false,
    crest: 'none',
    tailStreamers: false,
    male: { head: 0x17181a, neck: 0x17181a, body: 0x151618, pouch: 0x1a1c1e },
    female: { head: 0x17181a, neck: 0x17181a, body: 0x151618, pouch: 0x1a1c1e },
  },
  helmeted: {
    casqueScale: 0.92,
    casqueCurve: -0.06, // solid blocky forehead helmet
    casqueColor: 0xb91c1c,
    billColor: 0xf4df8c,
    pouchBar: false,
    tailMode: 1,
    bellyWhite: false,
    crest: 'none',
    tailStreamers: true, // +50cm elongated white central tail feathers!
    male: { head: 0x3b261d, neck: 0xc82323, body: 0x2c1f1a, pouch: 0xdc2626 },
    female: { head: 0x3b261d, neck: 0x93c5fd, body: 0x2c1f1a, pouch: 0x93c5fd },
  },
  'oriental-pied': {
    casqueScale: 0.72,
    casqueCurve: 0.0,
    casqueColor: 0xf2ebd2,
    billColor: 0xf5eed8,
    pouchBar: false,
    tailMode: 3, // dark tail with white tips
    bellyWhite: true, // signature bright white belly!
    crest: 'none',
    tailStreamers: false,
    male: { head: 0x181a1c, neck: 0x181a1c, body: 0x181a1c, pouch: 0xdbeafe },
    female: { head: 0x181a1c, neck: 0x181a1c, body: 0x181a1c, pouch: 0xdbeafe },
  },
  'plain-pouched': {
    casqueScale: 0.50,
    casqueCurve: 0.0,
    casqueColor: 0xe5cf96,
    billColor: 0xf5ebd0,
    pouchBar: false, // NO black bar — key visual distinction from Wreathed!
    tailMode: 0, // pure white tail
    bellyWhite: false,
    crest: 'none',
    tailStreamers: false,
    male: { head: 0x854322, neck: 0xf7f4eb, body: 0x1a1c1e, pouch: 0xfde047 },
    female: { head: 0x191b1d, neck: 0x191b1d, body: 0x1a1c1e, pouch: 0x38bdf8 },
  },
  'rufous-necked': {
    casqueScale: 0.08, // casqueless!
    casqueCurve: 0.0,
    casqueColor: 0xf0e4b8,
    billColor: 0xf0e4b8,
    pouchBar: false,
    tailMode: 2, // half black base, half white tip
    bellyWhite: false,
    crest: 'none',
    tailStreamers: false,
    male: { head: 0xc95a1a, neck: 0xc95a1a, body: 0x1c1d1f, pouch: 0xef4444 },
    female: { head: 0x191b1d, neck: 0x191b1d, body: 0x191b1d, pouch: 0xef4444 },
  },
  black: {
    casqueScale: 0.72,
    casqueCurve: 0.0,
    casqueColor: 0xf0e6c2,
    billColor: 0xf0e6c2,
    femaleBillColor: 0x26292e, // female has all-black bill & casque!
    pouchBar: false,
    tailMode: 3, // black tail with white tips
    bellyWhite: false,
    crest: 'none',
    tailStreamers: false,
    male: { head: 0x141618, neck: 0x141618, body: 0x141618, pouch: 0x1e2024 },
    female: { head: 0x141618, neck: 0x141618, body: 0x141618, pouch: 0xf472b6 },
  },
  'bushy-crested': {
    casqueScale: 0.34,
    casqueCurve: 0.0,
    casqueColor: 0x26292e,
    billColor: 0x26292e,
    pouchBar: false,
    tailMode: 3,
    bellyWhite: false,
    crest: 'dark', // shaggy dark crest!
    tailStreamers: false,
    male: { head: 0x2d2620, neck: 0x2d2620, body: 0x29231e, pouch: 0x60a5fa },
    female: { head: 0x2d2620, neck: 0x2d2620, body: 0x29231e, pouch: 0x60a5fa },
  },
  wrinkled: {
    casqueScale: 0.62,
    casqueCurve: 0.05,
    casqueColor: 0xdc2626, // vivid crimson casque!
    billColor: 0xf6d54a,
    pouchBar: false,
    tailMode: 2, // black base, creamy-white outer tail
    bellyWhite: false,
    crest: 'none',
    tailStreamers: false,
    male: { head: 0x1e1f22, neck: 0xf6eed0, body: 0x191b1d, pouch: 0xfef08a },
    female: { head: 0x191b1d, neck: 0x191b1d, body: 0x191b1d, pouch: 0x3b82f6 },
  },
  'tickells-brown': {
    casqueScale: 0.28,
    casqueCurve: 0.0,
    casqueColor: 0xf0e1b0,
    billColor: 0xf0e1b0,
    femaleBillColor: 0x525252,
    pouchBar: false,
    tailMode: 3,
    bellyWhite: false,
    crest: 'brown',
    tailStreamers: false,
    male: { head: 0x8f4e28, neck: 0xa65c2e, body: 0x5c3c24, pouch: 0xb86a35 },
    female: { head: 0x573b29, neck: 0x573b29, body: 0x4c3424, pouch: 0x6b5344 },
  },
  'austens-brown': {
    casqueScale: 0.28,
    casqueCurve: 0.0,
    casqueColor: 0xf3e8c6,
    billColor: 0xf3e8c6,
    pouchBar: false,
    tailMode: 3,
    bellyWhite: false,
    crest: 'brown',
    tailStreamers: false,
    male: { head: 0x6b4b34, neck: 0xf4efe6, body: 0x5e422c, pouch: 0xf5f0e6 },
    female: { head: 0x594232, neck: 0x594232, body: 0x4f3a2a, pouch: 0x6e5a4b },
  },
  'white-crowned': {
    casqueScale: 0.24,
    casqueCurve: 0.0,
    casqueColor: 0x2a2d32,
    billColor: 0x2d3036,
    pouchBar: false,
    tailMode: 0, // pure white tail
    bellyWhite: false,
    crest: 'white', // regal fluffy white crown crest!
    tailStreamers: false,
    male: { head: 0xf8fafc, neck: 0xf8fafc, body: 0x1a1c1e, pouch: 0x7dd3fc },
    female: { head: 0xf8fafc, neck: 0x191b1d, body: 0x1a1c1e, pouch: 0x7dd3fc },
  },
};
