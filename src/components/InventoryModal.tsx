import { useEffect, useState } from 'react';
import { Backpack, X } from 'lucide-react';
import { InventoryItem, InventoryItemId } from '../game/types';

interface InventoryModalProps {
  gold: number;
  hp: number;
  maxHp: number;
  npcHp: number;
  npcMaxHp: number;
  inventory: InventoryItem[];
  onCraftPotion: () => void;
  onUseItem: (itemId: InventoryItemId, target: 'player' | 'npc') => void;
  onClose: () => void;
}

const TOTAL_SLOTS = 12;

function ItemPixelIcon({ id, size = 36 }: { id: InventoryItemId; size?: number }) {
  if (id === 'slime_stone') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="6" y="2" width="4" height="1" fill="#064e3b" />
        <rect x="4" y="3" width="8" height="1" fill="#064e3b" />
        <rect x="3" y="4" width="10" height="7" fill="#064e3b" />
        <rect x="4" y="11" width="8" height="2" fill="#064e3b" />
        <rect x="6" y="13" width="4" height="1" fill="#064e3b" />

        <rect x="6" y="3" width="4" height="10" fill="#10b981" />
        <rect x="4" y="4" width="8" height="7" fill="#10b981" />
        <rect x="5" y="4" width="3" height="6" fill="#34d399" />
        <rect x="5" y="5" width="2" height="3" fill="#a7f3d0" />
        <rect x="6" y="5" width="1" height="2" fill="#ecfdf5" />
        <rect x="9" y="8" width="2" height="3" fill="#059669" />
      </svg>
    );
  }

  if (id === 'great_potion') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="6" y="2" width="4" height="2" fill="#d97706" />
        <rect x="5" y="4" width="6" height="1" fill="#fde047" />
        <rect x="6" y="5" width="4" height="2" fill="#94a3b8" />
        <rect x="4" y="7" width="8" height="6" fill="#1e293b" />
        <rect x="5" y="8" width="6" height="4" fill="#ef4444" />
        <rect x="5" y="8" width="2" height="3" fill="#fca5a5" />
        <rect x="6" y="9" width="1" height="1" fill="#fef2f2" />
        <rect x="5" y="13" width="6" height="1" fill="#334155" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="6" y="2" width="4" height="2" fill="#a16207" />
      <rect x="5" y="4" width="6" height="1" fill="#cbd5e1" />
      <rect x="6" y="5" width="4" height="2" fill="#94a3b8" />
      <rect x="4" y="7" width="8" height="6" fill="#1e293b" />
      <rect x="5" y="8" width="6" height="4" fill="#10b981" />
      <rect x="5" y="8" width="2" height="3" fill="#6ee7b7" />
      <rect x="6" y="9" width="1" height="1" fill="#ecfdf5" />
      <rect x="5" y="13" width="6" height="1" fill="#334155" />
    </svg>
  );
}

function GoldCoinIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="5" y="2" width="6" height="12" fill="#78350f" />
      <rect x="3" y="4" width="10" height="8" fill="#78350f" />
      <rect x="5" y="3" width="6" height="10" fill="#f59e0b" />
      <rect x="4" y="4" width="8" height="8" fill="#f59e0b" />
      <rect x="5" y="4" width="5" height="7" fill="#fde047" />
      <rect x="7" y="5" width="2" height="5" fill="#fef9c3" />
    </svg>
  );
}

export function InventoryModal({
  gold,
  hp,
  maxHp,
  npcHp,
  npcMaxHp,
  inventory,
  onCraftPotion,
  onUseItem,
  onClose,
}: InventoryModalProps) {
  const [selectedId, setSelectedId] = useState<InventoryItemId | null>(
    inventory[0]?.id ?? null
  );

  useEffect(() => {
    if (inventory.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !inventory.some((item) => item.id === selectedId)) {
      setSelectedId(inventory[0].id);
    }
  }, [inventory, selectedId]);

  const selectedItem = inventory.find((item) => item.id === selectedId) ?? null;
  const slots: Array<InventoryItem | null> = Array.from(
    { length: TOTAL_SLOTS },
    (_, i) => inventory[i] ?? null
  );

  const slimeStoneQty =
    inventory.find((item) => item.id === 'slime_stone')?.quantity ?? 0;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070c09]/78">
      <div className="w-full max-w-2xl bg-[#121b16] border-2 border-[#4d6152] rounded-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#29382e] bg-[#0e1511]">
          <div className="flex items-center gap-2.5">
            <Backpack className="w-5 h-5 text-[#d4a74a]" />
            <div>
              <h2 className="font-pixel text-lg text-[#f4f1e8]">Inventaris</h2>
              <p className="text-xs text-[#9cb0a1] font-mono-tabular">
                Slot {inventory.length}/{TOTAL_SLOTS} · HP {hp}/{maxHp}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#18241d] border border-[#5a4722] text-[#fde047] font-mono-tabular text-sm font-semibold">
              <GoldCoinIcon size={18} />
              <span>{gold} Emas</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup inventaris"
              className="p-2 rounded bg-[#1a2620] hover:bg-[#24342b] border border-[#3a4d3f] text-[#e7e2d3] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: Grid + Item Detail */}
        <div className="p-5 grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-5">
          {/* 4x3 Bag Grid */}
          <div>
            <div className="text-xs font-medium text-[#b5c2b8] mb-2.5">
              Tas Petualang
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {slots.map((slot, index) => {
                const isSelected = slot !== null && slot.id === selectedItem?.id;
                return (
                  <button
                    key={slot ? slot.id : `empty_${index}`}
                    type="button"
                    disabled={!slot}
                    onClick={() => slot && setSelectedId(slot.id)}
                    className={`relative aspect-square rounded-md border flex items-center justify-center transition-colors ${
                      slot
                        ? isSelected
                          ? 'bg-[#213328] border-[#d4a74a] shadow-[inset_0_0_0_1px_#d4a74a] cursor-pointer'
                          : 'bg-[#17221b] border-[#3a4d3f] hover:border-[#62836a] cursor-pointer'
                        : 'bg-[#0d1410] border-[#212d25] cursor-default'
                    }`}
                  >
                    {slot && (
                      <>
                        <ItemPixelIcon id={slot.id} size={38} />
                        <span className="absolute bottom-1 right-1.5 text-xs font-mono-tabular font-bold text-[#f4f1e8] drop-shadow-[0_1px_1px_#000]">
                          {slot.quantity}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail & Crafting Panel */}
          <div className="bg-[#0e1511] border border-[#29382e] rounded-md p-4 flex flex-col justify-between min-h-[250px]">
            {selectedItem ? (
              <div>
                <div className="flex items-center gap-3 pb-3 border-b border-[#223027]">
                  <div className="w-12 h-12 rounded bg-[#17221b] border border-[#3a4d3f] flex items-center justify-center shrink-0">
                    <ItemPixelIcon id={selectedItem.id} size={34} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-pixel text-base text-[#f4f1e8] truncate">
                      {selectedItem.name}
                    </h3>
                    <p className="text-xs text-[#d4a74a] mt-0.5">
                      {selectedItem.category}
                    </p>
                  </div>
                </div>

                <div className="mt-3 text-xs text-[#9cb0a1] font-mono-tabular">
                  Jumlah dimiliki:{' '}
                  <span className="text-[#f4f1e8] font-semibold">
                    {selectedItem.quantity}
                  </span>
                </div>

                <p className="mt-2.5 text-sm text-[#d8d2bf] leading-relaxed">
                  {selectedItem.description}
                </p>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-2 py-6">
                <Backpack className="w-8 h-8 text-[#4d6152] mb-2.5" />
                <div className="font-pixel text-sm text-[#cfc9b6]">
                  Tas Masih Kosong
                </div>
                <p className="mt-1.5 text-xs text-[#8fa194] leading-relaxed">
                  Kalahkan Slime di Hutan Rimbun (kiri atas peta) untuk
                  mendapatkan Emas dan Batu Slime.
                </p>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-[#223027] space-y-2">
              {selectedItem?.id === 'slime_stone' && (
                <button
                  type="button"
                  disabled={slimeStoneQty < 3}
                  onClick={onCraftPotion}
                  className={`w-full py-2.5 px-3 rounded font-pixel text-xs transition-colors whitespace-nowrap ${
                    slimeStoneQty >= 3
                      ? 'bg-[#2a7b58] hover:bg-[#34946b] text-[#f4f1e8] cursor-pointer shadow-[0_2px_0_#14422e]'
                      : 'bg-[#17221b] text-[#66786b] border border-[#28362c] cursor-not-allowed'
                  }`}
                >
                  Rakit Ramuan Slime (3 Batu)
                </button>
              )}

              {(selectedItem?.id === 'slime_potion' ||
                selectedItem?.id === 'great_potion') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={selectedItem.quantity < 1 || hp >= maxHp}
                    onClick={() => onUseItem(selectedItem.id, 'player')}
                    className={`py-2 px-2.5 rounded font-pixel text-[11px] transition-colors whitespace-nowrap ${
                      selectedItem.quantity >= 1 && hp < maxHp
                        ? 'bg-[#2a7b58] hover:bg-[#34946b] text-[#f4f1e8] cursor-pointer shadow-[0_2px_0_#14422e]'
                        : 'bg-[#17221b] text-[#66786b] border border-[#28362c] cursor-not-allowed'
                    }`}
                  >
                    {hp >= maxHp ? 'HP Penuh' : 'Minum Sendiri'}
                  </button>
                  <button
                    type="button"
                    disabled={selectedItem.quantity < 1 || npcHp >= npcMaxHp}
                    onClick={() => onUseItem(selectedItem.id, 'npc')}
                    className={`py-2 px-2.5 rounded font-pixel text-[11px] transition-colors whitespace-nowrap ${
                      selectedItem.quantity >= 1 && npcHp < npcMaxHp
                        ? 'bg-[#7e22ce] hover:bg-[#9333ea] text-[#f4f1e8] cursor-pointer shadow-[0_2px_0_#4c1d95]'
                        : 'bg-[#17221b] text-[#66786b] border border-[#28362c] cursor-not-allowed'
                    }`}
                  >
                    {npcHp >= npcMaxHp ? 'Hana Penuh' : 'Beri ke Hana'}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-3 rounded bg-[#d4a74a] hover:bg-[#e3b85b] text-[#141c17] font-pixel text-xs font-semibold shadow-[0_2px_0_#7d5b18] cursor-pointer whitespace-nowrap"
              >
                Tutup Tas (I / Esc)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
