import type { Exercise, TheorySlide } from '../data/types';
import type { ActivityStageConfig } from './CozySceneManager';

/**
 * Selects the dynamic 3D monigote staging for galeria_personas based on the active
 * exercise or theory slide (3D Wooden Family Tree vs. Profession Monigotes).
 */
export function resolveActivityStage(
  exercise: Exercise | null,
  theorySlide: TheorySlide | null
): ActivityStageConfig {
  if (theorySlide) {
    if (theorySlide.id === 'u1-t3') {
      return { kind: 'family_tree' };
    }
    if (theorySlide.id === 'u1-t2') {
      return {
        kind: 'professions',
        figures: [
          { role: 'estudiante', plaque: 'estudiante' },
          { role: 'cantante', plaque: 'cantante' },
          { role: 'piloto', plaque: 'piloto' },
        ],
      };
    }
    return {
      kind: 'professions',
      figures: [
        { role: 'cocinero', plaque: 'cocinero' },
        { role: 'profesor', plaque: 'profesor' },
        { role: 'bailarina', plaque: 'bailarina' },
      ],
    };
  }

  if (!exercise) return { kind: 'default' };

  switch (exercise.id) {
    case 'u1-e1':
      return {
        kind: 'professions',
        figures: [
          { role: 'cocinero', plaque: 'cocinero', objectId: 'retrato_cocinero' },
          { role: 'actriz', plaque: 'actriz', objectId: 'retrato_actriz' },
          { role: 'rey', plaque: 'rey', objectId: 'retrato_rey' },
        ],
      };
    case 'u1-e2':
      return {
        kind: 'professions',
        figures: [
          { role: 'profesor', plaque: 'profesor' },
          { role: 'profesora', plaque: 'profesora' },
        ],
      };
    case 'u1-e3':
      return {
        kind: 'professions',
        figures: [
          { role: 'taxista', plaque: 'taxista' },
          { role: 'periodista', plaque: 'periodista' },
          { role: 'cantante', plaque: 'cantante' },
        ],
      };
    case 'u1-e4':
      return {
        kind: 'professions',
        figures: [
          { role: 'bailarin', plaque: 'bailarín' },
          { role: 'bailarina', plaque: 'bailarina' },
        ],
      };
    case 'u1-e7':
      return {
        kind: 'professions',
        figures: [
          { role: 'dependiente', plaque: 'dependiente' },
          { role: 'escritor', plaque: 'escritor' },
        ],
      };
    case 'u1-e8':
      return { kind: 'family_tree' };
    case 'u1-e9':
      return {
        kind: 'professions',
        figures: [
          { role: 'doctor', plaque: 'doctor' },
          { role: 'doctora', plaque: 'doctora' },
          { role: 'madre', plaque: 'madre' },
        ],
      };
    case 'u1-e10':
      return {
        kind: 'professions',
        figures: [
          { role: 'piloto', plaque: 'piloto', objectId: 'retrato_piloto' },
          { role: 'estudiante', plaque: 'estudiante', objectId: 'retrato_estudiante' },
          { role: 'actor', plaque: 'actor', objectId: 'retrato_actor' },
        ],
      };
    case 'u1-e11':
      return {
        kind: 'professions',
        figures: [
          { role: 'piloto', plaque: 'la piloto' },
          { role: 'estudiante', plaque: 'el/la joven' },
        ],
      };
    case 'u1-e12':
      return {
        kind: 'professions',
        figures: [
          { role: 'principe', plaque: 'príncipe' },
          { role: 'princesa', plaque: 'princesa' },
        ],
      };
    case 'u1-e13':
      return {
        kind: 'professions',
        figures: [
          { role: 'actor', plaque: 'actor' },
          { role: 'actriz', plaque: 'actriz' },
        ],
      };
    case 'u1-e14':
      return {
        kind: 'professions',
        figures: [
          { role: 'rey', plaque: 'rey' },
          { role: 'reina', plaque: 'reina' },
        ],
      };
    case 'u1-e16':
      return {
        kind: 'professions',
        figures: [
          { role: 'artista', plaque: 'artista' },
          { role: 'escritor', plaque: 'escritor' },
          { role: 'pianista', plaque: 'pianista' },
        ],
      };
    default:
      if (exercise.sceneId === 'galeria_personas') {
        return { kind: 'family_tree' };
      }
      return { kind: 'default' };
  }
}
