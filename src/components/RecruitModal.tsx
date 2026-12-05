import { useState } from 'react';
import { Coins, Crown, Sparkles, Users, X } from 'lucide-react';
import { RecruitSnapshot } from '../game/types';

interface RecruitModalProps {
  gold: number;
  companions: RecruitSnapshot[];
  maxCompanions: number;
  onRecruit: (count: 1 | 5) => RecruitSnapshot[];
  onClose: () => void;
}

const rarityStyles: Record<RecruitSnapshot['rarity'], { text: string; border: string; label: string }> = {
  Common: { text: 'text-slate-300', border: 'border-slate-500/50', label: 'Biasa' },
  Rare: { text: 'text-sky-300', border: 'border-sky-500/60', label: 'Langka' },
  Epic: { text: 'text-purple-300', border: 'border-purple-500/60', label: 'Epik' },
  Legendary: { text: 'text-amber-300', border: 'border-amber-400/80', label: 'Legendaris' },
};

export function RecruitModal({ gold, companions, maxCompanions, onRecruit, onClose }: RecruitModalProps) {
  const [lastPull, setLastPull] = useState<RecruitSnapshot[]>([]);
  const [message, setMessage] = useState('');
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
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#050907]/85">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-[#111a14] border-2 border-[#526b56] rounded-lg shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-[#2b3b30] bg-[#0b120e]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[#24382b] border border-[#54745b] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#fbbf24]" />
            </div>
            <div>
              <h2 className="font-pixel text-base sm:text-lg text-[#f4f1e8]">Aula Rekrutmen</h2>
              <p className="text-xs text-[#9cb0a1]">Panggil petarung untuk memperkuat pasukan</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded bg-[#18241d] border border-[#5a4722] px-3 py-2 text-[#fde047] text-xs font-mono-tabular font-semibold">
              <Coins className="w-4 h-4" /> {gold}
            </div>
            <button type="button" onClick={onClose} aria-label="Tutup" className="p-2 rounded bg-[#1a2620] hover:bg-[#29382e] border border-[#3a4d3f] text-[#e7e2d3]">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-md bg-[#17241b] border border-[#304a38] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#8fa394]">Anggota Pasukan</div>
              <div className="mt-1 flex items-center gap-2 text-[#f4f1e8]">
                <Users className="w-4 h-4 text-[#6ee7b7]" />
                <span className="font-pixel text-lg">{companions.length}/{maxCompanions}</span>
              </div>
              <div className="mt-1 text-[11px] text-[#9cb0a1]">{freeSlots} slot masih tersedia</div>
            </div>
            <div className="rounded-md bg-[#17241b] border border-[#304a38] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#8fa394]">Peluang Rekrutmen</div>
              <div className="mt-1 text-xs text-[#cbd5ce] leading-relaxed">
                <span className="text-amber-300">Legendaris 3%</span> · <span className="text-purple-300">Epik 11%</span>
                <br />
                <span className="text-sky-300">Langka 28%</span> · Biasa 58%
              </div>
            </div>
          </div>

          <div className="rounded-md border border-[#425b48] bg-gradient-to-br from-[#1d3024] to-[#121b16] p-4">
            <div className="flex items-center gap-2 text-[#fbbf24]">
              <Crown className="w-4 h-4" />
              <span className="font-pixel text-sm">Kontrak Petualang</span>
            </div>
            <p className="mt-2 text-xs sm:text-sm text-[#c5d1c8] leading-relaxed">
              Gunakan emas hasil berburu monster untuk memanggil anggota baru. Setiap petarung punya level dan kemampuan berbeda. Mereka menjelajah sendiri, berburu slime, mengumpulkan hasil ke tas masing-masing, lalu kembali menyerahkannya saat tas penuh.
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button type="button" disabled={gold < 50 || freeSlots < 1} onClick={() => pull(1)} className="rounded-md py-3 px-2 bg-[#a36e22] hover:bg-[#c18b35] disabled:bg-[#303a32] disabled:text-[#77857a] text-[#fff5d6] font-pixel text-xs shadow-[0_3px_0_#684516] disabled:shadow-none">
                Rekrut 1x
                <span className="block mt-1 font-mono-tabular text-[11px]">50 Emas</span>
              </button>
              <button type="button" disabled={gold < 225 || freeSlots < 5} onClick={() => pull(5)} className="rounded-md py-3 px-2 bg-[#6842a0] hover:bg-[#8055bb] disabled:bg-[#303a32] disabled:text-[#77857a] text-white font-pixel text-xs shadow-[0_3px_0_#402764] disabled:shadow-none">
                Rekrut 5x
                <span className="block mt-1 font-mono-tabular text-[11px]">225 Emas</span>
              </button>
            </div>
            {message && <p className="mt-3 text-xs text-center text-[#fbbf24]">{message}</p>}
          </div>

          {lastPull.length > 0 && (
            <div className="rounded-md border border-[#5c4b29] bg-[#211d13] p-3">
              <div className="font-pixel text-xs text-[#fbbf24] mb-2">Petarung yang baru bergabung</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {lastPull.map((member) => {
                  const style = rarityStyles[member.rarity];
                  return (
                    <div key={member.id} className={`rounded border bg-[#141b15] p-3 ${style.border}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-semibold text-sm text-[#f4f1e8]">{member.name}</div>
                        <span className={`text-[10px] font-bold ${style.text}`}>{style.label}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-[#9cb0a1]">{member.role} · {member.weaponName}</div>
                      <div className="mt-2 flex items-center justify-between text-[11px] font-mono-tabular text-[#cbd5ce]">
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
              <h3 className="font-pixel text-xs text-[#e7e2d3]">Pasukan Aktif</h3>
              <span className="text-[10px] text-[#8fa394]">Hana dan anggota rekrutan</span>
            </div>
            <div className="space-y-2">
              {companions.map((member, index) => {
                const style = rarityStyles[member.rarity];
                return (
                  <div key={member.id} className={`flex items-center gap-3 rounded-md border bg-[#17221b] p-3 ${style.border}`}>
                    <div className="w-8 h-8 shrink-0 rounded bg-[#23372a] flex items-center justify-center text-[#d4a74a] font-pixel text-xs">
                      {index === 0 ? 'H' : index}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-[#f4f1e8]">{member.name}</span>
                        <span className={`text-[10px] ${style.text}`}>{index === 0 ? 'Anggota awal' : style.label}</span>
                      </div>
                      <div className="text-[11px] text-[#9cb0a1]">{member.role} · {member.weaponName}</div>
                      <div className="mt-1.5 h-1.5 rounded-full overflow-hidden bg-[#080e0a]">
                        <div className="h-full bg-[#34d399]" style={{ width: `${(member.hp / Math.max(1, member.maxHp)) * 100}%` }} />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#c4b5fd] font-mono-tabular">
                        <span>Level {member.level}</span>
                        <span>{member.xp}/{member.xpToNext} EXP</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full overflow-hidden bg-[#080e0a]">
                        <div className="h-full bg-[#a78bfa]" style={{ width: `${Math.min(100, (member.xp / Math.max(1, member.xpToNext)) * 100)}%` }} />
                      </div>
                      <div className="mt-1.5 text-[10px] text-[#b5c2b8]">
                        Tas {member.gold + member.stones}/{member.inventoryCapacity} · {member.gold} Emas · {member.stones} Batu
                      </div>
                    </div>
                    <div className="text-right text-[10px] font-mono-tabular text-[#cbd5ce]">
                      <div>HP {member.hp}/{member.maxHp}</div>
                      <div>DMG {member.weaponDamage}</div>
                      <div className="text-[#fbbf24]">Slime {member.slimesDefeated}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-[#2b3b30] bg-[#0b120e] flex items-center justify-between gap-3">
          <span className="text-[10px] text-[#819487]">Maksimal 6 anggota termasuk Hana</span>
          <button type="button" onClick={onClose} className="px-5 py-2 rounded bg-[#d4a74a] hover:bg-[#e3b85b] text-[#141c17] font-pixel text-xs shadow-[0_2px_0_#7d5b18]">
            Kembali ke Dunia
          </button>
        </div>
      </div>
    </div>
  );
}
