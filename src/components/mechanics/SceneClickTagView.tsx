import { Check } from 'lucide-react';
import type { SceneClickTagExercise } from '../../data/types';

interface SceneClickTagViewProps {
  exercise: SceneClickTagExercise;
  selectedObjectId: string | null;
  taggedMap: Record<string, string>;
  englishSubtitles: boolean;
  solved: boolean;
  onSelectObject: (objectId: string) => void;
  onPickTag: (tag: string) => void;
}

export function SceneClickTagView({
  exercise,
  selectedObjectId,
  taggedMap,
  englishSubtitles,
  solved,
  onSelectObject,
  onPickTag,
}: SceneClickTagViewProps) {
  const activeTarget =
    exercise.targets.find((t) => t.objectId === selectedObjectId) ??
    exercise.targets.find((t) => !taggedMap[t.objectId]) ??
    exercise.targets[0];

  return (
    <div className="space-y-2.5">
      {/* Row 1: Synced 3D object targets (clickable directly on 3D canvas OR here) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {exercise.targets.map((target) => {
          const assigned = taggedMap[target.objectId];
          const isSelected = activeTarget?.objectId === target.objectId && !solved;
          return (
            <button
              key={target.objectId}
              type="button"
              onClick={() => onSelectObject(target.objectId)}
              disabled={Boolean(assigned) || solved}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                assigned
                  ? 'bg-[#2f664a] text-[#fffaf2] border-[#2f664a]'
                  : isSelected
                    ? 'bg-[#c97a2e] text-[#fffaf2] border-[#8c4f18] shadow-sm'
                    : 'bg-[#f4e9d5] hover:bg-[#ead9bc] text-[#35261c] border-[#cbb292]'
              }`}
            >
              {assigned && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span>{assigned ? `${assigned} · ${target.labelEs}` : target.labelEs}</span>
              {englishSubtitles && !assigned && (
                <span className="text-[11px] opacity-80 font-normal">({target.labelEn})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Row 2: Tag buttons for the active 3D object */}
      {!solved && activeTarget && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="text-xs font-medium text-[#5e4736]">
            Etiqueta para <strong className="text-[#2b2019]">{activeTarget.labelEs}</strong>:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {exercise.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onPickTag(tag)}
                className="px-3.5 py-1.5 rounded-lg bg-[#2b4d3e] hover:bg-[#35604d] active:scale-[0.98] text-[#fffaf0] text-xs sm:text-sm font-semibold transition-colors shadow-sm whitespace-nowrap"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
