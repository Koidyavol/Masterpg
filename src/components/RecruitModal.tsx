import { useState } from 'react';
import { Coins, Crown, Sparkles, Users, X, ChevronDown, ChevronUp, Star } from 'lucide-react';
import { CompanionSkillPath, NpcCommandMode, RecruitSnapshot } from '../game/types';
import { GACHA_CHARACTER_ROSTER, GACHA_RARITY_ORDER } from '../game/gachaRoster';
import { getCharacterInnateSkill } from '../game/innateSkills';
import { SkillTreeModal } from './SkillTreeModal';

interface RecruitModalProps {
  gold: number;
  companions: RecruitSnapshot[];
  maxCompanions: number;
  onRecruit: (count: 1 | 5) => RecruitSnapshot[];
  onSetCommand: (memberId: string, mode: NpcCommandMode) => void;
  onUnlockSkill: (memberId: string, path: CompanionSkillPath) => void;
  onClose: () => void;
}

const rarityStyles: Record<RecruitSnapshot['rarity'], { text: string; border: string; label: string }> = {
  Common: { text: 'text-slate-300', border: 'border-slate-500/50', label: 'Biasa' },
  Rare: { text: 'text-sky-300', border: 'border-sky-500/60', label: 'Langka' },
  Epic: { text: 'text-purple-300', border: 'border-purple-500/60', label: 'Epik' },
  Legendary: { text: 'text-amber-300', border: 'border-amber-400/80', label: 'Legendaris' },
};

export function RecruitModal({ gold, companions, maxCompanions, onRecruit, onSetCommand, onUnlockSkill, onClose }: RecruitModalProps) {
  const [lastPull, setLastPull] = useState<RecruitSnapshot[]>([]);
  const [message, setMessage] = useState('');
  const [showRoster, setShowRoster] = useState(false);
  const [skillMemberId, setSkillMemberId] = useState<string | null>(null);
  const skillMember = companions.find((member) => member.id === skillMemberId) ?? null;
  const freeSlots = Math.max(0, maxCompanions - companions.length);

  const pull = (count: 1 | 5) => {
    const result = onRecruit(count);
    if (result.length === 0) {
      setMessage(
        freeSlots < count
          ? 'Kapasitas pasukan tidak cukup untuk jumlah rekrut ini.'
          : 'Emas Tuan belum cukup untuk melakukan rekrutmen.'
      );
      setLastPull([]);
      return;
    }
    setMessage(`${result.length} petarung baru bergabung dengan pasukan!`);
    setLastPull(result);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#08060e]/85">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-[#111a14] border-2 border-[#9875aa] rounded-lg shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-[#4b3960] bg-[#130e1d]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[#44325e] border border-[#54745b] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#e4ccff]" />
            </div>
            <div>
              <h2 className="font-pixel text-base sm:text-lg text-[#f5efff]">Aula Rekrutmen</h2>
              <p className="text-xs text-[#b3a5c8]">Panggil petarung untuk memperkuat pasukan</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded bg-[#2a2039] border border-[#76608a] px-3 py-2 text-[#eddaff] text-xs font-mono-tabular font-semibold">
              <Coins className="w-4 h-4" /> {gold}
            </div>
            <button type="button" onClick={onClose} aria-label="Tutup" className="p-2 rounded bg-[#302443] hover:bg-[#48365d] border border-[#705889] text-[#e9dff5]">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-md bg-[#251d33] border border-[#604a78] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#a494ba]">Anggota Pasukan</div>
              <div className="mt-1 flex items-center gap-2 text-[#f5efff]">
                <Users className="w-4 h-4 text-[#c9b3f2]" />
                <span className="font-pixel text-lg">{companions.length}/{maxCompanions}</span>
              </div>
              <div className="mt-1 text-[11px] text-[#b3a5c8]">{freeSlots} slot masih tersedia</div>
            </div>
            <div className="rounded-md bg-[#251d33] border border-[#604a78] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#a494ba]">Peluang Rekrutmen</div>
              <div className="mt-1 text-xs text-[#dfd6ed] leading-relaxed">
                <span className="text-amber-300">Legendaris 3% (Kuroha 1%, Akari 1%)</span> · <span className="text-purple-300">Epik 11%</span>
                <br />
                <span className="text-sky-300">Langka 28%</span> · Biasa 58%
              </div>
            </div>
          </div>

          <div className="rounded-md border border-[#a33c4d] bg-gradient-to-r from-[#27151b] to-[#1a1526] p-3">
            <div className="flex items-center gap-3">
              <div
                className="w-14 h-14 shrink-0 rounded-md border border-[#d36a7d] pixelated"
                style={{ backgroundImage: "url('/assets/aistudio/kuroha_gacha_sheet.webp')", backgroundSize: '400% 400%', backgroundPosition: '0% 0%' }}
                role="img"
                aria-label="Potret Kuroha"
              />
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-[#f0a0ad]">Karakter Eksklusif Gacha · 1%</div>
                <div className="font-pixel text-sm text-[#fff0f2]">Kuroha — Ronin Legendaris</div>
                <div className="mt-1 text-[11px] text-[#cdb5bc]">Karakter unik. Hanya dapat direkrut satu kali dalam satu sesi permainan.</div>
              </div>
            </div>
          </div>

          <div className="rounded-md border border-[#8b455e] bg-gradient-to-r from-[#24151f] to-[#1a1526] p-3">
            <div className="flex items-center gap-3">
              <div
                className="w-14 h-14 shrink-0 rounded-md border border-[#d78b5f] pixelated"
                style={{ backgroundImage: "url('/assets/aistudio/akari_gacha_sheet.webp')", backgroundSize: '400% 400%', backgroundPosition: '0% 0%' }}
                role="img"
                aria-label="Potret Akari"
              />
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-[#e5a36f]">Karakter Eksklusif Gacha · 1%</div>
                <div className="font-pixel text-sm text-[#fff0e8]">Akari — Ronin Legendaris</div>
                <div className="mt-1 text-[11px] text-[#cdb5bc]">Karakter unik. Hanya dapat direkrut satu kali dalam satu sesi permainan.</div>
              </div>
            </div>
          </div>

          <div className="rounded-md border border-[#5b466f] bg-[#171222] overflow-hidden">
            <button type="button" onClick={() => setShowRoster((value) => !value)} className="w-full flex items-center justify-between gap-3 p-3 text-left hover:bg-[#241b32]">
              <div>
                <div className="font-pixel text-xs text-[#e9dff5]">Daftar Calon Recruit · {GACHA_CHARACTER_ROSTER.length} NPC</div>
                <div className="mt-1 text-[10px] text-[#a99bbd]">Nama, role, dan rarity sudah disiapkan. Sprite menyusul dari Tuan.</div>
              </div>
              {showRoster ? <ChevronUp className="w-4 h-4 text-[#d8cce8]" /> : <ChevronDown className="w-4 h-4 text-[#d8cce8]" />}
            </button>
            {showRoster && (
              <div className="px-3 pb-3 space-y-2">
                {GACHA_RARITY_ORDER.map((rarity) => {
                  const group = GACHA_CHARACTER_ROSTER.filter((character) => character.rarity === rarity);
                  const style = rarityStyles[rarity];
                  return (
                    <div key={rarity} className="rounded border border-[#383044] bg-[#120e1a] p-2">
                      <div className={`mb-2 text-[10px] font-bold ${style.text}`}>{style.label} · {group.length}</div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {group.map((character) => {
                          const innate = getCharacterInnateSkill(character.id, character.rarity, character.role);
                          return (
                            <div key={character.id} className="rounded border border-[#383044] bg-[#1b1724] p-2">
                              <div className="text-[11px] font-semibold text-[#f1eafa]">{character.name}</div>
                              <div className="mt-0.5 text-[9px] text-[#b3a5c8]">{character.role} · {character.epithet}</div>
                              <div className="mt-1 text-[9px] text-[#e9c989]">✦ {innate.name}</div>
                              <div className="mt-1 text-[8px] text-[#867a96]">ID sprite: {character.id}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-md border border-[#785c91] bg-gradient-to-br from-[#1d3024] to-[#1a1526] p-4">
            <div className="flex items-center gap-2 text-[#e4ccff]">
              <Crown className="w-4 h-4" />
              <span className="font-pixel text-sm">Kontrak Petualang</span>
            </div>
            <p className="mt-2 text-xs sm:text-sm text-[#d5cbe5] leading-relaxed">
              Gunakan emas hasil berburu monster untuk memanggil anggota baru. Setiap petarung punya level dan kemampuan berbeda. Mereka menjelajah sendiri, berburu slime, mengumpulkan hasil ke tas masing-masing, lalu kembali menyerahkannya saat tas penuh.
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button type="button" disabled={gold < 50 || freeSlots < 1} onClick={() => pull(1)} className="rounded-md py-3 px-2 bg-[#a36e22] hover:bg-[#c18b35] disabled:bg-[#303a32] disabled:text-[#897a9f] text-[#fff5d6] font-pixel text-xs shadow-[0_3px_0_#684516] disabled:shadow-none">
                Rekrut 1x
                <span className="block mt-1 font-mono-tabular text-[11px]">50 Emas</span>
              </button>
              <button type="button" disabled={gold < 225 || freeSlots < 5} onClick={() => pull(5)} className="rounded-md py-3 px-2 bg-[#6842a0] hover:bg-[#8055bb] disabled:bg-[#303a32] disabled:text-[#897a9f] text-white font-pixel text-xs shadow-[0_3px_0_#402764] disabled:shadow-none">
                Rekrut 5x
                <span className="block mt-1 font-mono-tabular text-[11px]">225 Emas</span>
              </button>
            </div>
            {message && <p className="mt-3 text-xs text-center text-[#e4ccff]">{message}</p>}
          </div>

          {lastPull.length > 0 && (
            <div className="rounded-md border border-[#5c4b29] bg-[#211d13] p-3">
              <div className="font-pixel text-xs text-[#e4ccff] mb-2">Petarung yang baru bergabung</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {lastPull.map((member) => {
                  const style = rarityStyles[member.rarity];
                  const innate = getCharacterInnateSkill(member.characterId, member.rarity, member.role);
                  return (
                    <div key={member.id} className={`rounded border bg-[#201a2b] p-3 ${style.border}`}>
                      <div className="flex items-center gap-2">
                        {member.spriteId && (
                          <div
                            className="w-12 h-12 shrink-0 rounded border border-[#d36a7d] pixelated"
                            style={{ backgroundImage: `url('/assets/aistudio/${member.spriteId === 'akari' ? 'akari_gacha_sheet.webp' : 'kuroha_gacha_sheet.webp'}')`, backgroundSize: '400% 400%', backgroundPosition: '0% 0%' }}
                            role="img"
                            aria-label={member.name}
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-semibold text-sm text-[#f5efff]">{member.name}</div>
                            <span className={`text-[10px] font-bold ${style.text}`}>{style.label}</span>
                          </div>
                          {member.spriteId && <div className="mt-0.5 text-[10px] text-[#f0a0ad]">Karakter eksklusif</div>}
                        </div>
                      </div>
                      <div className="mt-1 text-[11px] text-[#b3a5c8]">{member.role} · {member.weaponName}</div>
                      <div className="mt-2 rounded border border-[#70563a] bg-[#282015] p-2">
                        <div className="text-[10px] font-semibold text-[#f6d58e]">✦ Skill Bawaan: {innate.name}</div>
                        <div className="mt-1 text-[9px] leading-relaxed text-[#d7c6a7]">{innate.description}</div>
                        <div className="mt-1 text-[9px] text-[#a99a83]">{innate.trigger}</div>
                      </div>
                      <div className="mt-1 text-[10px] text-[#bda0ed]">{member.armorName} · {Math.round(member.armorLevel * 15)}% pertahanan</div>
                      <div className="mt-2 flex items-center justify-between text-[11px] font-mono-tabular text-[#dfd6ed]">
                        <span>HP {member.hp}/{member.maxHp}</span>
                        <span>DMG {member.weaponDamage}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-pixel text-xs text-[#e9dff5]">Pasukan Aktif</h3>
              <span className="text-[10px] text-[#a494ba]">Hana dan anggota rekrutan</span>
            </div>
            <div className="space-y-2">
              {companions.map((member, index) => {
                const style = rarityStyles[member.rarity];
                const innate = getCharacterInnateSkill(member.characterId, member.rarity, member.role);
                return (
                  <div key={member.id} className={`flex items-center gap-3 rounded-md border bg-[#241d32] p-3 ${style.border}`}>
                    {member.spriteId ? (
                      <div
                        className="w-12 h-12 shrink-0 rounded border border-[#d36a7d] pixelated"
                        style={{ backgroundImage: `url('/assets/aistudio/${member.spriteId === 'akari' ? 'akari_gacha_sheet.webp' : 'kuroha_gacha_sheet.webp'}')`, backgroundSize: '400% 400%', backgroundPosition: '0% 0%' }}
                        role="img"
                        aria-label={member.name}
                      />
                    ) : (
                      <div className="w-8 h-8 shrink-0 rounded bg-[#23372a] flex items-center justify-center text-[#b99be2] font-pixel text-xs">
                        {index === 0 ? 'H' : index}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-[#f5efff]">{member.name}</span>
                        <span className={`text-[10px] ${style.text}`}>{index === 0 ? 'Anggota awal' : style.label}</span>
                      </div>
                      <div className="text-[11px] text-[#b3a5c8]">{member.role} · {member.weaponName}</div>
                      <div className="text-[10px] text-[#bda0ed]">{member.armorName} · {Math.round(member.armorLevel * 15)}% pertahanan</div>
                      <div className="mt-1 rounded border border-[#66502f] bg-[#211b12] px-2 py-1.5">
                        <div className="text-[9px] font-semibold text-[#f3d18a]">✦ {innate.name}</div>
                        <div className="mt-0.5 text-[9px] leading-relaxed text-[#b9a98d]">{innate.description}</div>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full overflow-hidden bg-[#080e0a]">
                        <div className="h-full bg-[#a889da]" style={{ width: `${(member.hp / Math.max(1, member.maxHp)) * 100}%` }} />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#bda0ed] font-mono-tabular">
                        <span>Level {member.level}</span>
                        <span>{member.xp}/{member.xpToNext} EXP</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full overflow-hidden bg-[#080e0a]">
                        <div className="h-full bg-[#a78bfa]" style={{ width: `${Math.min(100, (member.xp / Math.max(1, member.xpToNext)) * 100)}%` }} />
                      </div>
                      <div className="mt-1.5 text-[10px] text-[#c2b6d4]">
                        Tas {member.gold + member.stones}/{member.inventoryCapacity} · {member.gold} Emas · {member.stones} Batu
                      </div>
                      <div className="mt-2 grid grid-cols-4 gap-1">
                        {([
                          ['autonomous', 'Mandiri'],
                          ['follow', 'Ikut'],
                          ['guard', 'Jaga'],
                          ['hunt', 'Berburu'],
                        ] as const).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => onSetCommand(member.id, mode)}
                            className={`rounded px-1 py-1.5 text-[9px] font-semibold border transition-colors ${member.commandMode === mode ? 'bg-[#b99be2] text-[#1a1425] border-[#d4b8f7]' : 'bg-[#302443] text-[#d8cce8] border-[#705889] hover:bg-[#48365d]'}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <button type="button" onClick={() => setSkillMemberId(member.id)} className="mt-2 w-full flex items-center justify-center gap-2 rounded border border-[#80609e] bg-[#342448] hover:bg-[#48305f] px-2 py-2 text-[10px] font-semibold text-[#f0e5ff]">
                        <Star className="w-3.5 h-3.5" />
                        Skill Tree · {member.skillPoints} Poin
                      </button>
                    </div>
                    <div className="text-right text-[10px] font-mono-tabular text-[#dfd6ed]">
                      <div>HP {member.hp}/{member.maxHp}</div>
                      <div>DMG {member.weaponDamage}</div>
                      <div className="text-[#e4ccff]">Slime {member.slimesDefeated}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-[#4b3960] bg-[#130e1d] flex items-center justify-between gap-3">
          <span className="text-[10px] text-[#9684ad]">Maksimal {maxCompanions} anggota termasuk Hana</span>
          <button type="button" onClick={onClose} className="px-5 py-2 rounded bg-[#b99be2] hover:bg-[#d4b8f7] text-[#1a1425] font-pixel text-xs shadow-[0_2px_0_#70568f]">
            Kembali ke Dunia
          </button>
        </div>
      </div>
      {skillMember && <SkillTreeModal member={skillMember} onUnlock={onUnlockSkill} onClose={() => setSkillMemberId(null)} />}
    </div>
  );
}
