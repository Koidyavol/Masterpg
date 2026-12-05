import { Coins, Hammer, HeartPulse, Store, X } from 'lucide-react';
import {
  getWeaponTier,
  getArmorTier,
  ARMOR_TIERS,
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
  onUpgradeCompanionWeapon: (memberId: string) => void;
  onUpgradeCompanionArmor: (memberId: string) => void;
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
  onUpgradeCompanionWeapon,
  onUpgradeCompanionArmor,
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
    base: 'Markas Pasukan',
  };

  const subtitleMap: Record<FacilityType, string> = {
    hospital: 'Klinik Pemulihan Seluruh Pasukan',
    blacksmith: 'Bengkel Tempa & Upgrade Senjata Hana',
    item_shop: 'Beli Potion & Jual Drop Monster',
    base: 'Markas dan pusat logistik pasukan.',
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#08060e]/78">
      <div className="w-full max-w-xl bg-[#1a1526] border-2 border-[#8f70ab] rounded-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#48365d] bg-[#120e1a]">
          <div className="flex items-center gap-2.5">
            {facility === 'hospital' && (
              <HeartPulse className="w-5 h-5 text-[#f87171]" />
            )}
            {facility === 'blacksmith' && (
              <Hammer className="w-5 h-5 text-[#fb923c]" />
            )}
            {facility === 'item_shop' && (
              <Store className="w-5 h-5 text-[#a889da]" />
            )}
            <div>
              <h2 className="font-pixel text-lg text-[#f5efff]">
                {titleMap[facility]}
              </h2>
              <p className="text-xs text-[#b3a5c8]">{subtitleMap[facility]}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#2a2039] border border-[#76608a] text-[#eddaff] font-mono-tabular text-xs sm:text-sm font-semibold">
              <Coins className="w-4 h-4" />
              <span>{gold} Emas</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup fasilitas"
              className="p-2 rounded bg-[#302443] hover:bg-[#3a2c50] border border-[#705889] text-[#e9dff5] cursor-pointer"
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
                <div className="bg-[#120e1a] border border-[#48365d] rounded-md p-4">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-pixel text-[#c5a2f4]">
                      {npcStatus.name} (NPC)
                    </span>
                    <span className="font-mono-tabular text-[#d8cce8]">
                      {npcCondition}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#c2b6d4] font-mono-tabular mb-1">
                    <span>HP</span>
                    <span>
                      {npcStatus.hp}/{npcStatus.maxHp}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#0a0710] border border-[#4e3a62] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-[#d946ef] transition-[width] duration-150"
                      style={{
                        width: `${(npcStatus.hp / Math.max(1, npcStatus.maxHp)) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Player HP Card */}
                <div className="bg-[#120e1a] border border-[#48365d] rounded-md p-4">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-pixel text-[#e4ccff]">Penjelajah</span>
                    <span className="font-mono-tabular text-[#d8cce8]">
                      {playerHp < playerMaxHp ? 'Butuh Rawat' : 'Sehat Penuh'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#c2b6d4] font-mono-tabular mb-1">
                    <span>HP</span>
                    <span>
                      {playerHp}/{playerMaxHp}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#0a0710] border border-[#4b365d] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-[#ef4444] transition-[width] duration-150"
                      style={{
                        width: `${(playerHp / Math.max(1, playerMaxHp)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#c2b6d4] leading-relaxed">
                Perawatan di Rumah Sakit Eldoria gratis untuk seluruh pasukan. Anggota yang terluka akan dipulihkan sekaligus.
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={!anyoneHurt}
                  onClick={onHealHospital}
                  className={`flex-1 py-2.5 px-4 rounded font-pixel text-xs transition-colors whitespace-nowrap ${
                    anyoneHurt
                      ? 'bg-[#66498d] hover:bg-[#8665b4] text-[#f5efff] shadow-[0_3px_0_#392650] cursor-pointer'
                      : 'bg-[#241d32] text-[#7f7293] border border-[#28362c] cursor-not-allowed'
                  }`}
                >
                  {anyoneHurt
                    ? 'Pulihkan Seluruh Pasukan (Gratis)'
                    : 'Semua HP Sudah Penuh'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-4 rounded bg-[#35274b] hover:bg-[#3a2c50] border border-[#705889] text-[#e9dff5] font-pixel text-xs cursor-pointer whitespace-nowrap"
                >
                  Keluar (Esc)
                </button>
              </div>
            </>
          )}

          {facility === 'blacksmith' && (
            <>
              <p className="text-xs sm:text-sm text-[#c2b6d4] leading-relaxed">
                Setiap anggota memiliki senjata dan zirah sendiri. Upgrade satu per satu; efek zirah mengurangi damage yang diterima dan menambah HP maksimal.
              </p>
              <div className="space-y-3 max-h-[62vh] overflow-y-auto pr-1">
                {companions.map((member) => {
                  const weaponTier = getWeaponTier(member.weaponLevel);
                  const nextWeapon = member.weaponLevel < WEAPON_TIERS.length
                    ? getWeaponTier(member.weaponLevel + 1)
                    : null;
                  const armorTier = getArmorTier(member.armorLevel);
                  const nextArmor = member.armorLevel < ARMOR_TIERS.length - 1
                    ? getArmorTier(member.armorLevel + 1)
                    : null;
                  const canUpgradeWeapon = Boolean(nextWeapon && gold >= nextWeapon.goldCost && stoneQty >= nextWeapon.stoneCost);
                  const canUpgradeArmor = Boolean(nextArmor && gold >= nextArmor.goldCost && stoneQty >= nextArmor.stoneCost);

                  return (
                    <div key={member.id} className="rounded-md border border-[#5b466f] bg-[#120e1a] p-3 sm:p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm text-[#f5efff]">{member.name}</div>
                          <div className="text-[11px] text-[#b3a5c8]">{member.role} · Lv.{member.level} · HP {member.hp}/{member.maxHp}</div>
                        </div>
                        <span className="text-[10px] text-[#c9b3f2] text-right">{member.armorName}</span>
                      </div>
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="rounded border border-[#48365d] bg-[#1a1526] p-3">
                          <div className="text-[10px] uppercase tracking-wider text-[#a494ba]">Senjata</div>
                          <div className="mt-1 text-xs font-semibold text-[#eddaff]">Lv.{weaponTier.level} {member.weaponName}</div>
                          <div className="text-[11px] text-[#c2b6d4]">Damage {member.weaponDamage}</div>
                          {nextWeapon ? (
                            <>
                              <div className="mt-2 text-[10px] text-[#b3a5c8]">Berikutnya: {nextWeapon.name}</div>
                              <button type="button" disabled={!canUpgradeWeapon} onClick={() => member.id === 'npc_hana' ? onUpgradeWeapon() : onUpgradeCompanionWeapon(member.id)} className="mt-2 w-full rounded py-2 px-2 text-[10px] font-semibold bg-[#a36e22] hover:bg-[#c18b35] disabled:bg-[#30303a] disabled:text-[#897a9f] text-[#fff5d6]">
                                Upgrade · {nextWeapon.goldCost} Emas / {nextWeapon.stoneCost} Batu
                              </button>
                            </>
                          ) : <div className="mt-2 text-[10px] text-[#86efac]">Senjata maksimal</div>}
                        </div>
                        <div className="rounded border border-[#48365d] bg-[#1a1526] p-3">
                          <div className="text-[10px] uppercase tracking-wider text-[#a494ba]">Zirah</div>
                          <div className="mt-1 text-xs font-semibold text-[#eddaff]">Lv.{armorTier.level} {armorTier.name}</div>
                          <div className="text-[11px] text-[#c2b6d4]">Pertahanan {Math.round(armorTier.defense * 100)}% · Bonus HP +{armorTier.hpBonus}</div>
                          {nextArmor ? (
                            <>
                              <div className="mt-2 text-[10px] text-[#b3a5c8]">Berikutnya: {nextArmor.name}</div>
                              <button type="button" disabled={!canUpgradeArmor} onClick={() => onUpgradeCompanionArmor(member.id)} className="mt-2 w-full rounded py-2 px-2 text-[10px] font-semibold bg-[#66498d] hover:bg-[#8060aa] disabled:bg-[#30303a] disabled:text-[#897a9f] text-[#f5efff]">
                                Pasang · {nextArmor.goldCost} Emas / {nextArmor.stoneCost} Batu
                              </button>
                            </>
                          ) : <div className="mt-2 text-[10px] text-[#86efac]">Zirah maksimal</div>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <button type="button" onClick={onClose} className="w-full py-2.5 px-4 rounded bg-[#35274b] hover:bg-[#3a2c50] border border-[#705889] text-[#e9dff5] font-pixel text-xs">
                Keluar (Esc)
              </button>
            </>
          )}

          {facility === 'item_shop' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Buy Potions */}
                <div className="bg-[#120e1a] border border-[#48365d] rounded-md p-3.5 space-y-2.5">
                  <div className="text-xs font-pixel text-[#c9b3f2]">
                    Beli Potion
                  </div>
                  {SHOP_POTION_OFFERS.map((offer) => {
                    const owned =
                      offer.id === 'slime_potion' ? potionQty : greatPotionQty;
                    const canBuy = gold >= offer.price;
                    return (
                      <div
                        key={offer.id}
                        className="p-2.5 rounded bg-[#211a2e] border border-[#48365d] flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-pixel text-xs text-[#f5efff]">
                              {offer.name}
                            </div>
                            <div className="text-[11px] text-[#b3a5c8] font-mono-tabular mt-0.5">
                              {offer.healLabel} · Dimiliki: {owned}
                            </div>
                          </div>
                          <span className="text-xs font-mono-tabular font-semibold text-[#eddaff] shrink-0">
                            {offer.price} Emas
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyPotion(offer.id)}
                          className={`w-full py-1.5 px-3 rounded font-pixel text-[11px] transition-colors whitespace-nowrap ${
                            canBuy
                              ? 'bg-[#66498d] hover:bg-[#8665b4] text-[#f5efff] cursor-pointer'
                              : 'bg-[#241d32] text-[#7f7293] border border-[#28362c] cursor-not-allowed'
                          }`}
                        >
                          {canBuy ? 'Beli 1' : 'Emas Kurang'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Sell Monster Drops */}
                <div className="bg-[#120e1a] border border-[#48365d] rounded-md p-3.5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-pixel text-[#b99be2]">
                      Jual Drop Monster
                    </div>
                    <div className="mt-2.5 p-3 rounded bg-[#211a2e] border border-[#48365d]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-xs text-[#f5efff]">
                          Batu Slime
                        </span>
                        <span className="text-xs font-mono-tabular text-[#eddaff] font-semibold">
                          +{SLIME_STONE_SELL_PRICE} Emas / buah
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs text-[#b3a5c8] font-mono-tabular">
                        Stok di tas:{' '}
                        <span className="text-[#c9b3f2] font-semibold">
                          {stoneQty}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[#c2b6d4] leading-relaxed">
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
                          ? 'bg-[#b99be2] hover:bg-[#d4b8f7] text-[#1a1425] font-semibold cursor-pointer'
                          : 'bg-[#241d32] text-[#7f7293] border border-[#28362c] cursor-not-allowed'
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
                          ? 'bg-[#b4832c] hover:bg-[#c99535] text-[#f5efff] cursor-pointer'
                          : 'bg-[#241d32] text-[#7f7293] border border-[#28362c] cursor-not-allowed'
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
                  className="py-2.5 px-5 rounded bg-[#b99be2] hover:bg-[#d4b8f7] text-[#1a1425] font-pixel text-xs font-semibold shadow-[0_2px_0_#70568f] cursor-pointer whitespace-nowrap"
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
