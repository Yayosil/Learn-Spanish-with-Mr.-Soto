import { RotateCcw, Star, X } from 'lucide-react';
import type { PlayerSaveData, UnitData } from '../data/types';
import { getUnitCompletionPercent } from '../game/engine';

interface UnitsDrawerProps {
  units: UnitData[];
  save: PlayerSaveData;
  englishSubtitles: boolean;
  onSelectUnit: (unitId: number) => void;
  onResetUnit: (unitId: number) => void;
  onClose: () => void;
}

export function UnitsDrawer({
  units,
  save,
  englishSubtitles,
  onSelectUnit,
  onResetUnit,
  onClose,
}: UnitsDrawerProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Selector de unidades"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#1b140f]/72"
    >
      <div className="w-full max-w-4xl max-h-[88dvh] flex flex-col rounded-xl bg-[#faf3e4] border-2 border-[#7c593e] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 sm:px-5 border-b border-[#dfd0b8] bg-[#f2e6cf]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#2b2019]">
              Unidades de Gramática A1–A2
            </h2>
            {englishSubtitles && (
              <p className="text-xs text-[#6f5744] italic">
                All 5 units are open from the start — choose any lesson to practice.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de unidades"
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#e6d6bc] hover:bg-[#d8c4a4] text-[#3a2a1f] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 5 Units Grid (compact landscape-friendly) */}
        <div className="cozy-scroll overflow-y-auto p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {units.map((unit) => {
            const pct = getUnitCompletionPercent(unit, save);
            const prog = save.units[unit.id];
            const stars = prog?.stars ?? 0;

            return (
              <div
                key={unit.id}
                className="flex flex-col justify-between rounded-lg bg-[#fffbf2] border border-[#d6c2a5] p-3.5 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-[#7a5a41]">
                      Unidad {unit.id} · {unit.exercises.length} pruebas
                    </span>
                    <div className="flex items-center gap-0.5" aria-label={`${stars} de 3 estrellas`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= stars
                              ? 'text-[#d69732] fill-[#d69732]'
                              : 'text-[#d8cab6]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <h3 className="font-display text-base font-bold text-[#2b2019] leading-tight">
                    {unit.titleEs}
                  </h3>
                  <p className="text-xs text-[#5d493a] mt-0.5">{unit.subtitleEs}</p>
                  {englishSubtitles && (
                    <p className="text-[11px] text-[#7c6552] italic mt-0.5">
                      {unit.subtitleEn}
                    </p>
                  )}

                  {/* Progress bar */}
                  <div className="mt-2.5">
                    <div className="flex items-center justify-between text-[11px] text-[#6d5644] mb-1">
                      <span>Dominio</span>
                      <span className="font-mono-nums font-semibold">{pct}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#e8dcc7] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: unit.accentColor,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectUnit(unit.id)}
                    className="flex-1 py-1.5 px-3 rounded-md text-xs font-semibold text-[#fffaf2] transition-colors whitespace-nowrap"
                    style={{ backgroundColor: unit.accentColor }}
                  >
                    {pct > 0 && pct < 100 ? 'Continuar' : pct === 100 ? 'Repasar' : 'Empezar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onResetUnit(unit.id)}
                    aria-label={`Reiniciar Unidad ${unit.id}`}
                    title="Reiniciar nivel"
                    className="flex items-center justify-center w-8 h-8 rounded-md bg-[#efe3cf] hover:bg-[#e3d2b5] text-[#5e4634] border border-[#d2bea0] transition-colors shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
