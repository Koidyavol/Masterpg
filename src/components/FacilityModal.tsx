import { Coins, Hammer, HeartPulse, Store, X } from 'lucide-react';
import {
  getWeaponTier,
  SHOP_POTION_OFFERS,
  SLIME_STONE_SELL_PRICE,
  WEAPON_TIERS,
} from '../game/facilities';
import { FacilityType, HudSnapshot, InventoryItem, RecruitSnapshot } from '../game/types';

interface FacilityModalProps {
  facility: FacilityType;
  gold: number;
  playerHp: number;
  playerMaxHp: number;
  npcStatus: HudSnapshot['npcStatus'];
  companions: RecruitSnapshot[];
  inventory: InventoryItem[];
  onHealHospital: () => void;
  onUpgradeWeapon: () => void;
  onBuyPotion: (id: 'slime_potion' | 'great_potion') => void;
  onSellSlimeStone: (qty: number) => void;
  onClose: () => void;
}

export function FacilityModal({
  facility,
  gold,
  playerHp,
  playerMaxHp,
  npcStatus,
  companions,
  inventory,
  onHealHospital,
  onUpgradeWeapon,
  onBuyPotion,
  onSellSlimeStone,
  onClose,
}: FacilityModalProps) {
  const stoneQty = inventory.find((i) => i.id === 'slime_stone')?.quantity ?? 0;
  const potionQty = inventory.find((i) => i.id === 'slime_potion')?.quantity ?? 0;
  const greatPotionQty =
    inventory.find((i) => i.id === 'great_potion')?.quantity ?? 0;

  const titleMap: Record<FacilityType, string> = {
    hospital: 'Rumah Sakit Eldoria',
    blacksmith: 'Blacksmith Eldoria',
    item_shop: 'Toko Item Eldoria',
  };

  const subtitleMap: Record<FacilityType, string> = {
    hospital: 'Klinik Pemulihan Seluruh Pasukan',
    blacksmith: 'Bengkel Tempa & Upgrade Senjata Hana',
    item_shop: 'Beli Potion & Jual Drop Monster',
  };

  const currentTier = getWeaponTier(npcStatus.weaponLevel);
  const nextTier =
    npcStatus.weaponLevel < WEAPON_TIERS.length
      ? getWeaponTier(npcStatus.weaponLevel + 1)
      : null;

  const canAffordUpgrade =
    nextTier !== null &&
    gold >= nextTier.goldCost &&
    stoneQty >= nextTier.stoneCost;

  const anyoneHurt =
    npcStatus.hp < npcStatus.maxHp ||
    playerHp < playerMaxHp ||
    companions.some((member) => member.hp < member.maxHp);

  const npcCondition =
    npcStatus.hp <= 2
      ? 'Kritis'
      : npcStatus.hp < npcStatus.maxHp
      ? 'Luka Ringan'
      : 'Sehat Penuh';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070c09]/78">
      <div className="w-full max-w-xl bg-[#121b16] border-2 border-[#4d6152] rounded-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#29382e] bg-[#0e1511]">
          <div className="flex items-center gap-2.5">
            {facility === 'hospital' && (
              <HeartPulse className="w-5 h-5 text-[#f87171]" />
            )}
            {facility === 'blacksmith' && (
              <Hammer className="w-5 h-5 text-[#fb923c]" />
            )}
            {facility === 'item_shop' && (
              <Store className="w-5 h-5 text-[#34d399]" />
            )}
            <div>
              <h2 className="font-pixel text-lg text-[#f4f1e8]">
                {titleMap[facility]}
              </h2>
              <p className="text-xs text-[#9cb0a1]">{subtitleMap[facility]}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#18241d] border border-[#5a4722] text-[#fde047] font-mono-tabular text-xs sm:text-sm font-semibold">
              <Coins className="w-4 h-4" />
              <span>{gold} Emas</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup fasilitas"
              className="p-2 rounded bg-[#1a2620] hover:bg-[#24342b] border border-[#3a4d3f] text-[#e7e2d3] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {facility === 'hospital' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Hana HP Card */}
                <div className="bg-[#0e1511] border border-[#29382e] rounded-md p-4">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-pixel text-[#e879f9]">
                      {npcStatus.name} (NPC)
                    </span>
                    <span className="font-mono-tabular text-[#d8d2bf]">
                      {npcCondition}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#b5c2b8] font-mono-tabular mb-1">
                    <span>HP</span>
                    <span>
                      {npcStatus.hp}/{npcStatus.maxHp}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#090e0b] border border-[#3a283f] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-[#d946ef] transition-[width] duration-150"
                      style={{
                        width: `${(npcStatus.hp / Math.max(1, npcStatus.maxHp)) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Player HP Card */}
                <div className="bg-[#0e1511] border border-[#29382e] rounded-md p-4">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-pixel text-[#fbbf24]">Penjelajah</span>
                    <span className="font-mono-tabular text-[#d8d2bf]">
                      {playerHp < playerMaxHp ? 'Butuh Rawat' : 'Sehat Penuh'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#b5c2b8] font-mono-tabular mb-1">
                    <span>HP</span>
                    <span>
                      {playerHp}/{playerMaxHp}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#090e0b] border border-[#3d2d2d] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-[#ef4444] transition-[width] duration-150"
                      style={{
                        width: `${(playerHp / Math.max(1, playerMaxHp)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#b5c2b8] leading-relaxed">
                Perawatan di Rumah Sakit Eldoria gratis untuk seluruh pasukan. Anggota yang terluka akan dipulihkan sekaligus.
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={!anyoneHurt}
                  onClick={onHealHospital}
                  className={`flex-1 py-2.5 px-4 rounded font-pixel text-xs transition-colors whitespace-nowrap ${
                    anyoneHurt
                      ? 'bg-[#2a7b58] hover:bg-[#34946b] text-[#f4f1e8] shadow-[0_3px_0_#14422e] cursor-pointer'
                      : 'bg-[#17221b] text-[#66786b] border border-[#28362c] cursor-not-allowed'
                  }`}
                >
                  {anyoneHurt
                    ? 'Pulihkan Seluruh Pasukan (Gratis)'
                    : 'Semua HP Sudah Penuh'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-4 rounded bg-[#1b2720] hover:bg-[#24342b] border border-[#3a4d3f] text-[#e7e2d3] font-pixel text-xs cursor-pointer whitespace-nowrap"
                >
                  Keluar (Esc)
                </button>
              </div>
            </>
          )}

          {facility === 'blacksmith' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Current Weapon */}
                <div className="bg-[#0e1511] border border-[#29382e] rounded-md p-4">
                  <div className="text-[11px] text-[#9cb0a1] font-mono-tabular">
                    Senjata Saat Ini
                  </div>
                  <div className="mt-1 font-pixel text-sm text-[#f4f1e8]">
                    Lv.{currentTier.level} {currentTier.name}
                  </div>
                  <div className="mt-1.5 text-xs text-[#e879f9] font-mono-tabular">
                    Damage: {currentTier.damage} per tebasan
                  </div>
                  <p className="mt-2 text-xs text-[#b5c2b8] leading-relaxed">
                    {currentTier.description}
                  </p>
                </div>

                {/* Next Upgrade Preview */}
                <div className="bg-[#0e1511] border border-[#4f3d24] rounded-md p-4">
                  {nextTier ? (
                    <>
                      <div className="text-[11px] text-[#fb923c] font-mono-tabular">
                        Upgrade Berikutnya
                      </div>
                      <div className="mt-1 font-pixel text-sm text-[#fde047]">
                        Lv.{nextTier.level} {nextTier.name}
                      </div>
                      <div className="mt-1.5 text-xs text-[#6ee7b7] font-mono-tabular">
                        Damage: {currentTier.damage} → {nextTier.damage}
                      </div>
                      <div className="mt-3 space-y-1 text-xs font-mono-tabular">
                        <div className="flex justify-between">
                          <span className="text-[#b5c2b8]">Biaya Emas:</span>
                          <span
                            className={
                              gold >= nextTier.goldCost
                                ? 'text-[#fde047]'
                                : 'text-[#f87171]'
                            }
                          >
                            {gold}/{nextTier.goldCost} Emas
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#b5c2b8]">Batu Slime:</span>
                          <span
                            className={
                              stoneQty >= nextTier.stoneCost
                                ? 'text-[#6ee7b7]'
                                : 'text-[#f87171]'
                            }
                          >
                            {stoneQty}/{nextTier.stoneCost} Batu
                          </span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="h-full flex flex-col justify-center">
                      <div className="font-pixel text-sm text-[#fde047]">
                        Level Maksimal
                      </div>
                      <p className="mt-1.5 text-xs text-[#b5c2b8] leading-relaxed">
                        Hana sudah memegang Pedang Legenda Eldoria dengan kekuatan
                        tempa tertinggi!
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                {nextTier ? (
                  <button
                    type="button"
                    disabled={!canAffordUpgrade}
                    onClick={onUpgradeWeapon}
                    className={`flex-1 py-2.5 px-4 rounded font-pixel text-xs transition-colors whitespace-nowrap ${
                      canAffordUpgrade
                        ? 'bg-[#d97706] hover:bg-[#ea8c1a] text-[#141c17] font-semibold shadow-[0_3px_0_#78350f] cursor-pointer'
                        : 'bg-[#17221b] text-[#66786b] border border-[#28362c] cursor-not-allowed'
                    }`}
                  >
                    Tempa & Upgrade Senjata
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-4 rounded bg-[#1b2720] hover:bg-[#24342b] border border-[#3a4d3f] text-[#e7e2d3] font-pixel text-xs cursor-pointer whitespace-nowrap"
                >
                  Keluar (Esc)
                </button>
              </div>
            </>
          )}

          {facility === 'item_shop' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Buy Potions */}
                <div className="bg-[#0e1511] border border-[#29382e] rounded-md p-3.5 space-y-2.5">
                  <div className="text-xs font-pixel text-[#6ee7b7]">
                    Beli Potion
                  </div>
                  {SHOP_POTION_OFFERS.map((offer) => {
                    const owned =
                      offer.id === 'slime_potion' ? potionQty : greatPotionQty;
                    const canBuy = gold >= offer.price;
                    return (
                      <div
                        key={offer.id}
                        className="p-2.5 rounded bg-[#141e18] border border-[#29382e] flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-pixel text-xs text-[#f4f1e8]">
                              {offer.name}
                            </div>
                            <div className="text-[11px] text-[#9cb0a1] font-mono-tabular mt-0.5">
                              {offer.healLabel} · Dimiliki: {owned}
                            </div>
                          </div>
                          <span className="text-xs font-mono-tabular font-semibold text-[#fde047] shrink-0">
                            {offer.price} Emas
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyPotion(offer.id)}
                          className={`w-full py-1.5 px-3 rounded font-pixel text-[11px] transition-colors whitespace-nowrap ${
                            canBuy
                              ? 'bg-[#2a7b58] hover:bg-[#34946b] text-[#f4f1e8] cursor-pointer'
                              : 'bg-[#17221b] text-[#66786b] border border-[#28362c] cursor-not-allowed'
                          }`}
                        >
                          {canBuy ? 'Beli 1' : 'Emas Kurang'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Sell Monster Drops */}
                <div className="bg-[#0e1511] border border-[#29382e] rounded-md p-3.5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-pixel text-[#d4a74a]">
                      Jual Drop Monster
                    </div>
                    <div className="mt-2.5 p-3 rounded bg-[#141e18] border border-[#29382e]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-xs text-[#f4f1e8]">
                          Batu Slime
                        </span>
                        <span className="text-xs font-mono-tabular text-[#fde047] font-semibold">
                          +{SLIME_STONE_SELL_PRICE} Emas / buah
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs text-[#9cb0a1] font-mono-tabular">
                        Stok di tas:{' '}
                        <span className="text-[#6ee7b7] font-semibold">
                          {stoneQty}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[#b5c2b8] leading-relaxed">
                        Jual Batu Slime hasil buruan untuk mendapatkan Emas tambahan.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={stoneQty < 1}
                      onClick={() => onSellSlimeStone(1)}
                      className={`py-2 px-2 rounded font-pixel text-[11px] transition-colors whitespace-nowrap ${
                        stoneQty >= 1
                          ? 'bg-[#d4a74a] hover:bg-[#e3b85b] text-[#141c17] font-semibold cursor-pointer'
                          : 'bg-[#17221b] text-[#66786b] border border-[#28362c] cursor-not-allowed'
                      }`}
                    >
                      Jual 1 (+{SLIME_STONE_SELL_PRICE})
                    </button>
                    <button
                      type="button"
                      disabled={stoneQty < 1}
                      onClick={() => onSellSlimeStone(stoneQty)}
                      className={`py-2 px-2 rounded font-pixel text-[11px] transition-colors whitespace-nowrap ${
                        stoneQty >= 1
                          ? 'bg-[#b4832c] hover:bg-[#c99535] text-[#f4f1e8] cursor-pointer'
                          : 'bg-[#17221b] text-[#66786b] border border-[#28362c] cursor-not-allowed'
                      }`}
                    >
                      Jual Semua
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-5 rounded bg-[#d4a74a] hover:bg-[#e3b85b] text-[#141c17] font-pixel text-xs font-semibold shadow-[0_2px_0_#7d5b18] cursor-pointer whitespace-nowrap"
                >
                  Tutup Toko (Esc)
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
