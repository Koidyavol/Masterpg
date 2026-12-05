import { Coins, HeartPulse, PackageOpen, Shield, Users, Warehouse, X } from 'lucide-react';

interface BaseModalProps {
  gold: number;
  stones: number;
  baseLevel: number;
  baseStorageGold: number;
  baseStorageStones: number;
  baseUpgradeGoldCost: number;
  baseUpgradeStoneCost: number;
  memberCount: number;
  maxCompanions: number;
  onDeposit: () => void;
  onWithdraw: () => void;
  onUpgrade: () => void;
  onRest: () => void;
  onClose: () => void;
}

export function BaseModal({
  gold,
  stones,
  baseLevel,
  baseStorageGold,
  baseStorageStones,
  baseUpgradeGoldCost,
  baseUpgradeStoneCost,
  memberCount,
  maxCompanions,
  onDeposit,
  onWithdraw,
  onUpgrade,
  onRest,
  onClose,
}: BaseModalProps) {
  const isMaxLevel = baseLevel >= 3;
  const canUpgrade =
    !isMaxLevel &&
    baseStorageGold >= baseUpgradeGoldCost &&
    baseStorageStones >= baseUpgradeStoneCost;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#08060e]/85">
      <div className="w-full max-w-xl max-h-[92vh] flex flex-col bg-[#1a1526] border-2 border-[#8f70ab] rounded-lg shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-[#48365d] bg-[#120e1a]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[#302443] border border-[#705889] flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#d4b8f7]" />
            </div>
            <div>
              <h2 className="font-pixel text-base sm:text-lg text-[#f5efff]">Markas Pasukan</h2>
              <p className="text-xs text-[#b3a5c8]">Perkemahan Bukit · Level {baseLevel}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup markas" className="p-2 rounded bg-[#302443] hover:bg-[#48365d] border border-[#705889] text-[#e9dff5]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-md bg-[#120e1a] border border-[#48365d] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#a494ba]">Kapasitas Pasukan</div>
              <div className="mt-1 flex items-center gap-2 text-[#f5efff]">
                <Users className="w-4 h-4 text-[#c9b3f2]" />
                <span className="font-pixel text-lg">{memberCount}/{maxCompanions}</span>
              </div>
              <p className="mt-1 text-[11px] text-[#b3a5c8]">Level markas menentukan jumlah anggota maksimal.</p>
            </div>
            <div className="rounded-md bg-[#120e1a] border border-[#48365d] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#a494ba]">Sumber Daya di Gudang</div>
              <div className="mt-1 flex items-center gap-2 text-[#f5efff] text-sm font-mono-tabular">
                <Warehouse className="w-4 h-4 text-[#c9b3f2]" />
                {baseStorageGold} Emas
              </div>
              <div className="mt-1 text-xs text-[#b3a5c8]">{baseStorageStones} Batu Slime</div>
            </div>
          </div>

          <section className="rounded-md border border-[#705889] bg-gradient-to-br from-[#302443] to-[#1a1526] p-4">
            <div className="flex items-center gap-2 text-[#e4ccff]">
              <Warehouse className="w-4 h-4" />
              <span className="font-pixel text-sm">Gudang Persediaan</span>
            </div>
            <p className="mt-2 text-xs text-[#d5cbe5] leading-relaxed">
              Simpan seluruh emas dan Batu Slime yang sedang dibawa. Persediaan gudang dipakai untuk meningkatkan markas.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] font-mono-tabular">
              <div className="rounded bg-[#120e1a] border border-[#48365d] p-2 text-[#eddaff]">
                Dibawa: {gold} Emas · {stones} Batu
              </div>
              <div className="rounded bg-[#120e1a] border border-[#48365d] p-2 text-[#eddaff]">
                Gudang: {baseStorageGold} Emas · {baseStorageStones} Batu
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" disabled={gold <= 0 && stones <= 0} onClick={onDeposit} className="rounded py-2.5 px-2 bg-[#66498d] hover:bg-[#8060aa] disabled:bg-[#241d32] disabled:text-[#786b8a] text-[#f5efff] text-xs font-semibold">
                <PackageOpen className="inline w-3.5 h-3.5 mr-1" /> Simpan Semua
              </button>
              <button type="button" disabled={baseStorageGold <= 0 && baseStorageStones <= 0} onClick={onWithdraw} className="rounded py-2.5 px-2 bg-[#35274b] hover:bg-[#48365d] disabled:bg-[#241d32] disabled:text-[#786b8a] text-[#f5efff] text-xs font-semibold">
                Ambil Semua
              </button>
            </div>
          </section>

          <section className="rounded-md border border-[#5c4b29] bg-[#211d13] p-4">
            <div className="flex items-center gap-2 text-[#fcd78b]">
              <Shield className="w-4 h-4" />
              <span className="font-pixel text-sm">Perluas Markas</span>
            </div>
            {isMaxLevel ? (
              <p className="mt-2 text-xs text-[#e7d4a6]">Markas sudah mencapai level maksimal. Kapasitas pasukan saat ini 10 anggota.</p>
            ) : (
              <>
                <p className="mt-2 text-xs text-[#d5cbe5]">
                  Level berikutnya: {baseLevel + 1}. Kapasitas pasukan bertambah dari {maxCompanions} menjadi {maxCompanions + 2} anggota.
                </p>
                <div className="mt-3 flex items-center justify-between text-xs font-mono-tabular">
                  <span className="text-[#c2b6d4]">Biaya peningkatan</span>
                  <span className={canUpgrade ? 'text-[#fcd78b]' : 'text-[#f87171]'}>
                    {baseUpgradeGoldCost} Emas + {baseUpgradeStoneCost} Batu
                  </span>
                </div>
                <button type="button" disabled={!canUpgrade} onClick={onUpgrade} className="mt-3 w-full rounded py-3 px-3 bg-[#a36e22] hover:bg-[#c18b35] disabled:bg-[#30303a] disabled:text-[#897a9f] text-[#fff5d6] font-pixel text-xs">
                  Tingkatkan Markas
                </button>
              </>
            )}
          </section>

          <section className="rounded-md border border-[#48365d] bg-[#120e1a] p-4">
            <div className="flex items-center gap-2 text-[#c9b3f2]">
              <HeartPulse className="w-4 h-4" />
              <span className="font-pixel text-sm">Istirahat Bersama</span>
            </div>
            <p className="mt-2 text-xs text-[#c2b6d4]">
              Pulihkan HP penjelajah, Hana, dan seluruh anggota pasukan sebelum kembali menjelajah.
            </p>
            <button type="button" onClick={onRest} className="mt-3 w-full rounded py-2.5 px-3 bg-[#66498d] hover:bg-[#8060aa] text-[#f5efff] font-pixel text-xs">
              Pulihkan Seluruh Pasukan
            </button>
          </section>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-[#48365d] bg-[#120e1a] flex justify-end">
          <button type="button" onClick={onClose} className="px-5 py-2 rounded bg-[#b99be2] hover:bg-[#d4b8f7] text-[#1a1425] font-pixel text-xs">
            Kembali ke Dunia
          </button>
        </div>
      </div>
    </div>
  );
}
