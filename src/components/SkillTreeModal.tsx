import { Compass, Shield, Star, Sword, X, Sparkles } from 'lucide-react';
import { canUnlockSkill, SKILL_PATHS } from '../game/skillTree';
import { CompanionSkillPath, RecruitSnapshot } from '../game/types';

interface SkillTreeModalProps {
  member: RecruitSnapshot;
  onUnlock: (memberId: string, path: CompanionSkillPath) => void;
  onClose: () => void;
}

const pathIcon = (id: CompanionSkillPath) => {
  if (id === 'assault') return <Sword className="w-5 h-5" />;
  if (id === 'guardian') return <Shield className="w-5 h-5" />;
  return <Compass className="w-5 h-5" />;
};

export function SkillTreeModal({ member, onUnlock, onClose }: SkillTreeModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#08060e]/90">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-lg border-2 border-[#9875aa] bg-[#111a14] shadow-2xl flex flex-col">
        <div className="flex items-center justify-between gap-3 px-4 py-4 border-b border-[#4b3960] bg-[#130e1d]">
          <div>
            <div className="font-pixel text-sm text-[#f5efff]">Skill Tree · {member.name}</div>
            <div className="mt-1 text-xs text-[#b3a5c8]">Level {member.level} · {member.skillPoints} poin skill tersedia</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup skill tree" className="p-2 rounded bg-[#302443] border border-[#705889] text-[#e9dff5]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          <div className="rounded-md border border-[#604a78] bg-[#251d33] p-3 flex items-center gap-2 text-xs text-[#d8cce8]">
            <Sparkles className="w-4 h-4 text-[#e4ccff] shrink-0" />
            Setiap naik level mendapat 1 poin. Tingkatan skill terbuka pada level 2, 5, dan 8.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {SKILL_PATHS.map((path) => {
              const rank = member.skillRanks[path.id];
              const nextNode = path.nodes[rank];
              const canLearn = canUnlockSkill(member.level, member.skillPoints, member.skillRanks, path);
              return (
                <div key={path.id} className="rounded-md border border-[#5b466f] bg-[#171222] p-3 flex flex-col">
                  <div className="flex items-center gap-2" style={{ color: path.accent }}>
                    {pathIcon(path.id)}
                    <div className="font-pixel text-xs">{path.name}</div>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#bdb0cf]">{path.summary}</p>
                  <div className="flex gap-1.5 mt-3">
                    {path.nodes.map((node, index) => (
                      <div key={node.name} className="flex-1">
                        <div className={`h-2 rounded ${index < rank ? 'bg-emerald-400' : 'bg-[#3a3048]'}`} />
                        <div className="mt-1 text-[9px] text-[#9f91b2] text-center">Lv.{node.requiredLevel}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 space-y-2 flex-1">
                    {path.nodes.map((node, index) => (
                      <div key={node.name} className={`rounded border p-2 ${index < rank ? 'border-emerald-700/70 bg-emerald-950/30' : index === rank ? 'border-[#76558f] bg-[#241b32]' : 'border-[#383044] bg-[#191522] opacity-65'}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[11px] font-semibold text-[#f1eafa]">{node.name}</div>
                          <div className="text-[9px] text-[#b3a5c8]">Lv.{node.requiredLevel}</div>
                        </div>
                        <div className="mt-1 text-[10px] leading-relaxed text-[#b8adc7]">{node.description}</div>
                        {index < rank && <div className="mt-1 text-[9px] text-emerald-300">Sudah dipelajari</div>}
                      </div>
                    ))}
                  </div>
                  {nextNode ? (
                    <button type="button" disabled={!canLearn} onClick={() => onUnlock(member.id, path.id)} className="mt-3 w-full rounded py-2 px-2 text-[10px] font-semibold bg-[#6842a0] hover:bg-[#8055bb] disabled:bg-[#302a38] disabled:text-[#83788f] text-white">
                      {member.skillPoints < 1 ? 'Butuh poin skill' : member.level < nextNode.requiredLevel ? `Butuh Level ${nextNode.requiredLevel}` : 'Pelajari · 1 Poin'}
                    </button>
                  ) : (
                    <div className="mt-3 rounded py-2 text-center text-[10px] font-semibold text-emerald-300 bg-emerald-950/40">Jalur Maksimal</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
