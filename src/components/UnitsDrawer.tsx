import { useEffect, useMemo, useState } from 'react';
import { Loader2, RotateCcw, Search, Star, X } from 'lucide-react';
import type { PlayerSaveData, UnitManifestItem } from '../data/types';
import { filterManifestUnits } from '../data/unitLoader';
import { getUnitCompletionPercent } from '../game/engine';

interface UnitsDrawerProps {
  units: UnitManifestItem[];
  loadingUnitId: number | null;
  save: PlayerSaveData;
  englishSubtitles: boolean;
  onSelectUnit: (unitId: number) => void;
  onResetUnit: (unitId: number) => void;
  onClose: () => void;
}

export function UnitsDrawer({
  units,
  loadingUnitId,
  save,
  englishSubtitles,
  onSelectUnit,
  onResetUnit,
  onClose,
}: UnitsDrawerProps) {
  const [query, setQuery] = useState('');

  const filteredUnits = useMemo(
    () => filterManifestUnits(units, query),
    [units, query]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const countLabel =
    query.trim().length > 0
      ? `${filteredUnits.length} de ${units.length}`
      : `${units.length} ${units.length === 1 ? 'unidad' : 'unidades'}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Selector de unidades"
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-[#1b140f]/72"
    >
      <div className="w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-xl bg-[#faf3e4] border-2 border-[#7c593e] shadow-2xl overflow-hidden">
        {/* Compact landscape-friendly header with integrated quick search */}
        <div className="flex flex-col gap-2 px-3.5 py-2.5 sm:px-5 sm:py-3 border-b border-[#dfd0b8] bg-[#f2e6cf] shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h2 className="font-display text-base sm:text-xl font-bold text-[#2b2019] leading-tight">
                  Unidades de Gramática A1–A2
                </h2>
                <span
                  data-testid="units-count-label"
                  className="text-xs font-mono-nums font-semibold text-[#6f5744]"
                >
                  ({countLabel})
                </span>
              </div>
              {englishSubtitles && (
                <p className="text-[11px] text-[#6f5744] italic leading-tight mt-0.5">
                  All {units.length} units are open — search by number or topic to jump straight in.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar selector de unidades"
              className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#e6d6bc] hover:bg-[#d8c4a4] text-[#3a2a1f] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick search input for effortless navigation across 100+ units */}
          <div className="relative flex items-center">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#7a5a41] absolute left-3 pointer-events-none"
            />
            <input
              type="text"
              inputMode="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              data-testid="units-search-input"
              aria-label="Buscar unidad por número o tema"
              placeholder={
                englishSubtitles
                  ? 'Buscar por número o tema / Search by number or topic (ej. 3, plural, piratas)...'
                  : 'Buscar por número o tema (ej. 3, U4, plural, piratas)...'
              }
              className="w-full pl-9 pr-9 py-1.5 sm:py-2 rounded-lg bg-[#fffbf2] border border-[#c9b292] focus:border-[#7c593e] focus:outline-none text-xs sm:text-sm text-[#2b2019] placeholder:text-[#8c745f]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 flex items-center justify-center w-6 h-6 rounded-md text-[#6d5440] hover:bg-[#efe3cf] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Fluid scrollable grid ready for 100+ units on mobile landscape */}
        <div
          data-testid="units-scroll-list"
          className="cozy-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 sm:p-4"
        >
          {filteredUnits.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="font-display text-base font-bold text-[#3a2a1f]">
                No encontramos unidades para &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[#6f5744] mt-1">
                Prueba con un número (ej. 1, 2, 5) o un tema como &ldquo;plural&rdquo; o &ldquo;astronauta&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-3 px-3.5 py-1.5 rounded-lg bg-[#e6d6bc] hover:bg-[#d8c4a4] text-xs font-semibold text-[#2b2019] transition-colors"
              >
                Ver todas las unidades
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {filteredUnits.map((unit) => {
                const pct = getUnitCompletionPercent(unit, save);
                const prog = save.units[unit.id];
                const stars = prog?.stars ?? 0;
                const isLoadingThis = loadingUnitId === unit.id;

                return (
                  <div
                    key={unit.id}
                    data-testid={`unit-card-${unit.id}`}
                    className="flex flex-col justify-between rounded-lg bg-[#fffbf2] border border-[#d6c2a5] p-3 sm:p-3.5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-[#7a5a41]">
                          Unidad {unit.number} · {unit.exerciseCount} pruebas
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

                      <h3 className="font-display text-sm sm:text-base font-bold text-[#2b2019] leading-tight">
                        {unit.titleEs}
                      </h3>
                      <p className="text-xs text-[#5d493a] mt-0.5">{unit.subtitleEs}</p>
                      {englishSubtitles && (
                        <p className="text-[11px] text-[#7c6552] italic mt-0.5">
                          {unit.subtitleEn}
                        </p>
                      )}

                      {/* Progress bar */}
                      <div className="mt-2">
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
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={loadingUnitId !== null}
                        onClick={() => onSelectUnit(unit.id)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold text-[#fffaf2] disabled:opacity-70 transition-colors whitespace-nowrap"
                        style={{ backgroundColor: unit.accentColor }}
                      >
                        {isLoadingThis ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Cargando clase...</span>
                          </>
                        ) : pct > 0 && pct < 100 ? (
                          'Continuar'
                        ) : pct === 100 ? (
                          'Repasar'
                        ) : (
                          'Empezar'
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={loadingUnitId !== null}
                        onClick={() => onResetUnit(unit.id)}
                        aria-label={`Reiniciar Unidad ${unit.number}`}
                        title="Reiniciar nivel"
                        className="flex items-center justify-center w-8 h-8 rounded-md bg-[#efe3cf] hover:bg-[#e3d2b5] disabled:opacity-60 text-[#5e4634] border border-[#d2bea0] transition-colors shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
