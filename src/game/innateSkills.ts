import { RecruitRarity, RecruitRole } from './types';
export interface InnateSkillEffect {
  damageBonus?: number; damageReduction?: number; speedBonus?: number;
  criticalChance?: number; criticalMultiplier?: number; attackSpeedBonus?: number;
  lootBonusChance?: number; healOnKill?: number; maxHpBonus?: number;
}
export interface CharacterInnateSkill {
  name: string; rarity: RecruitRarity; role: RecruitRole;
  description: string; trigger: string; effect: InnateSkillEffect;
}
const skill=(rarity:RecruitRarity,role:RecruitRole,name:string,description:string,trigger:string,effect:InnateSkillEffect):CharacterInnateSkill=>({rarity,role,name,description,trigger,effect});

export const CHARACTER_INNATE_SKILLS:Record<string,CharacterInnateSkill>={
  kuroha:skill('Legendary','Ronin','Bulan Merah','Tebasan Kuroha punya peluang kritis tinggi dan damage luar biasa.','+24% damage; peluang kritis 22%, damage kritis 2,1x.',{damageBonus:.24,criticalChance:.22,criticalMultiplier:2.1}),
  akari:skill('Legendary','Ronin','Tirai Senja','Gerak Akari lincah, kuat, dan sulit ditembus.','+18% kecepatan, +18% damage, damage masuk -18%.',{speedBonus:.18,damageBonus:.18,damageReduction:.18}),
  isolde:skill('Legendary','Penjaga','Sumpah Benteng Fajar','Pertahanan sangat tinggi dengan pemulihan selepas menaklukkan monster.','Damage masuk -28%, HP maksimal +8; pulih 0,8 HP saat mengalahkan monster.',{damageReduction:.28,maxHpBonus:8,healOnKill:.8}),
  raiga:skill('Legendary','Ronin','Badai Seribu Bilah','Rangkaian serangan Raiga sangat cepat dan kuat.','+22% damage dan +24% kecepatan serangan.',{damageBonus:.22,attackSpeedBonus:.24}),
  seraphine:skill('Legendary','Pemburu','Bidikan Rasi Bintang','Pemburu elit dengan serangan kritis dan hasil buruan berlimpah.','Peluang kritis 28%, damage kritis 2,2x; peluang bonus emas 20%.',{criticalChance:.28,criticalMultiplier:2.2,lootBonusChance:.2}),
  valerian:skill('Legendary','Ksatria','Sumpah Mahkota','Keseimbangan kekuatan dan ketahanan untuk garis depan.','+20% damage, damage masuk -20%, HP maksimal +7.',{damageBonus:.2,damageReduction:.2,maxHpBonus:7}),
  mirei:skill('Epic','Pemburu','Jejak Senyap','Mirei bergerak cepat dan sering menemukan hasil tambahan.','+12% kecepatan; bonus emas 16%; peluang kritis 12%.',{speedBonus:.12,lootBonusChance:.16,criticalChance:.12,criticalMultiplier:1.65}),
  darius:skill('Epic','Ksatria','Tebasan Perisai','Darius mengubah ketahanan tubuhnya menjadi tekanan serangan.','+15% damage, damage masuk -13%, HP maksimal +4.',{damageBonus:.15,damageReduction:.13,maxHpBonus:4}),
  freya:skill('Epic','Penjaga','Akar Pelindung','Freya sangat tangguh dan pulih setelah pertempuran.','Damage masuk -17%, HP maksimal +5; pulih 0,45 HP saat mengalahkan monster.',{damageReduction:.17,maxHpBonus:5,healOnKill:.45}),
  kaien:skill('Epic','Ronin','Bara Berantai','Kaien mempercepat dan memperkuat rangkaian serangannya.','+17% damage dan +16% kecepatan serangan.',{damageBonus:.17,attackSpeedBonus:.16}),
  elowen:skill('Epic','Penjaga','Doa Hutan Tua','Elowen memulihkan diri sambil menahan tekanan lawan.','Damage masuk -15%, HP maksimal +3; pulih 0,55 HP saat mengalahkan monster.',{damageReduction:.15,maxHpBonus:3,healOnKill:.55}),
  nox:skill('Epic','Pemburu','Tanda Bulan Gelap','Nox mengincar titik lemah untuk serangan kritis kuat.','Peluang kritis 20%, damage kritis 1,85x; +8% damage.',{criticalChance:.2,criticalMultiplier:1.85,damageBonus:.08}),
  sylvi:skill('Epic','Pemburu','Angin Pembawa Hasil','Sylvi gesit menjelajah dan sering membawa hasil tambahan.','+17% kecepatan, bonus emas 18%, +8% damage.',{speedBonus:.17,lootBonusChance:.18,damageBonus:.08}),
  riku:skill('Epic','Ronin','Langkah Pengelana','Riku menjaga ritme serangan sambil terus mengejar target.','+15% damage dan +17% kecepatan serangan.',{damageBonus:.15,attackSpeedBonus:.17}),
  tessa:skill('Rare','Pemburu','Mata Lembah','Tessa lebih sering menemukan celah serangan kritis.','Peluang kritis 12%, damage kritis 1,55x; bonus emas 8%.',{criticalChance:.12,criticalMultiplier:1.55,lootBonusChance:.08}),
  bram:skill('Rare','Penjaga','Jaga Gerbang','Bram lebih tahan dan memiliki HP ekstra.','Damage masuk -12%, HP maksimal +3.',{damageReduction:.12,maxHpBonus:3}),
  yuna:skill('Rare','Ronin','Bilah Embun','Yuna mengutamakan serangan yang tepat dan cepat.','+10% damage dan peluang kritis 10%.',{damageBonus:.1,criticalChance:.1,criticalMultiplier:1.55}),
  eren:skill('Rare','Ksatria','Tekad Perbatasan','Eren menjaga ketahanan sambil memperkuat serangannya.','+10% damage dan HP maksimal +2.',{damageBonus:.1,maxHpBonus:2}),
  lune:skill('Rare','Pemburu','Pijar Bintang','Lune gesit saat menjelajah dan membidik titik lemah.','+10% kecepatan dan peluang kritis 11%.',{speedBonus:.1,criticalChance:.11,criticalMultiplier:1.55}),
  kaito:skill('Rare','Ronin','Arus Biru','Kaito menjaga tempo agar tak kehilangan momentum.','+12% kecepatan serangan dan +8% damage.',{attackSpeedBonus:.12,damageBonus:.08}),
  nalia:skill('Rare','Penjaga','Mata Air Tenang','Nalia memiliki pertahanan baik dan pemulihan selepas pertarungan.','Damage masuk -10%; pulih 0,3 HP saat mengalahkan monster; HP maksimal +2.',{damageReduction:.1,healOnKill:.3,maxHpBonus:2}),
  orin:skill('Rare','Ksatria','Sikap Penjaga','Orin menyeimbangkan serangan dan ketahanan.','+8% damage dan damage masuk -8%.',{damageBonus:.08,damageReduction:.08}),
  hana:skill('Common','Ksatria','Semangat Pemula','Hana menjaga keseimbangan serangan dan ketahanan.','+4% damage dan HP maksimal +1.',{damageBonus:.04,maxHpBonus:1}),
  mika:skill('Common','Pemburu','Naluri Pengumpul','Mika punya peluang kecil memperoleh emas tambahan.','Peluang bonus emas 7%.',{lootBonusChance:.07}),
  jiro:skill('Common','Ronin','Latihan Dojo','Jiro sedikit mempercepat tempo serangannya.','+6% kecepatan serangan dan +3% damage.',{attackSpeedBonus:.06,damageBonus:.03}),
  edda:skill('Common','Penjaga','Jaga Warga','Edda memiliki pertahanan dasar lebih baik.','Damage masuk -6% dan HP maksimal +1.',{damageReduction:.06,maxHpBonus:1}),
  finn:skill('Common','Ksatria','Keberanian Muda','Finn memperoleh sedikit tambahan kekuatan dan daya tahan.','+5% damage dan HP maksimal +1.',{damageBonus:.05,maxHpBonus:1}),
  niko:skill('Common','Pemburu','Pencari Peluang','Niko bergerak sedikit lebih cepat dan kadang mendapat bonus emas.','+5% kecepatan; peluang bonus emas 6%.',{speedBonus:.05,lootBonusChance:.06}),
  paya:skill('Common','Penjaga','Perawatan Kemah','Paya memulihkan sedikit tenaga selepas pertempuran.','Pulih 0,18 HP saat mengalahkan monster; damage masuk -3%.',{healOnKill:.18,damageReduction:.03}),
  lio:skill('Common','Ronin','Langkah Awal','Lio memiliki tempo serangan sedikit lebih cepat.','+7% kecepatan serangan.',{attackSpeedBonus:.07}),
  sumi:skill('Common','Ksatria','Disiplin Akademi','Latihan Sumi memberi perlindungan dan kekuatan dasar.','+4% damage dan damage masuk -3%.',{damageBonus:.04,damageReduction:.03}),
};
const FALLBACK:Record<RecruitRole,CharacterInnateSkill>={
  Ksatria:skill('Common','Ksatria','Disiplin Ksatria','Keseimbangan kekuatan dan ketahanan dasar.','+4% damage dan damage masuk -3%.',{damageBonus:.04,damageReduction:.03}),
  Ronin:skill('Common','Ronin','Langkah Ronin','Sedikit mempercepat tempo serangan.','+6% kecepatan serangan.',{attackSpeedBonus:.06}),
  Penjaga:skill('Common','Penjaga','Perisai Dasar','Memiliki pertahanan dasar tambahan.','Damage masuk -5%.',{damageReduction:.05}),
  Pemburu:skill('Common','Pemburu','Naluri Pemburu','Sedikit meningkatkan peluang serangan kritis.','Peluang kritis 5%.',{criticalChance:.05,criticalMultiplier:1.5}),
};
export function getCharacterInnateSkill(characterId:string|undefined,rarity:RecruitRarity,role:RecruitRole):CharacterInnateSkill{
 const custom=characterId?CHARACTER_INNATE_SKILLS[characterId]:undefined;
 if(custom)return custom;
 const fallback=FALLBACK[role],scale:Record<RecruitRarity,number>={Common:1,Rare:1.7,Epic:2.6,Legendary:3.8};
 return {...fallback,rarity,name:rarity==='Legendary'?'Warisan Agung':rarity==='Epic'?'Teknik Elit':rarity==='Rare'?'Teknik Terlatih':fallback.name,description:rarity==='Legendary'?'Teknik warisan sangat kuat sesuai role.':rarity==='Epic'?'Teknik elit yang lebih kuat dari Rare.':rarity==='Rare'?'Teknik terlatih yang lebih kuat dari Common.':fallback.description,effect:Object.fromEntries(Object.entries(fallback.effect).map(([key,value])=>[key,value*scale[rarity]])) as InnateSkillEffect};
}
