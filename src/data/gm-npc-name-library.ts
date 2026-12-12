export type GmNpcNameGender = 'masculine' | 'feminine';
export type GmNpcGenre = "fantasy" | "cyberpunk" | "contemporary-horror" | "1920s-horror" | "japanese-contemporary" | "japanese-medieval";

type NamePack = { masculine: { firstNames: string[]; surnames: string[] }; feminine: { firstNames: string[]; surnames: string[] } };
const NAME_PACKS: Record<GmNpcGenre, NamePack> = {
  "fantasy": {
    masculine: {
      firstNames: ["Alaric", "Alden", "Anselm", "Armand", "Baldwin", "Berengar", "Cedric", "Conrad", "Corvin", "Dorian", "Edric", "Emeric", "Evander", "Falk", "Florian", "Garrick", "Godfrey", "Hadrian", "Isidore", "Leofric", "Lucan", "Magnus", "Odran", "Osric", "Percival", "Roderic", "Roland", "Severin", "Soren", "Theobald", "Tristan", "Ulric", "Valerian", "Victor", "Wulfric", "Yorick", "Alistair", "Caspian", "Leander", "Theron"],
      surnames: ["Blackwood", "Ashford", "Thornfield", "Ravenshade", "Ironwood", "Stormvale", "Wintermere", "Goldcrest", "Wolfsbane", "Hawthorne", "Brighthelm", "Dragonmoor", "Silverkeep", "Duskwater", "Emberfall", "Grimwald", "Highcastle", "Moonbrook", "Oakenshield", "Redwyne", "Shadowmere", "Starfall", "Whitehall", "Windermere", "Wolfhart"]
    },
    feminine: {
      firstNames: ["Adelaide", "Aeliana", "Althea", "Amara", "Anwen", "Arabella", "Astrid", "Aurelia", "Beatrix", "Brielle", "Catriona", "Celestine", "Elowen", "Elysande", "Esme", "Evelina", "Fiona", "Freya", "Genevieve", "Gwendolyn", "Isolde", "Lenora", "Liora", "Lysandra", "Marcella", "Matilda", "Morgana", "Odette", "Rowena", "Sabine", "Seraphina", "Sybil", "Theodora", "Vesper", "Winifred", "Ysolde", "Ysoria", "Elspeth", "Mirabel", "Rosamund"],
      surnames: ["Blackwood", "Ashford", "Thornfield", "Ravenshade", "Ironwood", "Stormvale", "Wintermere", "Goldcrest", "Wolfsbane", "Hawthorne", "Brighthelm", "Dragonmoor", "Silverkeep", "Duskwater", "Emberfall", "Grimwald", "Highcastle", "Moonbrook", "Oakenshield", "Redwyne", "Shadowmere", "Starfall", "Whitehall", "Windermere", "Wolfhart"]
    },
  },
  "cyberpunk": {
    masculine: {
      firstNames: ["Axel", "Jax", "Kade", "Neo", "Zane", "Dex", "Kai", "Ryder", "Vex", "Orion", "Dante", "Riven", "Knox", "Blade", "Cruz", "Jett", "Kieran", "Malik", "Soren", "Talon", "Zion", "Enzo", "Luca", "Phoenix", "Remy", "Arlo", "Cassian", "Dax", "Eli", "Finn", "Gray", "Hayes", "Ivo", "Kellan", "Maddox", "Nico", "Onyx", "Quinn", "Raiden", "Silas"],
      surnames: ["Voss", "Kross", "Nakamura", "Vega", "Sterling", "Cross", "Mercer", "Kade", "Sato", "Rook", "Vale", "Bishop", "Striker", "Quinn", "Locke", "Graves", "Zero", "Tanaka", "Reyes", "Chen", "Park", "Wolfe", "Knight", "Shaw", "Okada"]
    },
    feminine: {
      firstNames: ["Nyx", "Nova", "Juno", "Kira", "Sable", "Lux", "Roxy", "Echo", "Aria", "Vesper", "Akira", "Aya", "Electra", "Freya", "Jade", "Kaia", "Lex", "Mika", "Nia", "Onyx", "Raven", "Rei", "Sasha", "Skye", "Tali", "Uma", "Yuna", "Zara", "Aiko", "Astra", "Briar", "Cerys", "Drea", "Ember", "Hana", "Iris", "Kori", "Mina", "Nixie", "Zia"],
      surnames: ["Voss", "Kross", "Nakamura", "Vega", "Sterling", "Cross", "Mercer", "Kade", "Sato", "Rook", "Vale", "Bishop", "Striker", "Quinn", "Locke", "Graves", "Zero", "Tanaka", "Reyes", "Chen", "Park", "Wolfe", "Knight", "Shaw", "Okada"]
    },
  },
  "contemporary-horror": {
    masculine: {
      firstNames: ["Adam", "Alex", "Andrew", "Benjamin", "Caleb", "Daniel", "David", "Ethan", "Evan", "Gabriel", "Henry", "Isaac", "Jack", "Jacob", "James", "Jason", "Joshua", "Liam", "Lucas", "Marcus", "Matthew", "Michael", "Nathan", "Noah", "Oliver", "Owen", "Peter", "Ryan", "Samuel", "Scott", "Simon", "Thomas", "Tyler", "Victor", "Wesley", "William", "Adrian", "Colin", "Dylan", "Eric"],
      surnames: ["Brooks", "Carter", "Collins", "Cooper", "Davis", "Edwards", "Foster", "Graham", "Harris", "Hayes", "Hill", "Hughes", "Jenkins", "Kelly", "Lawson", "Miller", "Morgan", "Parker", "Reed", "Ross", "Scott", "Sullivan", "Turner", "Walker", "Wilson"]
    },
    feminine: {
      firstNames: ["Abigail", "Alice", "Amelia", "Anna", "Audrey", "Beth", "Caroline", "Claire", "Daisy", "Elena", "Elizabeth", "Emily", "Emma", "Eva", "Grace", "Hannah", "Harper", "Hazel", "Isabelle", "Jane", "Jessica", "Julia", "Kate", "Lauren", "Lily", "Lucy", "Madison", "Margaret", "Maria", "Megan", "Natalie", "Nora", "Olivia", "Rachel", "Rebecca", "Rose", "Sarah", "Sophie", "Victoria", "Zoe"],
      surnames: ["Brooks", "Carter", "Collins", "Cooper", "Davis", "Edwards", "Foster", "Graham", "Harris", "Hayes", "Hill", "Hughes", "Jenkins", "Kelly", "Lawson", "Miller", "Morgan", "Parker", "Reed", "Ross", "Scott", "Sullivan", "Turner", "Walker", "Wilson"]
    },
  },
  "1920s-horror": {
    masculine: {
      firstNames: ["Albert", "Arthur", "Bernard", "Charles", "Clarence", "Clifford", "Edwin", "Ernest", "Francis", "Frederick", "George", "Harold", "Harry", "Henry", "Howard", "Irving", "Jack", "Leonard", "Louis", "Milton", "Norman", "Percy", "Raymond", "Richard", "Robert", "Samuel", "Stanley", "Theodore", "Walter", "Warren", "Wilbur", "Alfred", "Chester", "Edgar", "Eugene", "Franklin", "Gilbert", "Herbert", "Lawrence", "Victor"],
      surnames: ["Abbott", "Aldridge", "Beaumont", "Bennett", "Caldwell", "Campbell", "Chambers", "Crawford", "Daugherty", "Ellsworth", "Fitzgerald", "Fletcher", "Harrington", "Hawthorne", "Huxley", "Kingsley", "Lancaster", "Lovecraft", "Montgomery", "Pembroke", "Sinclair", "Sterling", "Thornton", "Whitmore", "Winslow"]
    },
    feminine: {
      firstNames: ["Agnes", "Alice", "Beatrice", "Bernice", "Clara", "Cora", "Dorothy", "Edith", "Eleanor", "Elsie", "Esther", "Evelyn", "Florence", "Frances", "Gladys", "Harriet", "Helen", "Irene", "Josephine", "Lillian", "Louise", "Lucille", "Mabel", "Margaret", "Mildred", "Miriam", "Myrtle", "Nellie", "Pearl", "Ruth", "Sylvia", "Thelma", "Vera", "Violet", "Winifred", "Adeline", "Charlotte", "Doris", "Ethel", "Marion"],
      surnames: ["Abbott", "Aldridge", "Beaumont", "Bennett", "Caldwell", "Campbell", "Chambers", "Crawford", "Daugherty", "Ellsworth", "Fitzgerald", "Fletcher", "Harrington", "Hawthorne", "Huxley", "Kingsley", "Lancaster", "Lovecraft", "Montgomery", "Pembroke", "Sinclair", "Sterling", "Thornton", "Whitmore", "Winslow"]
    },
  },
  "japanese-contemporary": {
    masculine: {
      firstNames: ["Haruto", "Yuto", "Sota", "Yuki", "Haruki", "Riku", "Kaito", "Ren", "Minato", "Aoi", "Itsuki", "Asahi", "Hinata", "Takumi", "Daiki", "Ryota", "Kenta", "Shota", "Toma", "Koki", "Hayato", "Naoki", "Hiroto", "Yuma", "Kota", "Souta", "Tsubasa", "Akira", "Kenji", "Daisuke", "Hiroshi", "Makoto", "Takeru", "Shun", "Yuji", "Kazuki", "Ryo", "Taichi", "Issei", "Reo"],
      surnames: ["Sato", "Suzuki", "Takahashi", "Tanaka", "Watanabe", "Ito", "Yamamoto", "Nakamura", "Kobayashi", "Kato", "Yoshida", "Yamada", "Sasaki", "Yamaguchi", "Matsumoto", "Inoue", "Kimura", "Hayashi", "Shimizu", "Mori", "Abe", "Ikeda", "Hashimoto", "Ishikawa", "Nakajima"]
    },
    feminine: {
      firstNames: ["Yui", "Himari", "Hina", "Sakura", "Mei", "Aoi", "Rin", "Yuna", "Akari", "Mio", "Ichika", "Hana", "Koharu", "Saki", "Nanami", "Riko", "Ayaka", "Misaki", "Haruka", "Natsuki", "Miyu", "Yuka", "Rina", "Kaori", "Miku", "Nozomi", "Emi", "Airi", "Asuka", "Chihiro", "Ema", "Fumiko", "Hikari", "Kaede", "Kanna", "Mai", "Reina", "Sayuri", "Tomoko", "Yoko"],
      surnames: ["Sato", "Suzuki", "Takahashi", "Tanaka", "Watanabe", "Ito", "Yamamoto", "Nakamura", "Kobayashi", "Kato", "Yoshida", "Yamada", "Sasaki", "Yamaguchi", "Matsumoto", "Inoue", "Kimura", "Hayashi", "Shimizu", "Mori", "Abe", "Ikeda", "Hashimoto", "Ishikawa", "Nakajima"]
    },
  },
  "japanese-medieval": {
    masculine: {
      firstNames: ["Yoshimasa", "Yoshihiro", "Yoshinori", "Yoshitaka", "Yoshitada", "Yoshitsune", "Masamune", "Masanori", "Masayoshi", "Masatsura", "Nobunaga", "Nobutada", "Nobuyuki", "Nobumitsu", "Hideyoshi", "Hidetada", "Hidetora", "Tadayoshi", "Tadakatsu", "Takauji", "Takeda", "Taketoki", "Tomomori", "Tomonori", "Harumasa", "Harutaka", "Kiyomori", "Kiyohira", "Moritaka", "Mitsunari", "Muneshige", "Sanetomo", "Shigemori", "Sukemori", "Ujiyasu", "Ujisato", "Yukimura", "Yorimasa", "Yoritsune", "Kaneuji"],
      surnames: ["Minamoto", "Taira", "Fujiwara", "Tachibana", "Ashikaga", "Takeda", "Uesugi", "Hojo", "Tokugawa", "Oda", "Mori", "Shimazu", "Date", "Sanjo", "Konoe", "Kujo", "Ichijo", "Nijo", "Saionji", "Nanba", "Hosokawa", "Chosokabe", "Hattori", "Miyoshi", "Kuroda"]
    },
    feminine: {
      firstNames: ["Amachiyo", "Chiyo", "Chiyome", "Fuyu", "Hana", "Haru", "Hatsu", "Hisa", "Kame", "Kiku", "Kiyo", "Matsu", "Miyo", "Natsu", "Oichi", "Otsuya", "Saki", "Sawa", "Shizuka", "Suzu", "Tama", "Toki", "Tomoe", "Ume", "Yodo", "Yuki", "Ayame", "Ben", "Go", "Hoshi", "Ichi", "Katsu", "Koto", "Maki", "Mura", "Nao", "Oharu", "Raku", "Sayo", "Tora"],
      surnames: ["Minamoto", "Taira", "Fujiwara", "Tachibana", "Ashikaga", "Takeda", "Uesugi", "Hojo", "Tokugawa", "Oda", "Mori", "Shimazu", "Date", "Sanjo", "Konoe", "Kujo", "Ichijo", "Nijo", "Saionji", "Nanba", "Hosokawa", "Chosokabe", "Hattori", "Miyoshi", "Kuroda"]
    },
  },
};

export function getRandomGmNpcName(genre: GmNpcGenre, gender: GmNpcNameGender): string {
  const pack = NAME_PACKS[genre] || NAME_PACKS.fantasy;
  const options = pack[gender] || pack.masculine;
  const firstName = options.firstNames[Math.floor(Math.random() * options.firstNames.length)];
  const surname = options.surnames[Math.floor(Math.random() * options.surnames.length)];
  const isJapanese = genre === 'japanese-contemporary' || genre === 'japanese-medieval';
  return isJapanese ? `${surname} ${firstName}` : `${firstName} ${surname}`;
}
