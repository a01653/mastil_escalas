import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PanelBlock from "./components/PanelBlock.jsx";
import ChromaticEnclosures from "./components/ChromaticEnclosures.jsx";
import NearChordsPanel from "./components/near-chords/NearChordsPanel.jsx";
import KeyProgressionAnalyzer from "./components/near-chords/KeyProgressionAnalyzer.jsx";
import ChordsPanel, { CopyVoicingButton } from "./components/chords/ChordsPanel.jsx";
import ManualChordPanel from "./components/chords/ManualChordPanel.jsx";
import AppHeader, { ChordDiagramIcon } from "./components/layout/AppHeader.jsx";
import AppFooter from "./components/layout/AppFooter.jsx";
import PwaStatus from "./pwa/PwaStatus.jsx";
import TonalContextPanel, { TonalContextFields } from "./components/tonal/TonalContextPanel.jsx";
import StudyPanel from "./components/study/StudyPanel.jsx";
import {
  ChordFretboard as ChordFretboardImpl,
  GuideToneFretboard as GuideToneFretboardImpl,
} from "./components/fretboard/ChordVoicingFretboards.jsx";
import ChordFretboardHeader from "./components/chords/ChordFretboardHeader.jsx";
import { computeFretWindow, voicingFitsFretWindow, FRET_WINDOW_MAX_SIZE, FULL_NECK_WINDOW } from "./features/fret-window/fretWindowCore.js";
import {
  HoverCellNote as HoverCellNoteImpl,
  FretInlayRow as FretInlayRowImpl,
  WebFretNumberHeader,
} from "./components/fretboard/FretboardShared.jsx";
import { MobileMainFretboard as MobileMainFretboardImpl } from "./components/fretboard/MobileMainFretboard.jsx";
import AppConfigPanel from "./components/config/AppConfigPanel.jsx";
import { ToggleButton, InfoTitle as InfoTitleImpl } from "./components/ui/AppUiPrimitives.jsx";
import ManualOverlay from "./components/help/ManualOverlay.jsx";
import MobileInfoPopover from "./components/help/MobileInfoPopover.jsx";
import StandardsPanel from "./components/standards/StandardsPanel.jsx";
import { BookOpen, ChevronLeft, ChevronRight, Eraser, Info, Layers2, Music, Play, Route, Search, Volume2, VolumeX, Waypoints, X } from "lucide-react";
import {
  formatChordName as formatChordNamePure,
} from "./music/chordDetectionEngine.js";
import { chordDbKeyNameFromPc } from "./music/chordDbCatalog.js";
import {
  chordDbUrl,
  buildChordDbCacheKey,
  fetchChordDbJsonWithFallback,
  lookupChordCatalogVoicings,
} from "./features/chord-catalog/chordCatalogCore.js";

import { resolveNearSlotsFromChordSymbols } from "./music/standardsCatalog.js";
import { useStandardsFeature } from "./features/standards/useStandardsFeature.js";
import { buildStudyData } from "./features/study/buildStudyData.js";
import { useRouteFeature } from "./features/route/useRouteFeature.js";
import RouteLabFretboardComponent from "./components/route/RouteLabFretboard.jsx";
import { buildConfigExportFilename, parseImportedConfigText } from "./utils/configIo.js";
import { useTonalityFeature } from "./features/tonality/useTonalityFeature.js";
import { useMobileLayoutFeature } from "./features/layout/useMobileLayoutFeature.js";
import { useHarmonyFeature } from "./features/harmony/useHarmonyFeature.js";
import { useChordDetectionFeature } from "./features/chord-detection/useChordDetectionFeature.js";
import {
  useChordBuilderAsyncCopyFallbackSync,
  useChordBuilderState,
  useChordBuilderPendingCopyResolutionSync,
  useChordBuilderTertianSelectionBlock,
  useChordBuilderTertianVoicingRefSync,
} from "./features/chord-builder/useChordBuilderState.js";
import {
  buildChordDetectSelectedCandidateBadgeItems,
  buildChordDetectSelectedCandidateBassNote,
  buildChordDetectStaffEvents,
} from "./features/chord-detection/chordDetectionPresentationCore.js";
import { buildChordBuilderPatchFromDetectedCandidate } from "./features/chord-detection/chordDetectionCopyCore.js";
import { buildNearSlotPatchFromDetectedCandidate } from "./features/near-chords/copyToNearSlot.js";
import {
  DEFAULT_NEAR_PROGRESSION_ID,
  DEFAULT_NEAR_PROGRESSION_STYLE_ID,
  NEAR_CHORDS_PROGRESSIONS,
  NEAR_CHORDS_STYLES,
  findNearProgression,
  getProgressionsForStyle,
  getProgressionParallelLabel,
  resolveProgressionDegrees,
} from "./music/nearChordsProgressions.js";
import { compareAppVersions } from "./features/config/configVersionUtils.js";
import {
  SCALE_COMPARE_ROW_DEFAULTS,
  SCALE_COMPARE_VISIBLE_DEFAULTS,
  SCALE_COMPARE_LETTERS,
  SCALE_COMPARE_ACCS,
  SCALE_COMPARE_NAMES,
  rootPcFromLetterAcc,
  computeScalePcs,
  buildIntervalLabelMap,
  toggleScaleCompareVisible as toggleScaleCompareVisibleFn,
  normalizeScaleCompareConfig,
} from "./features/scale-compare/scaleCompareUtils.js";
import { computeResolutionPoints } from "./features/scale-compare/scaleResolutionUtils.js";
import ColorPickerPopover from "./components/ui/ColorPickerPopover.jsx";
import FretNoteMarker from "./components/fretboard/FretNoteMarker.jsx";
import { fret0ClusterPos, fret0ClusterPosMobile, calibratedClusterPos, mobileNonFret0ClusterPos, computeMobileFret0TopPadding } from "./features/near-chords/nearFretCellLayout.js";

import * as AppStaticData from "./music/appStaticData.js";
const {
  NOTES_SHARP,
  NOTES_FLAT,
  MOBILE_LAYOUT_TOUCH_MEDIA_QUERY,
  MOBILE_SECTION_OPTIONS,
  SCALE_INFO_TEXT,
  SCALE_COMPARE_INFO_TEXT,
  NEAR_CHORD_SLOT_COLORS,
  NEAR_CHORDS_INFO_TEXT,
  NEAR_AUTO_SCALE_INFO_TEXT,
  STANDARDS_INFO_TEXT,
  CHORDS_SECTION_INFO_TEXT,
  CHORD_EDITOR_INFO_TEXT,
  CHORD_STUDY_INFO_TEXT,
  CHORD_FRETBOARD_INFO_TEXT,
  DETECTED_CHORDS_INFO_TEXT,
  PRIMARY_BOARD_SECTIONS,
  TONAL_CONTEXT_TOOLTIP,
  MOBILE_VERTICAL_STRING_ORDER,
  WEB_FRET_LABEL_COL_PX,
  WEB_FRET_ZERO_WIDTH_PX,
  WEB_FRET_CELL_MIN_WIDTH_PX,
  WEB_FRET_CELL_MAX_WIDTH_PX,
  WEB_FRET_CELL_HEIGHT_PX,
  WEB_FRETBOARD_GRID_GAP_PX,
  PANEL_BODY_PADDING_X_PX,
  APP_WRAP_PADDING_X_PX,
  WEB_FRET_LABEL_COL,
  WEB_FRET_ZERO_WIDTH,
  WEB_FRET_CELL_WIDTH,
  WEB_FRET_CELL_HEIGHT,
  MOBILE_VERTICAL_STRING_COL_WIDTH,
  MOBILE_VERTICAL_FRET_LABEL_COL,
  MOBILE_VERTICAL_FRETBOARD_COLS,
  MOBILE_CHORD_FRET_LABEL_COL,
  MOBILE_CHORD_FRET_ZERO_WIDTH,
  MOBILE_CHORD_FRET_ZERO_HEIGHT,
  MOBILE_CHORD_FRET_CELL_WIDTH,
  MOBILE_CHORD_NUT_WIDTH,
  MOBILE_CHORD_NUT_BG,
  MOBILE_CHORD_INVESTIGATION_WINDOW_SIZE,
  normalizeBoardVisibility,
  SCALE_PRESETS,
  MANUAL_SCALE_TETRAD_PRESETS,
  UI_SECTION_PANEL,
  STRINGS,
  INLAY_SINGLE,
  INLAY_DOUBLE,
  fretGridCols,
  fretNoteSizeClass,
  webAppWidthPx,
  mobileVerticalFretBorderClass,
  mobileVerticalOpenNoteClass,
  hasInlayCell,
  KING_BOX_DEFAULTS,
  buildKingBoxOverlayMap,
  LETTERS,
  NATURAL_PC,
  NATURAL_PCS,
} = AppStaticData;

import * as AppMusicBasics from "./music/appMusicBasics.js";
const {
  mod12,
  pcToName,
  pcToDualName,
  pitchAt,
  intervalToDegreeToken,
  intervalToSimpleChordDegreeToken,
  chordSuffixFromUI,
  chordDisplayNameFromUI,
  buildHarmonyDegreeChord,
  analyzeChordSetTonality,
  spellNoteFromChordInterval,
  buildDetectedCandidateLabelForPc,
  buildDetectedCandidateRoleForPc,
  buildManualSelectionVoicing,
  clampChordMaxDistForReach,
  generateDropTetradVoicings,
  CHORD_QUALITIES,
  CHORD_STORED_QUALITY_VALUES,
  CHORD_STRUCTURES,
  CHORD_FAMILIES,
  CHORD_QUARTAL_TYPES,
  CHORD_QUARTAL_VOICES,
  CHORD_QUARTAL_SPREADS,
  CHORD_QUARTAL_REFERENCES,
  CHORD_QUARTAL_SCALE_NAMES,
  CHORD_GUIDE_TONE_QUALITIES,
  CHORD_GUIDE_TONE_FORMS,
  CHORD_GUIDE_TONE_INVERSIONS,
  guideToneDefinitionFromQuality,
  guideToneBassIntervalsForSelection,
  voicingHasOpenStrings,
  fnBuildQuartalDegreeLabel,
  fnBuildQuartalPitchSets,
  fnGenerateQuartalVoicings,
  CHORD_INVERSIONS,
  CHORD_FORMS,
  buildChordToneDefinition,
  chordCanUseJsonCatalog,
  intervalToChordToken,
  spellChordNotes,
  normalizeScaleName,
  scaleOptionLabel,
  rgba,
  FRET_CELL_BG,
  FRET_INLAY_BG,
  isDark,
  sanitizePosCodeInput,
  preferSharpsFromMajorTonicPc,
} = AppMusicBasics;

import * as AppVoicingStudyCore from "./music/appVoicingStudyCore.js";
const {
  parseChordDbFretsString,
  buildVoicingFromFretsLH,
  isErgonomicVoicing,
  generateTriadVoicings,
  generateTetradVoicings,
  augmentVoicingsWithChordToneDuplicatesInWindow,
  augmentExactVoicingsWithOpenSubstitutions,
  generateExactIntervalChordVoicings,
  isDropForm,
  filterVoicingsByForm,
  positionFormFromEffectiveForm,
  concreteInversionsForSelection,
  buildChordHeaderSummary,
  bassIntervalsForSelection,
  dedupeAndSortVoicings,
  buildOpenSupersetTetradVoicings,
  symmetricRootCandidatesForPlan,
  normalizeGeneratedVoicingForDisplay,
  isStrictFourNoteDropEligible,
  buildChordEnginePlan,
  actualInversionLabelFromVoicing,
  selectClosestPhysicalVoicingIndex,
  deriveDetectedCandidateCopyInversion,
  guitaristicBreakdown,
  buildChordStateNormalizationPatch,
  spellPlanInterval,
  chordTooManyNotesMessage,
  MAX_VOICING_OPTIONS,
} = AppVoicingStudyCore;

import { CHORD_FIFTH_VALUES, CHORD_NINTH_VALUES, defaultChordFifth } from "./music/chordAlterations.js";

import * as AppPatternRouteStaffCore from "./music/appPatternRouteStaffCore.jsx";
const {
  cleanUiText,
  inferControlTitle,
  sanitizeBoolValue,
  sanitizeNumberValue,
  sanitizeOneOf,
  sanitizeColorValue,
  mixHexColors,
  unwrapPersistedPayload,
  sanitizeNearSlotValue,
  sanitizePresetCollection,
  ROUTE_LAB_DEFAULT_TUNING,
  formatChordBadgeDegree,
  chordBadgeRoleFromDegreeLabel,
  buildChordBadgeItems,
  ChordNoteBadgeStrip,
  MusicStaff,
} = AppPatternRouteStaffCore;


// Mástil interactivo
// - Escalas: pentatónicas (mayor/menor), mayor/menor natural, modos
// - Resaltado: raíz, 3ª, 5ª + extras
// - Vista: notas / intervalos
// - Comparador de escalas: hasta 4 escalas visualizadas de 2 en 2 sobre el mástil.
// - Ruta "musical": recorre la escala en orden (asc/desc por altura) y se restringe a posiciones.
// - Notación: auto #/b según armadura (con override manual)

// ============================================================================
// ÍNDICE RÁPIDO DEL FICHERO
// 1. Catálogos y presets musicales
// 2. Mástil, afinación e inlays
// 3. Utilidades de notación y teoría básica
// 4. Motor de acordes y nomenclatura
// 5. Detección de acordes desde notas seleccionadas
// 6. Comparador de escalas
// 7. Ruta musical
// 8. Componente principal
//    8.1 Estado general
//    8.2 Acorde principal
//    8.3 Acordes cercanos
//    8.4 Ruta musical
//    8.5 Persistencia y presets
//    8.6 Cálculos derivados
//    8.7 Componentes UI internos
//    8.8 Render
// ============================================================================


const MOBILE_BOTTOM_NAV_OPTIONS = [
  { value: "scale", label: "Escala", icon: Music },
  { value: "route", label: "Ruta", icon: Route },
  { value: "chords", label: "Acordes", icon: ChordDiagramIcon },
  { value: "nearChords", label: "Cercanos", icon: Waypoints },
  { value: "scaleCompare", label: "Comparar", icon: Layers2 },
  { value: "standards", label: "Standards", icon: BookOpen },
];


// ============================================================================
// MÁSTIL, AFINACIÓN E INLAYS

const UI_STORAGE_KEY = "mastil_interactivo_guitarra_config_v1";
const UI_PRESETS_STORAGE_KEY = "mastil_interactivo_guitarra_presets_v1";
const UI_STATUS_SESSION_KEY = "mastil_interactivo_guitarra_status_v1";
const QUICK_PRESET_COUNT = 3;
const UI_CONFIG_VERSION = 1;
const APP_VERSION = "6.0.98";


// ─── Acorde de referencia (bloque "Investigar en mástil") ────────────────────
const CHORD_REF_NATURAL_LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const CHORD_REF_QUALITIES       = ["Mayor", "maj7", "7", "menor", "m7", "m7(b5)", "dim", "dim7", "sus4", "7sus4"];

export default function FretboardScalesPage() {
  // --------------------------------------------------------------------------
  // REFS Y ESTADO GENERAL DE LA APP
  // --------------------------------------------------------------------------

  const appRootRef = useRef(null);
  const tonalContextRef = useRef(null);
  const importConfigInputRef = useRef(null);
  const mobileChordSummaryMeasureRef = useRef(null);
  const [, setMobileChordSummaryUseCompact] = useState(false);

  const [storageHydrated, setStorageHydrated] = useState(false);
  const [configNotice, setConfigNotice] = useState(null);
  const [quickPresets, setQuickPresets] = useState(() => Array.from({ length: QUICK_PRESET_COUNT }, () => null));
  const [selectedQuickPresetSlot, setSelectedQuickPresetSlot] = useState("0");
  const [manualOpen, setManualOpen] = useState(false);
  const [studyOpen, setStudyOpen] = useState(false);
  const [studyTarget, setStudyTarget] = useState("main");

  // Notación (auto / override)
  // --------------------------------------------------------------------------
  // ESTADO: ESCALAS, VISTA Y MÁSTILES
  // --------------------------------------------------------------------------

  const tonality = useTonalityFeature();
  const {
    rootPc, setRootPc, scaleRootLetter, setScaleRootLetter, scaleRootAcc, setScaleRootAcc,
    scaleName, setScaleName, harmonyMode, setHarmonyMode, accMode, setAccMode,
    customInput, setCustomInput, extraInput, setExtraInput, showExtra, setShowExtra,
    scaleIntervals, autoPreferSharps, preferSharps, scaleIntervalLabels, scalePcs,
    thirdOffsets, hasFifth, extraIntervals, extraPcs, spelledScaleNotes, spelledExtraNotes,
    scaleTetradHarmony, applyFromConfig,
  } = tonality;
  // Vista (pueden coexistir)
  const [showIntervalsLabel, setShowIntervalsLabel] = useState(true);
  const [showNotesLabel, setShowNotesLabel] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const isNamedPentatonicScale = scaleName === "Pentatónica mayor" || scaleName === "Pentatónica menor";
  const isBluesScale = scaleName === "Pentatónica menor + blue note" || scaleName === "Pentatónica mayor + blue note";
  const isKingBoxEligibleScale = isNamedPentatonicScale || isBluesScale;
  const [maxFret, setMaxFret] = useState(15);

  const [showNonScale, setShowNonScale] = useState(false);

  // Qué mástiles mostrar
  const [showBoards, setShowBoards] = useState(() => normalizeBoardVisibility({ chords: true, configuration: false }, "chords"));
  // Ref actualizado durante cada render para que handleMobileSectionPointerDown
  // lea el valor correcto en el momento del evento, sin closures obsoletos.
  const externalSwipeGuardsRef = useRef(false);
  const layoutFeature = useMobileLayoutFeature({
    externalSwipeGuardsRef,
    onDesktopSectionChange: (section) => setShowBoards((prev) => normalizeBoardVisibility({ ...prev, [section]: true }, section)),
  });
  const { isMobileLayout, isNarrowBoardLayout, isCompactLayout } = layoutFeature.media;
  const {
    mobileMenuOpen, setMobileMenuOpen,
    mobileActiveSection, setMobileActiveSection,
    mobileSectionTransition, setMobileSectionTransition,
    mobileSectionMotion, setMobileSectionMotion,
    selectBoardView,
  } = layoutFeature.navigation;
  const {
    mobileSectionSlideRef,
    handleMobileSectionPointerDown,
    handleMobileSectionPointerMove,
    handleMobileSectionPointerEnd,
    handleMobileSectionPointerCancel,
    handleMobileSectionClickCapture,
    handleMobileSectionSlideTransitionEnd,
    resetMobileSectionSlide,
  } = layoutFeature.swipe;
  const {
    mobileTonalContextOpen, setMobileTonalContextOpen,
    mobileChordEditorOpen, setMobileChordEditorOpen,
    mobileNearChordEditorIdx, setMobileNearChordEditorIdx,
    mobileInfoPopover, setMobileInfoPopover,
    openMobileInfoPopover,
  } = layoutFeature.overlays;
  const [showKingBoxes, setShowKingBoxes] = useState(false);
  const [kingBoxMode, setKingBoxMode] = useState("bb");
  const [kingBoxColors, setKingBoxColors] = useState({
    bb: KING_BOX_DEFAULTS.bb.border,
    albert: KING_BOX_DEFAULTS.albert.border,
  });

  // --------------------------------------------------------------------------
  // ESTADO: ACORDE PRINCIPAL
  // --------------------------------------------------------------------------

  // ------------------------
  // Acordes (panel opcional) — estado en useChordBuilderState
  // ------------------------
  const { state: chordBuilderState, refs: chordBuilderRefs } = useChordBuilderState({ maxFret, applyFretWindow: !isMobileLayout });
  const {
    chordRootPc, setChordRootPc,
    chordSpellPreferSharps, setChordSpellPreferSharps,
    chordFamily, setChordFamily,
    chordQuality, setChordQuality,
    chordSuspension, setChordSuspension,
    chordStructure, setChordStructure,
    chordInversion, setChordInversion,
    chordForm, setChordForm,
    chordPositionForm, setChordPositionForm,
    chordExt7, setChordExt7,
    chordExt6, setChordExt6,
    chordExt9, setChordExt9,
    chordExt11, setChordExt11,
    chordExt13, setChordExt13,
    chordOmit, setChordOmit,
    chordFifth, setChordFifth,
    chordNinth, setChordNinth,
    chordCopyNotice, setChordCopyNotice,
    chordCopiedEntry, setChordCopiedEntry,
    chordQuartalType, setChordQuartalType,
    chordQuartalVoices, setChordQuartalVoices,
    chordQuartalSpread, setChordQuartalSpread,
    chordQuartalReference, setChordQuartalReference,
    chordQuartalScaleName, setChordQuartalScaleName,
    chordQuartalVoicingIdx, setChordQuartalVoicingIdx,
    chordQuartalSelectedFrets, setChordQuartalSelectedFrets,
    guideToneQuality, setGuideToneQuality,
    guideToneForm, setGuideToneForm,
    guideToneInversion, setGuideToneInversion,
    guideToneVoicingIdx, setGuideToneVoicingIdx,
    guideToneSelectedFrets, setGuideToneSelectedFrets,
    chordVoicingIdx, setChordVoicingIdx,
    chordSelectedFrets, setChordSelectedFrets,
    chordMaxDist, setChordMaxDist,
    chordAllowOpenStrings, setChordAllowOpenStrings,
    chordKeepZone, setChordKeepZone,
    chordWindowStart, setChordWindowStart,
    chordWindowSize, setChordWindowSize,
    chordWindowSizeRaw, setChordWindowSizeRaw,
    resetChordWindowToFullNeck,
    chordFretWindow,
    chordFretWindowFilter,
    chordQuartalVoicingsOutOfRange,
    guideToneVoicingsOutOfRange,
    // Derivados Ola 1
    chordPreferSharps,
    chordQuartalPitchSets,
    chordQuartalVoicings,
    activeQuartalVoicing,
    chordQuartalCurrentRootPc,
    chordQuartalDisplayName,
    guideToneDef,
    guideToneVoicings,
    activeGuideToneVoicing,
    chordIntervals,
    chordSuffix,
    chordThirdOffset,
    chordFifthOffset,
    chordEnginePlan,
    currentChordCopyFingerprint,
    // Derivados Ola 2
    guideToneDisplayName,
    chordDegreeLabels,
    chordSpelledNotes,
    chordInversionOptions,
    chordBassPc,
  } = chordBuilderState;
  const {
    lastChordVoicingRef,
    skipChordVoicingRefSyncRef,
    pendingChordRestoreRef,
    pendingChordCopyResolutionRef,
    lastGuideToneVoicingRef,
    lastChordQuartalVoicingRef,
  } = chordBuilderRefs;
  // --------------------------------------------------------------------------
  // ESTADO: DETECCIÓN DE ACORDES EN MÁSTIL
  // --------------------------------------------------------------------------

  const chordDetection = useChordDetectionFeature({ maxFret });
  const {
    chordDetectMode, setChordDetectMode,
    chordDetectClickAudio, setChordDetectClickAudio,
    chordDetectPrioritizeContext, setChordDetectPrioritizeContext,
    chordDetectPrioritizeContextTouched, setChordDetectPrioritizeContextTouched,
    chordRefNatural, setChordRefNatural,
    chordRefAcc, setChordRefAcc,
    chordRefQuality, setChordRefQuality,
    chordRefEnabled, setChordRefEnabled,
    chordDetectSelectedKeys, setChordDetectSelectedKeys,
    chordDetectCandidateId, setChordDetectCandidateId,
    voicingInputText, setVoicingInputText,
    chordDetectWindowStart, setChordDetectWindowStart,
    chordDetectClearMinHeight, setChordDetectClearMinHeight,
  } = chordDetection.state;
  const {
    chordDetectPanelRef,
    chordDetectInvestigationAreaRef,
  } = chordDetection.refs;
  const {
    chordDetectSelectedNotes,
    chordDetectCandidatesRanked,
    chordDetectSelectedCandidate,
    chordDetectWindowStartMin,
    chordDetectWindowAllowedStartMax,
    chordDetectWindowFrom,
    chordDetectWindowTo,
    chordDetectVisibleFrets,
  } = chordDetection.derived;
  const {
    selectDetectedCandidate,
    clearChordDetectSelection: clearChordDetectSelectionState,
    toggleChordDetectCellSelection,
  } = chordDetection.actions;
  const {
    chordDetectPlayingKeys,
    clearChordDetectPlaybackVisuals,
    playChordDetectNote,
    playChordDetectSelection,
    playChordDetectVoicingTogether,
  } = chordDetection.audio;
  const {
    preserveChordDetectViewportScroll,
  } = chordDetection.viewport;
  const layoutModeRef = useRef({
    mobile: false,
    compact: false,
    initialized: false,
  });

  // Aviso local de límite de trastes en selección manual (no usa configNotice global)
  const [chordDetectSpanNotice, setChordDetectSpanNotice] = useState(false);

  useEffect(() => {
    if (!isMobileLayout) {
      setMobileMenuOpen(false);
      setMobileTonalContextOpen(false);
      setMobileChordEditorOpen(false);
      setMobileNearChordEditorIdx(null);
      setMobileInfoPopover(null);
      setMobileSectionTransition(null);
      setMobileSectionMotion("none");
      resetMobileSectionSlide();
      return;
    }
    const firstVisibleRaw = MOBILE_SECTION_OPTIONS.find((option) => showBoards[option.value])?.value || "chords";
    const firstVisible = firstVisibleRaw === "configuration" ? "chords" : firstVisibleRaw;
    setMobileSectionTransition(null);
    setMobileSectionMotion("none");
    resetMobileSectionSlide();
    setMobileActiveSection(firstVisible);
  }, [isMobileLayout, showBoards, setMobileMenuOpen, setMobileActiveSection, setMobileSectionTransition, setMobileSectionMotion, setMobileTonalContextOpen, setMobileChordEditorOpen, setMobileNearChordEditorIdx, setMobileInfoPopover, resetMobileSectionSlide]);

  useEffect(() => {
    const prevLayout = layoutModeRef.current;
    const enteringMobileOrCompact =
      !prevLayout.initialized ||
      (!prevLayout.mobile && isMobileLayout) ||
      (!prevLayout.compact && isCompactLayout);
    layoutModeRef.current = {
      mobile: isMobileLayout,
      compact: isCompactLayout,
      initialized: true,
    };
    if (!enteringMobileOrCompact || !showBoards.configuration) return;
    setShowBoards((prev) => normalizeBoardVisibility({ ...prev, chords: true, configuration: false }, "chords"));
  }, [isMobileLayout, isCompactLayout, showBoards.configuration]);

  useEffect(() => {
    if (chordDetectMode && mobileChordEditorOpen) {
      setMobileChordEditorOpen(false);
    }
  }, [chordDetectMode, mobileChordEditorOpen, setMobileChordEditorOpen]);

  useEffect(() => {
    const startMax = Math.max(1, maxFret - (MOBILE_CHORD_INVESTIGATION_WINDOW_SIZE - 1));
    setChordDetectWindowStart((start) => {
      const safeStart = Math.floor(Number(start) || 1);
      return Math.max(1, Math.min(startMax, safeStart));
    });
  }, [maxFret, setChordDetectWindowStart]);

  // --------------------------------------------------------------------------
  // REGLAS DE COHERENCIA DE UI — movidas a useChordBuilderState (E1, E2, E3)
  // --------------------------------------------------------------------------




  // --------------------------------------------------------------------------
  // CARGA DE VOICINGS / DATASET JSON DEL ACORDE PRINCIPAL
  // --------------------------------------------------------------------------

  // Voicings de acordes (digitaciones tocables) desde dataset externo
  const [chordDb, setChordDb] = useState(null);
  const [chordDbKey, setChordDbKey] = useState(null);
  const [chordDbStatus, setChordDbStatus] = useState("idle");
  const [chordDbError, setChordDbError] = useState(null);
  const lastNearVoicingsRef = useRef([null, null, null, null]);
  const skipNearVoicingRefSyncRef = useRef([false, false, false, false]);
  const pendingNearRestoreRef = useRef([
    { active: false, frets: null },
    { active: false, frets: null },
    { active: false, frets: null },
    { active: false, frets: null },
  ]);

  // --------------------------------------------------------------------------
  // ESTADO: ACORDES CERCANOS
  // --------------------------------------------------------------------------

  // ------------------------
  // Acordes (2): acordes cercanos por rango de trastes
  // - Hasta 4 acordes (slot 1 es base)
  // - Calcula digitaciones tocables dentro del rango y ordena por cercanía al acorde base
  // ------------------------
  const [nearWindowStart, setNearWindowStart] = useState(1); // inicio del rango (traste)
  const [nearWindowSize, setNearWindowSize] = useState(6); // tamaño del rango (nº de trastes, incluye inicio)
  const [nearWindowSizeRaw, setNearWindowSizeRaw] = useState("6"); // texto del input, puede estar vacío mientras el usuario edita
  const [nearAutoScaleSync, setNearAutoScaleSync] = useState(true);
  const [nearProgressionId, setNearProgressionId] = useState(DEFAULT_NEAR_PROGRESSION_ID);
  const [nearProgressionStyleId, setNearProgressionStyleId] = useState(DEFAULT_NEAR_PROGRESSION_STYLE_ID);

  // ─── Analizador de tonalidad ─────────────────────────────────────────────────
  const [keyAnalyzerOpen, setKeyAnalyzerOpen] = useState(false);
  const [keyAnalyzerInput, setKeyAnalyzerInput] = useState("");
  const [keyAnalyzerExpandedModal, setKeyAnalyzerExpandedModal] = useState(null);
  const [keyAnalyzerModalScaleIdxs, setKeyAnalyzerModalScaleIdxs] = useState({});
  const [keyAnalyzerKeyScaleIdxs, setKeyAnalyzerKeyScaleIdxs] = useState({});
  const [keyAnalyzerExpandedKeys, setKeyAnalyzerExpandedKeys] = useState({});
  const [keyAnalyzerModalSectionOpen, setKeyAnalyzerModalSectionOpen] = useState(false);

  // Clamp del rango a 0–maxFret
  useEffect(() => {
    const size = Math.max(1, Math.floor(Number(nearWindowSize) || 1));
    const startMax = Math.max(0, maxFret - (size - 1));
    if (size !== nearWindowSize) {
      setNearWindowSize(size);
      setNearWindowSizeRaw(String(size));
    }
    setNearWindowStart((s) => {
      const v = Math.floor(Number(s) || 0);
      return Math.max(0, Math.min(startMax, v));
    });
  }, [nearWindowSize, maxFret]);

  const [nearSlots, setNearSlots] = useState(() => {
    const base = {
      enabled: true,
      family: chordFamily,
      rootPc: chordRootPc,
      quality: chordQuality,
      suspension: chordSuspension,
      structure: chordStructure,
      inversion: "all",
      form: "open",
      positionForm: "open",
      ext7: false,
      ext6: false,
      ext9: false,
      ext11: false,
      ext13: false,
      quartalType: chordQuartalType,
      quartalVoices: chordQuartalVoices,
      quartalSpread: chordQuartalSpread,
      quartalReference: chordQuartalReference,
      quartalScaleName: chordQuartalScaleName,
      guideToneQuality,
      guideToneForm,
      guideToneInversion,
      spellPreferSharps: chordSpellPreferSharps,
      maxDist: 4,
      allowOpenStrings: false,
      selFrets: null,
    };

    const mkEmpty = () => ({
      enabled: false,
      family: "tertian",
      rootPc: chordRootPc,
      quality: "maj",
      suspension: "none",
      structure: "triad",
      inversion: "all",
      form: "open",
      positionForm: "open",
      ext7: false,
      ext6: false,
      ext9: false,
      ext11: false,
      ext13: false,
      quartalType: "pure",
      quartalVoices: "4",
      quartalSpread: "closed",
      quartalReference: "root",
      quartalScaleName: "Mayor",
      guideToneQuality: "maj7",
      guideToneForm: "closed",
      guideToneInversion: "all",
      spellPreferSharps: chordSpellPreferSharps,
      maxDist: 4,
      allowOpenStrings: false,
      selFrets: null,
    });

    return [base, mkEmpty(), mkEmpty(), mkEmpty()];
  });
  const nearSlotsDropEligibilitySignature = useMemo(
    () => nearSlots.map((s) => `${s?.family || "tertian"}|${s?.form}|${s?.structure}|${s?.ext7 ? 1 : 0}|${s?.ext6 ? 1 : 0}|${s?.ext9 ? 1 : 0}|${s?.ext11 ? 1 : 0}|${s?.ext13 ? 1 : 0}`).join(";"),
    [nearSlots]
  );
  const nearSlotsQualitySignature = useMemo(
    () => nearSlots.map((s) => `${s?.family || "tertian"}|${s?.quality}|${s?.suspension}|${s?.structure}|${s?.ext7 ? 1 : 0}|${s?.ext6 ? 1 : 0}|${s?.ext9 ? 1 : 0}|${s?.ext11 ? 1 : 0}|${s?.ext13 ? 1 : 0}|${s?.omit}|${s?.fifth}|${s?.ninth}`).join(";"),
    [nearSlots]
  );

  useEffect(() => {
    setNearSlots((prev) => {
      let changed = false;
      const next = prev.map((slot) => {
        if (!slot) return slot;
        if (String(slot.family || "tertian") !== "tertian") return slot;
        if (!isDropForm(slot.form)) return slot;
        if (isStrictFourNoteDropEligible({
          structure: slot.structure,
          ext7: slot.ext7,
          ext6: slot.ext6,
          ext9: slot.ext9,
          ext11: slot.ext11,
          ext13: slot.ext13,
        })) return slot;
        changed = true;
        return { ...slot, form: slot.positionForm || "closed", inversion: "root", selFrets: null };
      });
      return changed ? next : prev;
    });
  }, [nearSlotsDropEligibilitySignature]);

  useEffect(() => {
    setNearSlots((prev) => {
      let changed = false;
      const next = prev.map((slot) => {
        if (!slot) return slot;
        if (String(slot.family || "tertian") !== "tertian") return slot;
        // Misma regla que Acordes: alteraciones y 6/13 de dim7 coherentes con lo visible.
        // Solo hace explícito lo que ya suena, así que conserva la digitación elegida.
        // La calidad base no se degrada (Semidisminuido/Dominante sin 7ª): el combo
        // muestra la tríada y la base conserva el tipo de 7ª para cuando vuelva.
        const normalization = buildChordStateNormalizationPatch(slot);
        if (Object.keys(normalization).length) {
          changed = true;
          return { ...slot, ...normalization };
        }
        return slot;
      });
      return changed ? next : prev;
    });
  }, [nearSlotsQualitySignature]);

  const [nearBgColors, setNearBgColors] = useState(
    AppStaticData.NEAR_CHORD_SLOT_COLORS.map((c) => c.bg)
  );
  const [clusterTestDots, setClusterTestDots] = useState([
    { x: 35, y: 6, size: 21, color: "#ef4444" },
    { x: 12, y: 14, size: 21, color: "#f59e0b" },
    { x: 57, y: 14, size: 21, color: "#10b981" },
    { x: 34, y: 25, size: 21, color: "#3b82f6" },
  ]);

  const [chordDbCache, setChordDbCache] = useState({}); // key => json
  const [chordDbCacheErr, setChordDbCacheErr] = useState({}); // key => string

  const [chordVoicingFilterLevel, setChordVoicingFilterLevel] = useState("all");

  // --------------------------------------------------------------------------
  // ESTADO: RUTA MUSICAL
  // --------------------------------------------------------------------------

  const route = useRouteFeature({ rootPc, scaleName, scaleIntervals, maxFret, preferSharps });
  const { lab: routeLab, labTuning: routeLabTuning, main: routeMain, mainTuning: routeMainTuning, derived: routeDerived } = route;
  const { routeLabStartCode, setRouteLabStartCode, routeLabEndCode, setRouteLabEndCode, routeLabMaxPerString, setRouteLabMaxPerString, routeLabPickNext, setRouteLabPickNext } = routeLab;
  const { routeLabSwitchWhenSameStringForwardPenalty, setRouteLabSwitchWhenSameStringForwardPenalty, routeLabWorseThanSameStringGoalBase, setRouteLabWorseThanSameStringGoalBase, routeLabWorseThanSameStringGoalScale, setRouteLabWorseThanSameStringGoalScale, routeLabCorridorPenalty, setRouteLabCorridorPenalty, routeLabOvershootNearEndAlt, setRouteLabOvershootNearEndAlt } = routeLabTuning;
  const { routeStartCode, setRouteStartCode, routeEndCode, setRouteEndCode, routeMaxPerString, setRouteMaxPerString, routeMode, setRouteMode, routePickNext, setRoutePickNext } = routeMain;
  const { routePreferNps, setRoutePreferNps, routePreferVertical, setRoutePreferVertical, routeStrictFretDirection, setRouteStrictFretDirection, routeKeepPattern, setRouteKeepPattern, allowPatternSwitch, setAllowPatternSwitch, patternSwitchPenalty, setPatternSwitchPenalty, routeFixedPattern, setRouteFixedPattern } = routeMainTuning;
  const { routeLabResult, routeLabIndexByCell, routeLabText, routeLabDebugLines, routeKeySignature, routeStaffEvents, routeResult, routeIndexByCell, routeLabPickHelpText } = routeDerived;

  // --------------------------------------------------------------------------
  // ESTADO: COLORES Y APARIENCIA
  // --------------------------------------------------------------------------

  // Colores
  const [colors, setColors] = useState({
    root: "#e11d48",
    third: "#0284c7",
    fifth: "#059669",
    other: "#bababa",
    extra: "#f59e0b",
    route: "#a78bfa",
    seventh: "#edbc07",
    sixth: "#d2b7b7",
    ninth: "#c99ed1",
    eleventh: "#b0a2e2",
    thirteenth: "#88f2c9",
  });

  // ── Comparador de escalas ───────────────────────────────────────────────────
  const [scaleCompareRows, setScaleCompareRows] = useState(SCALE_COMPARE_ROW_DEFAULTS);
  const [scaleCompareVisible, setScaleCompareVisible] = useState(SCALE_COMPARE_VISIBLE_DEFAULTS);
  const [showResolutionPoints, setShowResolutionPoints] = useState(false);
  const [resolutionSwapped, setResolutionSwapped] = useState(false);
  const scaleCompareCellRefs = useRef(new Map());
  const scaleCompareMarkerRefs = useRef(new Map());
  const scaleCompareFretboardRef = useRef(null);
  const [scaleCompareArrows, setScaleCompareArrows] = useState([]);

  const [themePageBg, setThemePageBg] = useState("#f7f8f8");
  const [themeObjectBg, setThemeObjectBg] = useState("#ebf2fa");
  const [themeSectionHeaderBg, setThemeSectionHeaderBg] = useState("#c7d8e5");
  const [themeElementBg, setThemeElementBg] = useState("#ffffff");
  const [themeDisabledControlBg, setThemeDisabledControlBg] = useState("#f0f0f0");

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById("root");
    const prevHtmlBg = html.style.backgroundColor;
    const prevHtmlBgImage = html.style.backgroundImage;
    const prevBodyBg = body.style.backgroundColor;
    const prevBodyBgImage = body.style.backgroundImage;
    const prevRootBg = root?.style.backgroundColor || "";
    const prevRootBgImage = root?.style.backgroundImage || "";

    html.style.backgroundColor = themePageBg;
    html.style.backgroundImage = "none";
    body.style.backgroundColor = themePageBg;
    body.style.backgroundImage = "none";
    if (root) {
      root.style.backgroundColor = themePageBg;
      root.style.backgroundImage = "none";
    }

    return () => {
      html.style.backgroundColor = prevHtmlBg;
      html.style.backgroundImage = prevHtmlBgImage;
      body.style.backgroundColor = prevBodyBg;
      body.style.backgroundImage = prevBodyBgImage;
      if (root) {
        root.style.backgroundColor = prevRootBg;
        root.style.backgroundImage = prevRootBgImage;
      }
    };
  }, [themePageBg]);

  // --------------------------------------------------------------------------
  // PERSISTENCIA / EXPORTACIÓN / PRESETS
  // --------------------------------------------------------------------------

  const persistedUiConfig = useMemo(() => ({
    accMode,
    showIntervalsLabel,
    showNotesLabel,
    showKingBoxes,
    kingBoxMode,
    kingBoxColors,
    rootPc,
    harmonyMode,
    scaleRootLetter,
    scaleRootAcc,
    scaleName,
    maxFret,
    showNonScale,
    customInput,
    extraInput,
    showExtra,
    showBoards,
    scaleCompareRows,
    scaleCompareVisible,
    showResolutionPoints,
    chordRootPc,
    chordSpellPreferSharps,
    chordFamily,
    chordQuartalType,
    chordQuartalVoices,
    chordQuartalSpread,
    chordQuartalReference,
    chordQuartalScaleName,
    chordQuartalVoicingIdx,
    chordQuartalSelectedFrets,
    guideToneQuality,
    guideToneForm,
    guideToneInversion,
    guideToneVoicingIdx,
    guideToneSelectedFrets,
    chordQuality,
    chordSuspension,
    chordStructure,
    chordInversion,
    chordForm,
    chordPositionForm,
    chordExt7,
    chordExt6,
    chordExt9,
    chordExt11,
    chordExt13,
    chordOmit,
    chordFifth,
    chordNinth,
    chordVoicingIdx,
    chordSelectedFrets,
    chordMaxDist,
    chordAllowOpenStrings,
    chordKeepZone,
    chordWindowStart,
    chordWindowSize,
    chordVoicingFilterLevel,
    chordDetectMode,
    chordDetectSelectedKeys,
    chordDetectWindowStart,
    chordDetectPrioritizeContext,
    chordDetectPrioritizeContextTouched,
    chordRefNatural,
    chordRefAcc,
    chordRefQuality,
    chordRefEnabled,
    nearWindowStart,
    nearWindowSize,
    nearAutoScaleSync,
    nearProgressionId,
    nearProgressionStyleId,
    nearSlots,
    nearBgColors,
    keyAnalyzerOpen,
    keyAnalyzerInput,
    keyAnalyzerExpandedModal,
    keyAnalyzerModalScaleIdxs,
    keyAnalyzerKeyScaleIdxs,
    keyAnalyzerExpandedKeys,
    keyAnalyzerModalSectionOpen,
    routeStartCode,
    routeEndCode,
    routeMaxPerString,
    routeLabStartCode,
    routeLabEndCode,
    routeLabMaxPerString,
    routeLabSwitchWhenSameStringForwardPenalty,
    routeLabWorseThanSameStringGoalBase,
    routeLabWorseThanSameStringGoalScale,
    routeLabCorridorPenalty,
    routeLabOvershootNearEndAlt,
    routeMode,
    routePreferNps,
    routePreferVertical,
    routeStrictFretDirection,
    routeKeepPattern,
    allowPatternSwitch,
    patternSwitchPenalty,
    routeFixedPattern,
    routePickNext,
    colors,
    themePageBg,
    themeObjectBg,
    themeSectionHeaderBg,
    themeElementBg,
    themeDisabledControlBg,
  }), [
    accMode,
    showIntervalsLabel,
    showNotesLabel,
    showKingBoxes,
    kingBoxMode,
    kingBoxColors,
    rootPc,
    harmonyMode,
    scaleRootLetter,
    scaleRootAcc,
    scaleName,
    maxFret,
    showNonScale,
    customInput,
    extraInput,
    showExtra,
    showBoards,
    scaleCompareRows,
    scaleCompareVisible,
    showResolutionPoints,
    chordRootPc,
    chordSpellPreferSharps,
    chordFamily,
    chordQuartalType,
    chordQuartalVoices,
    chordQuartalSpread,
    chordQuartalReference,
    chordQuartalScaleName,
    chordQuartalVoicingIdx,
    chordQuartalSelectedFrets,
    guideToneQuality,
    guideToneForm,
    guideToneInversion,
    guideToneVoicingIdx,
    guideToneSelectedFrets,
    chordQuality,
    chordSuspension,
    chordStructure,
    chordInversion,
    chordForm,
    chordPositionForm,
    chordExt7,
    chordExt6,
    chordExt9,
    chordExt11,
    chordExt13,
    chordOmit,
    chordFifth,
    chordNinth,
    chordVoicingIdx,
    chordSelectedFrets,
    chordMaxDist,
    chordAllowOpenStrings,
    chordKeepZone,
    chordWindowStart,
    chordWindowSize,
    chordVoicingFilterLevel,
    chordDetectMode,
    chordDetectSelectedKeys,
    chordDetectWindowStart,
    chordDetectPrioritizeContext,
    chordDetectPrioritizeContextTouched,
    chordRefNatural,
    chordRefAcc,
    chordRefQuality,
    chordRefEnabled,
    nearWindowStart,
    nearWindowSize,
    nearAutoScaleSync,
    nearProgressionId,
    nearProgressionStyleId,
    nearSlots,
    nearBgColors,
    keyAnalyzerOpen,
    keyAnalyzerInput,
    keyAnalyzerExpandedModal,
    keyAnalyzerModalScaleIdxs,
    keyAnalyzerKeyScaleIdxs,
    keyAnalyzerExpandedKeys,
    keyAnalyzerModalSectionOpen,
    routeStartCode,
    routeEndCode,
    routeMaxPerString,
    routeLabStartCode,
    routeLabEndCode,
    routeLabMaxPerString,
    routeLabSwitchWhenSameStringForwardPenalty,
    routeLabWorseThanSameStringGoalBase,
    routeLabWorseThanSameStringGoalScale,
    routeLabCorridorPenalty,
    routeLabOvershootNearEndAlt,
    routeMode,
    routePreferNps,
    routePreferVertical,
    routeStrictFretDirection,
    routeKeepPattern,
    allowPatternSwitch,
    patternSwitchPenalty,
    routeFixedPattern,
    routePickNext,
    colors,
    themePageBg,
    themeObjectBg,
    themeSectionHeaderBg,
    themeElementBg,
    themeDisabledControlBg,
  ]);

  const persistedUiPayload = useMemo(() => ({
    version: UI_CONFIG_VERSION,
    appVersion: APP_VERSION,
    config: persistedUiConfig,
  }), [persistedUiConfig]);

  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    try {
      if (typeof window === "undefined") {
        setStorageHydrated(true);
        return;
      }

      const presetRaw = window.localStorage.getItem(UI_PRESETS_STORAGE_KEY);
      if (presetRaw) {
        try {
          setQuickPresets(sanitizePresetCollection(JSON.parse(presetRaw), {
            quickPresetCount: QUICK_PRESET_COUNT,
            uiConfigVersion: UI_CONFIG_VERSION,
            appVersion: APP_VERSION,
          }));
        } catch {
          // Preset corrupto: se ignora y se mantiene el valor por defecto.
        }
      }

      const queuedNotice = window.sessionStorage.getItem(UI_STATUS_SESSION_KEY);
      if (queuedNotice) {
        try {
          const parsedNotice = JSON.parse(queuedNotice);
          if (parsedNotice && typeof parsedNotice === "object") setConfigNotice(parsedNotice);
        } catch {
          // Aviso de sesión corrupto: no debe bloquear la carga de la app.
        }
        window.sessionStorage.removeItem(UI_STATUS_SESSION_KEY);
      }
      const raw = window.localStorage.getItem(UI_STORAGE_KEY);
      if (!raw) {
        setStorageHydrated(true);
        return;
      }

      const parsed = JSON.parse(raw);
      const payload = unwrapPersistedPayload(parsed);

      // Si la versión de la app ha subido respecto a cuando se guardó la config,
      // descartamos la config guardada y arrancamos con los valores por defecto.
      // Leer appVersion de `parsed` (no de `payload`): unwrapPersistedPayload no transfiere ese campo.
      const storedAppVersion = String(parsed.appVersion || "0.0.0");
      if (compareAppVersions(APP_VERSION, storedAppVersion) > 0) {
        window.localStorage.removeItem(UI_STORAGE_KEY);
        setConfigNotice({ type: "info", text: `Actualizado a v${APP_VERSION}. Configuración restablecida.` });
        setStorageHydrated(true);
        return;
      }

      const saved = payload.config || {};
      if (payload.version && payload.version !== UI_CONFIG_VERSION) {
        setConfigNotice({ type: "info", text: `Configuración antigua (v${payload.version}) cargada con saneado.` });
      }

      applyFromConfig(saved);
      if ("showIntervalsLabel" in saved) setShowIntervalsLabel(sanitizeBoolValue(saved.showIntervalsLabel, true));
      if ("showNotesLabel" in saved) setShowNotesLabel(sanitizeBoolValue(saved.showNotesLabel, false));
      if ("showKingBoxes" in saved) setShowKingBoxes(sanitizeBoolValue(saved.showKingBoxes, false));
      if ("kingBoxMode" in saved) setKingBoxMode(sanitizeOneOf(saved.kingBoxMode, ["bb", "albert", "both"], "bb"));
      if (saved.kingBoxColors && typeof saved.kingBoxColors === "object") {
        setKingBoxColors((prev) => ({
          bb: sanitizeColorValue(saved.kingBoxColors.bb, prev.bb),
          albert: sanitizeColorValue(saved.kingBoxColors.albert, prev.albert),
        }));
      }
      if ("maxFret" in saved) setMaxFret(sanitizeNumberValue(saved.maxFret, 15, 12, 24));
      if ("showNonScale" in saved) setShowNonScale(sanitizeBoolValue(saved.showNonScale, false));
      if (saved.showBoards && typeof saved.showBoards === "object") {
        setShowBoards((prev) => normalizeBoardVisibility({
          ...prev,
          scale: sanitizeBoolValue(saved.showBoards.scale, prev.scale),
          // Migración: configs antiguas usaban "patterns", ahora es "scaleCompare"
          scaleCompare: sanitizeBoolValue(saved.showBoards.scaleCompare ?? saved.showBoards.patterns, prev.scaleCompare),
          route: sanitizeBoolValue(saved.showBoards.route, prev.route),
          chords: sanitizeBoolValue(saved.showBoards.chords, prev.chords),
          nearChords: sanitizeBoolValue(saved.showBoards.nearChords, prev.nearChords),
          standards: sanitizeBoolValue(saved.showBoards.standards, prev.standards),
          configuration: sanitizeBoolValue(saved.showBoards.configuration, prev.configuration),
        }));
      }

      if ("chordRootPc" in saved) setChordRootPc(sanitizeNumberValue(saved.chordRootPc, 5, 0, 11));
      if ("chordSpellPreferSharps" in saved) setChordSpellPreferSharps(sanitizeBoolValue(saved.chordSpellPreferSharps, true));
      if ("chordFamily" in saved) setChordFamily(sanitizeOneOf(saved.chordFamily, CHORD_FAMILIES.map((x) => x.value), "tertian"));
      if ("chordQuartalType" in saved) setChordQuartalType(sanitizeOneOf(saved.chordQuartalType, CHORD_QUARTAL_TYPES.map((x) => x.value), "pure"));
      if ("chordQuartalVoices" in saved) setChordQuartalVoices(sanitizeOneOf(String(saved.chordQuartalVoices), CHORD_QUARTAL_VOICES.map((x) => x.value), "4"));
      if ("chordQuartalSpread" in saved) setChordQuartalSpread(sanitizeOneOf(saved.chordQuartalSpread, CHORD_QUARTAL_SPREADS.map((x) => x.value), "closed"));
      if ("chordQuartalReference" in saved) setChordQuartalReference(sanitizeOneOf(saved.chordQuartalReference, CHORD_QUARTAL_REFERENCES.map((x) => x.value), "root"));
      if ("chordQuartalScaleName" in saved) setChordQuartalScaleName(sanitizeOneOf(normalizeScaleName(saved.chordQuartalScaleName), CHORD_QUARTAL_SCALE_NAMES, "Mayor"));
      if ("chordQuartalVoicingIdx" in saved) setChordQuartalVoicingIdx(Math.max(0, sanitizeNumberValue(saved.chordQuartalVoicingIdx, 0, 0, 9999)));
      if ("chordQuartalSelectedFrets" in saved) setChordQuartalSelectedFrets(typeof saved.chordQuartalSelectedFrets === "string" ? saved.chordQuartalSelectedFrets : null);
      if ("guideToneQuality" in saved) setGuideToneQuality(sanitizeOneOf(saved.guideToneQuality, CHORD_GUIDE_TONE_QUALITIES.map((q) => q.value), "maj7"));
      if ("guideToneForm" in saved) setGuideToneForm(sanitizeOneOf(saved.guideToneForm, CHORD_GUIDE_TONE_FORMS.map((x) => x.value), "closed"));
      if ("guideToneInversion" in saved) setGuideToneInversion(sanitizeOneOf(saved.guideToneInversion, CHORD_GUIDE_TONE_INVERSIONS.map((x) => x.value), "all"));
      if ("guideToneVoicingIdx" in saved) setGuideToneVoicingIdx(sanitizeNumberValue(saved.guideToneVoicingIdx, 0, 0, 999));
      if ("guideToneSelectedFrets" in saved) setGuideToneSelectedFrets(typeof saved.guideToneSelectedFrets === "string" ? saved.guideToneSelectedFrets : null);
      if ("chordQuality" in saved) setChordQuality(sanitizeOneOf(saved.chordQuality, CHORD_STORED_QUALITY_VALUES, "maj"));
      if ("chordSuspension" in saved) setChordSuspension(sanitizeOneOf(saved.chordSuspension, ["none", "sus2", "sus4"], "none"));
      if ("chordStructure" in saved) setChordStructure(sanitizeOneOf(saved.chordStructure, CHORD_STRUCTURES.map((s) => s.value), "triad"));
      if ("chordInversion" in saved) setChordInversion(sanitizeOneOf(saved.chordInversion, CHORD_INVERSIONS.map((x) => x.value), "root"));
      if ("chordForm" in saved) {
        const restoredChordForm = sanitizeOneOf(saved.chordForm, CHORD_FORMS.map((x) => x.value), "open");
        setChordForm(restoredChordForm);
        const restoredPosition = "chordPositionForm" in saved
          ? sanitizeOneOf(saved.chordPositionForm, ["closed", "open"], positionFormFromEffectiveForm(restoredChordForm))
          : positionFormFromEffectiveForm(restoredChordForm);
        setChordPositionForm(restoredPosition);
      } else if ("chordPositionForm" in saved) {
        setChordPositionForm(sanitizeOneOf(saved.chordPositionForm, ["closed", "open"], "open"));
      }
      if ("chordExt7" in saved) setChordExt7(sanitizeBoolValue(saved.chordExt7, false));
      if ("chordExt6" in saved) setChordExt6(sanitizeBoolValue(saved.chordExt6, false));
      if ("chordExt9" in saved) setChordExt9(sanitizeBoolValue(saved.chordExt9, false));
      if ("chordExt11" in saved) setChordExt11(sanitizeBoolValue(saved.chordExt11, false));
      if ("chordExt13" in saved) setChordExt13(sanitizeBoolValue(saved.chordExt13, false));
      if ("chordOmit" in saved) setChordOmit(sanitizeOneOf(saved.chordOmit, ["none", "1", "3", "5"], "none"));
      // Alteraciones: ausentes en configuraciones antiguas → valores por defecto de la calidad
      // (E6 las normaliza contra calidad, estructura y omisión ya restauradas).
      {
        // Sin el campo (formato anterior) la quinta es la propia de la calidad
        // guardada: un Semidisminuido antiguo sigue siendo m7(b5), no m7.
        const savedQuality = sanitizeOneOf(saved.chordQuality, CHORD_STORED_QUALITY_VALUES, "maj");
        const savedSuspension = sanitizeOneOf(saved.chordSuspension, ["none", "sus2", "sus4"], "none");
        const qualityFifth = defaultChordFifth(savedQuality, savedSuspension);
        setChordFifth("chordFifth" in saved ? sanitizeOneOf(saved.chordFifth, CHORD_FIFTH_VALUES, qualityFifth) : qualityFifth);
      }
      if ("chordNinth" in saved) setChordNinth(sanitizeOneOf(saved.chordNinth, CHORD_NINTH_VALUES, "9"));
      if ("chordVoicingIdx" in saved) setChordVoicingIdx(sanitizeNumberValue(saved.chordVoicingIdx, 0, 0, 999));
      if ("chordSelectedFrets" in saved) {
        const restored = typeof saved.chordSelectedFrets === "string" || saved.chordSelectedFrets == null ? saved.chordSelectedFrets : null;
        setChordSelectedFrets(restored);
        pendingChordRestoreRef.current = { active: true, frets: restored };
      }
      if ("chordMaxDist" in saved) setChordMaxDist(sanitizeOneOf(Number(saved.chordMaxDist), [4, 5, 6], 4));
      if ("chordAllowOpenStrings" in saved) setChordAllowOpenStrings(sanitizeBoolValue(saved.chordAllowOpenStrings, false));
      if ("chordKeepZone" in saved) setChordKeepZone(sanitizeBoolValue(saved.chordKeepZone, true));
      // Rango de trastes de Acordes. Sin estos campos (configuraciones antiguas) se
      // conserva el valor inicial: todo el mástil visible, como antes.
      if ("chordWindowStart" in saved) setChordWindowStart(sanitizeNumberValue(saved.chordWindowStart, FULL_NECK_WINDOW.start, 0, 24));
      if ("chordWindowSize" in saved) setChordWindowSize(sanitizeNumberValue(saved.chordWindowSize, FULL_NECK_WINDOW.size, 1, FRET_WINDOW_MAX_SIZE));
      if ("chordVoicingFilterLevel" in saved) setChordVoicingFilterLevel(sanitizeOneOf(saved.chordVoicingFilterLevel, ["all", "habitual", "essential"], "all"));
      if ("chordDetectMode" in saved) setChordDetectMode(sanitizeBoolValue(saved.chordDetectMode, false));
      if ("chordDetectSelectedKeys" in saved && Array.isArray(saved.chordDetectSelectedKeys)) {
        const validKeys = saved.chordDetectSelectedKeys.filter((k) => typeof k === "string" && /^\d:\d{1,2}$/.test(k));
        if (validKeys.length > 0) setChordDetectSelectedKeys(validKeys);
      }
      if ("chordDetectWindowStart" in saved) setChordDetectWindowStart(sanitizeNumberValue(saved.chordDetectWindowStart, 1, 1, 24));
      if ("chordDetectPrioritizeContextTouched" in saved) {
        const restoredTouched = sanitizeBoolValue(saved.chordDetectPrioritizeContextTouched, false);
        setChordDetectPrioritizeContextTouched(restoredTouched);
        if ("chordDetectPrioritizeContext" in saved) {
          setChordDetectPrioritizeContext(sanitizeBoolValue(saved.chordDetectPrioritizeContext, true));
        }
      } else {
        // Legacy configs used false as a default, which broke continuity in the fretboard investigator.
        setChordDetectPrioritizeContext(true);
        setChordDetectPrioritizeContextTouched(false);
      }
      if ("chordRefNatural" in saved) setChordRefNatural(sanitizeOneOf(saved.chordRefNatural, CHORD_REF_NATURAL_LETTERS, "C"));
      if ("chordRefAcc" in saved) setChordRefAcc(sanitizeOneOf(Number(saved.chordRefAcc), [-1, 0, 1], 0));
      if ("chordRefQuality" in saved) setChordRefQuality(sanitizeOneOf(saved.chordRefQuality, CHORD_REF_QUALITIES, "7"));
      if ("chordRefEnabled" in saved) setChordRefEnabled(sanitizeBoolValue(saved.chordRefEnabled, false));

      if ("nearWindowStart" in saved) setNearWindowStart(sanitizeNumberValue(saved.nearWindowStart, 1, 0, 24));
      if ("nearWindowSize" in saved) setNearWindowSize(sanitizeNumberValue(saved.nearWindowSize, 6, 1, 24));
      if ("nearAutoScaleSync" in saved) setNearAutoScaleSync(sanitizeBoolValue(saved.nearAutoScaleSync, true));
      if ("nearProgressionId" in saved) {
        const validId = NEAR_CHORDS_PROGRESSIONS.find((p) => p.id === saved.nearProgressionId)?.id;
        if (validId) setNearProgressionId(validId);
      }
      if ("nearProgressionStyleId" in saved) {
        const validStyleId = NEAR_CHORDS_STYLES.find((s) => s.id === saved.nearProgressionStyleId)?.id;
        if (validStyleId) setNearProgressionStyleId(validStyleId);
      }

      if ("keyAnalyzerOpen" in saved) setKeyAnalyzerOpen(sanitizeBoolValue(saved.keyAnalyzerOpen, false));
      if ("keyAnalyzerInput" in saved && typeof saved.keyAnalyzerInput === "string") setKeyAnalyzerInput(saved.keyAnalyzerInput);
      if ("keyAnalyzerExpandedModal" in saved) setKeyAnalyzerExpandedModal(typeof saved.keyAnalyzerExpandedModal === "string" ? saved.keyAnalyzerExpandedModal : null);
      if (saved.keyAnalyzerModalScaleIdxs && typeof saved.keyAnalyzerModalScaleIdxs === "object" && !Array.isArray(saved.keyAnalyzerModalScaleIdxs)) {
        setKeyAnalyzerModalScaleIdxs(Object.fromEntries(Object.entries(saved.keyAnalyzerModalScaleIdxs).map(([k, v]) => [k, typeof v === "number" ? v : 0])));
      }
      if (saved.keyAnalyzerKeyScaleIdxs && typeof saved.keyAnalyzerKeyScaleIdxs === "object" && !Array.isArray(saved.keyAnalyzerKeyScaleIdxs)) {
        setKeyAnalyzerKeyScaleIdxs(Object.fromEntries(Object.entries(saved.keyAnalyzerKeyScaleIdxs).map(([k, v]) => [k, typeof v === "number" ? v : 0])));
      }
      if (saved.keyAnalyzerExpandedKeys && typeof saved.keyAnalyzerExpandedKeys === "object" && !Array.isArray(saved.keyAnalyzerExpandedKeys)) {
        setKeyAnalyzerExpandedKeys(Object.fromEntries(Object.entries(saved.keyAnalyzerExpandedKeys).filter(([, v]) => typeof v === "boolean")));
      }
      if ("keyAnalyzerModalSectionOpen" in saved) setKeyAnalyzerModalSectionOpen(sanitizeBoolValue(saved.keyAnalyzerModalSectionOpen, false));
      if (Array.isArray(saved.nearSlots)) {
        pendingNearRestoreRef.current = Array.from({ length: 4 }, (_, i) => ({
          active: true,
          frets: typeof saved.nearSlots[i]?.selFrets === "string" || saved.nearSlots[i]?.selFrets == null ? (saved.nearSlots[i]?.selFrets ?? null) : null,
        }));
        setNearSlots((prev) => prev.map((slot, i) => sanitizeNearSlotValue(saved.nearSlots[i], slot)));
      }
      if (Array.isArray(saved.nearBgColors)) {
        setNearBgColors((prev) => prev.map((c, i) => sanitizeColorValue(saved.nearBgColors[i], c)));
      }

      if ("routeStartCode" in saved && typeof saved.routeStartCode === "string") setRouteStartCode(saved.routeStartCode);
      if ("routeEndCode" in saved && typeof saved.routeEndCode === "string") setRouteEndCode(saved.routeEndCode);
      if ("routeMaxPerString" in saved) setRouteMaxPerString(sanitizeNumberValue(saved.routeMaxPerString, 4, 1, 5));
      if ("routeLabStartCode" in saved && typeof saved.routeLabStartCode === "string") setRouteLabStartCode(saved.routeLabStartCode);
      if ("routeLabEndCode" in saved && typeof saved.routeLabEndCode === "string") setRouteLabEndCode(saved.routeLabEndCode);
      if ("routeLabMaxPerString" in saved) setRouteLabMaxPerString(sanitizeNumberValue(saved.routeLabMaxPerString, 4, 1, 5));
      if ("routeLabSwitchWhenSameStringForwardPenalty" in saved) setRouteLabSwitchWhenSameStringForwardPenalty(sanitizeNumberValue(saved.routeLabSwitchWhenSameStringForwardPenalty, ROUTE_LAB_DEFAULT_TUNING.switchWhenSameStringForwardPenalty, 0, 12));
      if ("routeLabWorseThanSameStringGoalBase" in saved) setRouteLabWorseThanSameStringGoalBase(sanitizeNumberValue(saved.routeLabWorseThanSameStringGoalBase, ROUTE_LAB_DEFAULT_TUNING.worseThanSameStringGoalBase, 0, 12));
      if ("routeLabWorseThanSameStringGoalScale" in saved) setRouteLabWorseThanSameStringGoalScale(sanitizeNumberValue(saved.routeLabWorseThanSameStringGoalScale, ROUTE_LAB_DEFAULT_TUNING.worseThanSameStringGoalScale, 0, 6));
      if ("routeLabCorridorPenalty" in saved) setRouteLabCorridorPenalty(sanitizeNumberValue(saved.routeLabCorridorPenalty, ROUTE_LAB_DEFAULT_TUNING.corridorPenalty, 0, 4));
      if ("routeLabOvershootNearEndAlt" in saved) setRouteLabOvershootNearEndAlt(sanitizeNumberValue(saved.routeLabOvershootNearEndAlt, ROUTE_LAB_DEFAULT_TUNING.overshootNearEndAlt, 0, 16));
      if ("routeMode" in saved) setRouteMode(sanitizeOneOf(saved.routeMode, ["auto", "free", "pos", "nps", "penta", "caged"], "auto"));
      if ("routePreferNps" in saved) setRoutePreferNps(sanitizeBoolValue(saved.routePreferNps, true));
      if ("routePreferVertical" in saved) setRoutePreferVertical(sanitizeBoolValue(saved.routePreferVertical, false));
      if ("routeStrictFretDirection" in saved) setRouteStrictFretDirection(sanitizeBoolValue(saved.routeStrictFretDirection, false));
      if ("routeKeepPattern" in saved) setRouteKeepPattern(sanitizeBoolValue(saved.routeKeepPattern, false));
      if ("allowPatternSwitch" in saved) setAllowPatternSwitch(sanitizeBoolValue(saved.allowPatternSwitch, true));
      if ("patternSwitchPenalty" in saved) setPatternSwitchPenalty(sanitizeNumberValue(saved.patternSwitchPenalty, 2, 0, 6));
      if ("routeFixedPattern" in saved && typeof saved.routeFixedPattern === "string") setRouteFixedPattern(saved.routeFixedPattern);
      if ("routePickNext" in saved) setRoutePickNext(sanitizeOneOf(saved.routePickNext, ["start", "end"], "start"));

      if (saved.colors && typeof saved.colors === "object") {
        setColors((prev) => ({
          ...prev,
          root: sanitizeColorValue(saved.colors.root, prev.root),
          third: sanitizeColorValue(saved.colors.third, prev.third),
          fifth: sanitizeColorValue(saved.colors.fifth, prev.fifth),
          other: sanitizeColorValue(saved.colors.other, prev.other),
          extra: sanitizeColorValue(saved.colors.extra, prev.extra),
          route: sanitizeColorValue(saved.colors.route, prev.route),
          seventh: sanitizeColorValue(saved.colors.seventh, prev.seventh),
          sixth: sanitizeColorValue(saved.colors.sixth, prev.sixth),
          ninth: sanitizeColorValue(saved.colors.ninth, prev.ninth),
          eleventh: sanitizeColorValue(saved.colors.eleventh, prev.eleventh),
          thirteenth: sanitizeColorValue(saved.colors.thirteenth, prev.thirteenth),
        }));
      }
      // Restaurar estado del Comparador de escalas
      {
        const norm = normalizeScaleCompareConfig(saved);
        setScaleCompareRows(norm.rows);
        setScaleCompareVisible(norm.visible);
        setShowResolutionPoints(norm.showResolutionPoints);
      }
      if ("themePageBg" in saved) setThemePageBg(sanitizeColorValue(saved.themePageBg, "#f7f8f8"));
      if ("themeObjectBg" in saved) setThemeObjectBg(sanitizeColorValue(saved.themeObjectBg, "#ebf2fa"));
      if ("themeSectionHeaderBg" in saved) setThemeSectionHeaderBg(sanitizeColorValue(saved.themeSectionHeaderBg, "#c7d8e5"));
      if ("themeElementBg" in saved) setThemeElementBg(sanitizeColorValue(saved.themeElementBg, "#ffffff"));
      if ("themeDisabledControlBg" in saved) setThemeDisabledControlBg(sanitizeColorValue(saved.themeDisabledControlBg, "#f0f0f0"));
    } catch {
      setConfigNotice({ type: "error", text: "Configuración guardada inválida. Se usaron valores seguros." });
    } finally {
      setStorageHydrated(true);
    }
  }, []);
  /* eslint-enable react-hooks/exhaustive-deps */

  useEffect(() => {
    if (!storageHydrated) return;
    try {
      if (typeof window === "undefined") return;
      window.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(persistedUiPayload));
    } catch {
      // Si localStorage falla, la sesión puede continuar sin persistencia.
    }
  }, [storageHydrated, persistedUiPayload]);

  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      window.localStorage.setItem(UI_PRESETS_STORAGE_KEY, JSON.stringify(quickPresets));
    } catch {
      // Si localStorage falla, los presets solo se mantienen en memoria.
    }
  }, [quickPresets]);

  useEffect(() => {
    if (!configNotice) return;
    const t = window.setTimeout(() => setConfigNotice(null), 3500);
    return () => window.clearTimeout(t);
  }, [configNotice]);

  function queueReloadNotice(type, text) {
    try {
      if (typeof window === "undefined") return;
      window.sessionStorage.setItem(UI_STATUS_SESSION_KEY, JSON.stringify({ type, text }));
    } catch {
      // Si sessionStorage falla, simplemente no se muestra aviso tras recargar.
    }
  }

  function exportUiConfig() {
    try {
      const raw = JSON.stringify(persistedUiPayload, null, 2);
      const blob = new Blob([raw], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = buildConfigExportFilename();
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setConfigNotice({ type: "success", text: "Configuración exportada." });
    } catch {
      setConfigNotice({ type: "error", text: "No pude exportar la configuración." });
    }
  }

  function importUiConfigFromFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = String(reader.result || "");
        const payload = parseImportedConfigText(raw, {
          uiConfigVersion: UI_CONFIG_VERSION,
          appVersion: APP_VERSION,
        });
        if (typeof window === "undefined") return;
        window.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(payload));
        queueReloadNotice("success", "Configuración importada.");
        window.location.reload();
      } catch (e) {
        const msg = `No pude importar la configuración: ${String(e?.message || e)}`;
        setConfigNotice({ type: "error", text: msg });
        if (typeof window !== "undefined") window.alert(msg);
      }
    };
    reader.readAsText(file);
  }

  function resetUiConfig() {
    try {
      if (typeof window === "undefined") return;
      const ok = window.confirm("Se borrará la configuración guardada y se recargará la página. ¿Continuar?");
      if (!ok) return;
      window.localStorage.removeItem(UI_STORAGE_KEY);
      queueReloadNotice("info", "Configuración restablecida.");
      window.location.reload();
    } catch {
      // El usuario puede cancelar o el navegador puede bloquear la recarga.
    }
  }

  function saveQuickPreset(slotIdx) {
    try {
      if (typeof window === "undefined") return;
      const currentName = quickPresets[slotIdx]?.name || `Preset ${slotIdx + 1}`;
      const asked = window.prompt(`Nombre para el preset ${slotIdx + 1}:`, currentName);
      if (asked === null) return;
      const name = cleanUiText(asked) || `Preset ${slotIdx + 1}`;
      setQuickPresets((prev) => {
        const next = [...prev];
        next[slotIdx] = {
          name,
          savedAt: new Date().toISOString(),
          payload: persistedUiPayload,
        };
        return next;
      });
      setConfigNotice({ type: "success", text: `Preset ${slotIdx + 1} guardado.` });
    } catch {
      setConfigNotice({ type: "error", text: "No pude guardar el preset." });
    }
  }

  function loadQuickPreset(slotIdx) {
    try {
      const preset = quickPresets[slotIdx];
      if (!preset?.payload) {
        setConfigNotice({ type: "error", text: `El preset ${slotIdx + 1} está vacío.` });
        return;
      }
      if (typeof window === "undefined") return;
      window.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(preset.payload));
      queueReloadNotice("success", `Preset ${slotIdx + 1} cargado.`);
      window.location.reload();
    } catch {
      setConfigNotice({ type: "error", text: "No pude cargar el preset." });
    }
  }

  // --------------------------------------------------------------------------
  // CÁLCULOS DERIVADOS: ESCALA ACTIVA, PCS Y DELETREO
  // --------------------------------------------------------------------------

  useEffect(() => {
    const root = appRootRef.current;
    if (!root) return;

    const controls = root.querySelectorAll("select, input, button");
    controls.forEach((el) => {
      const title = cleanUiText(el.getAttribute("title"));
      if (title) return;
      const inferred = inferControlTitle(el);
      if (inferred) el.setAttribute("title", inferred);
    });
  });

  const _noteOptions = useMemo(() => {
    const list = preferSharps ? NOTES_SHARP : NOTES_FLAT;
    return list.map((n, i) => ({ label: n, pc: i }));
  }, [preferSharps]);

  // --------------------------------------------------------------------------
  // CÁLCULOS DERIVADOS: ACORDE PRINCIPAL
  // --------------------------------------------------------------------------

  const _chordNoteOptions = useMemo(() => {
    const list = chordPreferSharps ? NOTES_SHARP : NOTES_FLAT;
    return list.map((n, i) => ({ label: n, pc: i }));
  }, [chordPreferSharps]);

  const chordQuartalDegreeText = useMemo(() => {
    if (chordQuartalReference !== "scale") return "";
    return fnBuildQuartalDegreeLabel(activeQuartalVoicing?.quartalDegree);
  }, [chordQuartalReference, activeQuartalVoicing]);

  const chordQuartalUiText = useMemo(() => {
    const voicesLabel = CHORD_QUARTAL_VOICES.find((x) => x.value === chordQuartalVoices)?.label || "4 voces";
    const spreadLabel = CHORD_QUARTAL_SPREADS.find((x) => x.value === chordQuartalSpread)?.label || "Cerrado";
    const tonicName = pcToName(chordRootPc, chordPreferSharps);
    const referenceLabel = chordQuartalReference === "scale"
      ? `Diatónico a la escala ${chordQuartalScaleName} de ${tonicName}`
      : `Desde raíz de ${tonicName}`;
    const degreeText = chordQuartalDegreeText ? ` · ${chordQuartalDegreeText}` : "";
    return `${voicesLabel} · ${spreadLabel} · ${referenceLabel}${degreeText}`;
  }, [chordQuartalVoices, chordQuartalSpread, chordQuartalReference, chordQuartalScaleName, chordQuartalDegreeText, chordRootPc, chordPreferSharps]);

  const chordQuartalStepText = useMemo(() => {
    if (!activeQuartalVoicing?.quartalSteps?.length) return "";
    return activeQuartalVoicing.quartalSteps.map((v) => (v === 6 ? "A4" : "4J")).join(" · ");
  }, [activeQuartalVoicing]);

  const chordQuartalBadgeItems = useMemo(() => {
    const orderedPcs = Array.isArray(activeQuartalVoicing?.quartalOrderedPcs) && activeQuartalVoicing.quartalOrderedPcs.length
      ? activeQuartalVoicing.quartalOrderedPcs
      : (Array.isArray(chordQuartalPitchSets?.[0]?.pcs) ? chordQuartalPitchSets[0].pcs : []);

    return orderedPcs.map((pc) => {
      const interval = mod12(pc - chordQuartalCurrentRootPc);
      const degreeRaw = intervalToSimpleChordDegreeToken(interval);
      return {
        note: spellNoteFromChordInterval(chordQuartalCurrentRootPc, interval, chordPreferSharps),
        degree: formatChordBadgeDegree(degreeRaw),
        role: chordBadgeRoleFromDegreeLabel(degreeRaw, interval),
      };
    });
  }, [activeQuartalVoicing, chordQuartalPitchSets, chordQuartalCurrentRootPc, chordPreferSharps]);

  const chordQuartalBassNote = useMemo(() => {
    if (activeQuartalVoicing?.bassPc == null) return null;
    const interval = mod12(activeQuartalVoicing.bassPc - chordQuartalCurrentRootPc);
    return spellNoteFromChordInterval(chordQuartalCurrentRootPc, interval, chordPreferSharps);
  }, [activeQuartalVoicing, chordQuartalCurrentRootPc, chordPreferSharps]);

  const guideToneBadgeItems = useMemo(() => {
    return guideToneDef.intervals.map((interval, idx) => {
      const degreeRaw = guideToneDef.degreeLabels[idx] || intervalToSimpleChordDegreeToken(interval);
      return {
        note: spellNoteFromChordInterval(chordRootPc, interval, chordPreferSharps),
        degree: formatChordBadgeDegree(degreeRaw),
        role: chordBadgeRoleFromDegreeLabel(degreeRaw, interval),
      };
    });
  }, [guideToneDef, chordRootPc, chordPreferSharps]);

  const guideToneBassNote = useMemo(() => {
    if (activeGuideToneVoicing?.bassPc != null) {
      return spellNoteFromChordInterval(chordRootPc, mod12(activeGuideToneVoicing.bassPc - chordRootPc), chordPreferSharps);
    }
    const bassInterval = guideToneBassIntervalsForSelection(guideToneDef, guideToneInversion === "all" ? "root" : guideToneInversion)[0] ?? 0;
    return spellNoteFromChordInterval(chordRootPc, bassInterval, chordPreferSharps);
  }, [activeGuideToneVoicing, chordRootPc, chordPreferSharps, guideToneDef, guideToneInversion]);


  const chordPcToSpelledName = useCallback((pc) => {
    const interval = mod12(pc - chordRootPc);
    const idx = chordIntervals.findIndex((x) => mod12(x) === interval);
    return idx >= 0 ? chordSpelledNotes[idx] : pcToName(pc, chordPreferSharps);
  }, [chordRootPc, chordIntervals, chordSpelledNotes, chordPreferSharps]);

  const _chordPcs = useMemo(() => new Set(chordIntervals.map((i) => mod12(chordRootPc + i))), [chordIntervals, chordRootPc]);
  const chordDbExpectedKey = useMemo(() => {
    if (chordStructure !== "chord" || !chordSuffix) return null;
    return buildChordDbCacheKey(chordDbKeyNameFromPc(chordRootPc), chordSuffix);
  }, [chordRootPc, chordStructure, chordSuffix]);

  // Carga de digitaciones tocables (voicings)
  // Solo se necesita JSON cuando la estructura es "Acorde" (voicings completos).
  useEffect(() => {
    if (!showBoards.chords) return;

    if (chordStructure !== "chord") {
      setChordDb(null);
      setChordDbKey(null);
      setChordDbStatus("skipped");
      setChordDbError(null);
      return;
    }

    if (!chordCanUseJsonCatalog({
      quality: chordQuality,
      suspension: chordSuspension,
      structure: chordStructure,
      ext7: chordExt7,
      ext6: chordExt6,
      ext9: chordExt9,
      ext11: chordExt11,
      ext13: chordExt13,
      omit: chordOmit,
      fifth: chordFifth,
      ninth: chordNinth,
    })) {
      setChordDb(null);
      setChordDbKey(null);
      setChordDbStatus("skipped");
      setChordDbError(null);
      return;
    }

    const suffix = chordSuffix;
    if (!suffix) {
      setChordDb(null);
      setChordDbKey(null);
      setChordDbStatus("error");
      setChordDbError("No hay digitaciones para esta combinación (p.ej. menor add9 sin 7).");
      return;
    }

    let alive = true;
    const keyName = chordDbKeyNameFromPc(chordRootPc);
    const urlRel = chordDbUrl(keyName, suffix);

    (async () => {
      try {
        setChordDbStatus("loading");
        setChordDb(null);
        setChordDbKey(null);
        setChordDbError(null);

        const { json } = await fetchChordDbJsonWithFallback(urlRel);
        if (!alive) return;
        setChordDb(json);
        setChordDbKey(chordDbExpectedKey);
        setChordDbStatus("ready");
      } catch (e) {
        if (!alive) return;
        setChordDb(null);
        setChordDbKey(null);
        setChordDbStatus("error");
        setChordDbError(String(e?.message || e));
      }
    })();

    return () => {
      alive = false;
    };
  }, [showBoards.chords, chordRootPc, chordQuality, chordSuspension, chordSuffix, chordStructure, chordExt7, chordExt6, chordExt9, chordExt11, chordExt13, chordOmit, chordFifth, chordNinth, chordDbExpectedKey]);

  // "skipped" ocurre cuando el acorde anterior no usaba catálogo JSON (ej. m(maj7) -> menor/dim).
  // En ese render chordDb=null pero el nuevo plan ya exige json, por lo que hay que inhibir el
  // mensaje vacío hasta que la carga termine. Solo "ready" y "error" son estados resueltos.
  const chordVoicingsResolving = chordEnginePlan.generator === "json"
    && ((chordDbStatus !== "ready" && chordDbStatus !== "error") || (chordDbStatus === "ready" && chordDbKey !== chordDbExpectedKey));

  const ensureChordDbCatalogVoicings = useCallback(
    (params) => lookupChordCatalogVoicings({
      ...params,
      preferSharps: chordPreferSharps,
      cache: chordDbCache,
      cacheErr: chordDbCacheErr,
      onCacheSet: (key, json) => setChordDbCache((prev) => ({ ...prev, [key]: json })),
    }),
    [chordDbCache, chordDbCacheErr, chordPreferSharps, setChordDbCache]
  );

  // Pre-carga de JSON para Acordes (2) cuando algún slot está en modo "Acorde"
  useEffect(() => {
    if (!showBoards.nearChords) return;

    const needed = [];
    for (let i = 0; i < nearSlots.length; i++) {
      const s = nearSlots[i];
      if (!s?.enabled) continue;
      if (String(s.family || "tertian") !== "tertian") continue;
      if (s.structure !== "chord") continue;
      if (!chordCanUseJsonCatalog({
        quality: s.quality,
        suspension: s.suspension || "none",
        structure: s.structure,
        ext7: !!s.ext7,
        ext6: !!s.ext6,
        ext9: !!s.ext9,
        ext11: !!s.ext11,
        ext13: !!s.ext13,
        omit: s.omit || "none",
        fifth: s.fifth,
        ninth: s.ninth,
      })) continue;

      const suffix = chordSuffixFromUI({
        quality: s.quality,
        suspension: s.suspension || "none",
        structure: s.structure,
        ext7: s.ext7,
        ext6: s.ext6,
        ext9: s.ext9,
        ext11: s.ext11,
        ext13: s.ext13,
      });

      if (!suffix) continue;
      const keyName = chordDbKeyNameFromPc(s.rootPc);
      const urlRel = chordDbUrl(keyName, suffix);
      const cacheKey = buildChordDbCacheKey(keyName, suffix);
      if (chordDbCache[cacheKey] || chordDbCacheErr[cacheKey]) continue;
      needed.push({ cacheKey, urlRel });
    }

    if (!needed.length) return;

    let alive = true;
    (async () => {
      for (const it of needed) {
        try {
          const { json } = await fetchChordDbJsonWithFallback(it.urlRel);
          if (!alive) return;
          setChordDbCache((prev) => ({ ...prev, [it.cacheKey]: json }));
        } catch (e) {
          if (!alive) return;
          setChordDbCacheErr((prev) => ({ ...prev, [it.cacheKey]: String(e?.message || e) }));
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, [showBoards.nearChords, nearSlots, chordDbCache, chordDbCacheErr]);

  // --------------------------------------------------------------------------
  // CÁLCULOS DERIVADOS: VOICINGS DEL ACORDE PRINCIPAL
  // --------------------------------------------------------------------------

  const { chordVoicings, chordVoicingsTotalCount } = useMemo(() => {
    const plan = chordEnginePlan;
    const inversionChoices = concreteInversionsForSelection(plan.inversion, plan.ui?.allowThirdInversion);
    const selectedBassIntervals = bassIntervalsForSelection(plan);
    const rootCandidates = symmetricRootCandidatesForPlan(plan);
    const finalizeMainVoicings = (list) => {
      const base = dedupeAndSortVoicings(list);
      if (!chordAllowOpenStrings) return base.filter((v) => !voicingHasOpenStrings(v));
      const allowedIntervals = new Set((plan.intervals || []).map(mod12));
      const requiredIntervals = new Set((plan.intervals || []).map(mod12));

      if (plan.structure === "chord") {
        return augmentVoicingsWithChordToneDuplicatesInWindow({
          voicings: base,
          rootPc: plan.rootPc,
          allowedIntervals,
          requiredIntervals,
          allowedBassIntervals: selectedBassIntervals,
          nearFrom: 0,
          nearTo: maxFret,
          maxFret,
          maxSpan: chordMaxDist,
        });
      }

      const exactNoteCount = allowedIntervals.size;
      if (exactNoteCount < 3 || exactNoteCount > 4) return base;

      return augmentExactVoicingsWithOpenSubstitutions({
        voicings: base,
        rootPc: plan.rootPc,
        allowedIntervals,
        requiredIntervals,
        allowedBassIntervals: selectedBassIntervals,
        nearFrom: 0,
        nearTo: maxFret,
        maxFret,
        maxSpan: chordMaxDist,
        exactNoteCount,
      });
    };

    if (plan.generator === "triad") {
      const tri = dedupeAndSortVoicings(rootCandidates.flatMap((rootCandidate) =>
        inversionChoices.flatMap((inv) =>
          filterVoicingsByForm(generateTriadVoicings({
            rootPc: rootCandidate,
            thirdOffset: plan.thirdOffset,
            fifthOffset: plan.fifthOffset,
            inversion: inv,
            maxFret,
            maxSpan: chordMaxDist,
          }), plan.form).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, rootCandidate))
        )
      ));
      const finalTri = finalizeMainVoicings(tri);
      return { chordVoicings: finalTri.slice(0, MAX_VOICING_OPTIONS) /* safety cap only */, chordVoicingsTotalCount: finalTri.length };
    }

    if (plan.generator === "drop") {
      if (plan.topVoiceOffset == null) return { chordVoicings: [], chordVoicingsTotalCount: 0 };
      const tet = dedupeAndSortVoicings(rootCandidates.flatMap((rootCandidate) =>
        inversionChoices.flatMap((inv) =>
          generateDropTetradVoicings({
            rootPc: rootCandidate,
            thirdOffset: plan.thirdOffset,
            fifthOffset: plan.fifthOffset,
            seventhOffset: plan.topVoiceOffset,
            form: plan.form,
            inversion: inv,
            maxFret,
            maxSpan: chordMaxDist,
          }).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, rootCandidate))
        )
      ));
      const finalTet = finalizeMainVoicings(tet);
      return { chordVoicings: finalTet.slice(0, MAX_VOICING_OPTIONS) /* safety cap only */, chordVoicingsTotalCount: finalTet.length };
    }

    if (plan.generator === "tetrad") {
      const tet = plan.form === "open"
        ? buildOpenSupersetTetradVoicings({
            rootCandidates,
            inversionChoices,
            plan,
            maxFret,
            maxSpan: chordMaxDist,
          })
        : (() => {
            const topVoiceOffset = plan.topVoiceOffset;
            if (topVoiceOffset == null) return [];
            return dedupeAndSortVoicings(rootCandidates.flatMap((rootCandidate) =>
              inversionChoices.flatMap((inv) =>
                filterVoicingsByForm(generateTetradVoicings({
                  rootPc: rootCandidate,
                  thirdOffset: plan.thirdOffset,
                  fifthOffset: plan.fifthOffset,
                  seventhOffset: topVoiceOffset,
                  inversion: inv,
                  maxFret,
                  maxSpan: chordMaxDist,
                }), plan.form).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, rootCandidate))
              )
            ));
          })();
      const finalTet = finalizeMainVoicings(tet);
      return { chordVoicings: finalTet.slice(0, MAX_VOICING_OPTIONS) /* safety cap only */, chordVoicingsTotalCount: finalTet.length };
    }

    if (plan.generator === "exact") {
      const multi = dedupeAndSortVoicings(selectedBassIntervals.flatMap((bassInterval) => generateExactIntervalChordVoicings({
        rootPc: plan.rootPc,
        intervals: plan.intervals,
        bassInterval,
        maxFret,
        maxSpan: chordMaxDist,
      }).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, plan.rootPc))));
      const finalMulti = finalizeMainVoicings(multi);
      return { chordVoicings: finalMulti.slice(0, MAX_VOICING_OPTIONS) /* safety cap only */, chordVoicingsTotalCount: finalMulti.length };
    }

    if (plan.generator === "json") {
      if (chordDbKey !== chordDbExpectedKey) return { chordVoicings: [], chordVoicingsTotalCount: 0 };
      if (!chordDb?.positions?.length) return { chordVoicings: [], chordVoicingsTotalCount: 0 };

      const allowed = new Set(plan.intervals.map(mod12));
      const required = new Set(plan.intervals.map(mod12));

      const outStrict = [];
      const outLoose = [];
      const seen = new Set();

      const _catPositions = chordDb.positions || [];
      for (let _pi = 0; _pi < _catPositions.length; _pi++) {
        const p = _catPositions[_pi];
        const fretsLH = parseChordDbFretsString(p?.frets);
        if (!fretsLH) continue;
        const v = buildVoicingFromFretsLH({ fretsLH, rootPc: plan.rootPc, maxFret });
        if (!v || !isErgonomicVoicing(v, chordMaxDist)) continue;

        const extraOk = new Set([2, 5, 9, 10, 11]);
        let invalid = false;
        let extraCount = 0;
        for (const r of v.relIntervals) {
          if (!allowed.has(r)) {
            if (extraOk.has(r)) extraCount++;
            else {
              invalid = true;
              break;
            }
          }
        }
        if (invalid) continue;
        for (const r of required) {
          if (!v.relIntervals.has(r)) {
            invalid = true;
            break;
          }
        }
        if (invalid) continue;

        const bi = mod12(v.bassPc - plan.rootPc);
        const key = `${v.frets}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const item = { ...v, _extra: extraCount, _catalogIdx: _pi };
        if (selectedBassIntervals.includes(bi)) outStrict.push(item);
        else if (plan.inversion !== "all") outLoose.push(item);
      }

      let list;
      if (outStrict.length) {
        list = outStrict;
      } else if (plan.inversion !== "root" && plan.inversion !== "all" && selectedBassIntervals.length === 1) {
        // DB no tiene voicings para esta inversión: generar algorítmicamente con el bajo correcto.
        list = dedupeAndSortVoicings(generateExactIntervalChordVoicings({
          rootPc: plan.rootPc,
          intervals: plan.intervals,
          bassInterval: selectedBassIntervals[0],
          maxFret,
          maxSpan: chordMaxDist,
        }).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, plan.rootPc)));
      } else if (outLoose.length) {
        list = outLoose;
      } else {
        // DB agotado (ningún voicing completo tras el filtro estricto): fallback exacto con raíz.
        list = dedupeAndSortVoicings(generateExactIntervalChordVoicings({
          rootPc: plan.rootPc,
          intervals: plan.intervals,
          bassInterval: selectedBassIntervals[0] ?? 0,
          maxFret,
          maxSpan: chordMaxDist,
        }).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, plan.rootPc)));
      }

      // Acordes extendidos/chord: complementar DB con generación algorítmica para
      // capturar voicings de posición baja que el DB no contiene (ej. x76777 para E9).
      if (plan.layer === "extended" || plan.layer === "chord") {
        const algoVoicings = dedupeAndSortVoicings(
          generateExactIntervalChordVoicings({
            rootPc: plan.rootPc,
            intervals: plan.intervals,
            bassInterval: selectedBassIntervals[0] ?? 0,
            maxFret,
            maxSpan: chordMaxDist,
          }).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, plan.rootPc))
        );
        const seenFrets = new Set((list || []).map((v) => v.frets));
        for (const v of algoVoicings) {
          if (!seenFrets.has(v.frets)) {
            list = list || [];
            list.push({ ...v, _extra: 0 });
          }
        }
      }

      list.sort((a, b) => ((a._extra ?? 0) - (b._extra ?? 0)) || (a.minFret - b.minFret) || (a.span - b.span) || (a.maxFret - b.maxFret));
      const finalJson = finalizeMainVoicings(list);
      return { chordVoicings: finalJson.slice(0, MAX_VOICING_OPTIONS) /* safety cap only */, chordVoicingsTotalCount: finalJson.length };
    }

    return { chordVoicings: [], chordVoicingsTotalCount: 0 };
  }, [chordEnginePlan, chordDb, chordDbKey, chordDbExpectedKey, chordMaxDist, chordAllowOpenStrings, maxFret]);

  const {
    chordVoicingsDisplay,
    chordVoicingsFiltered,
    chordVoicingsOutOfRange,
    chordResolvedSelection,
    activeChordVoicing,
  } = useChordBuilderTertianSelectionBlock({
    chordVoicings,
    chordCopiedEntry,
    currentChordCopyFingerprint,
    chordVoicingIdx,
    setChordVoicingIdx,
    chordSelectedFrets,
    setChordSelectedFrets,
    chordRootPc,
    maxFret,
    storageHydrated,
    lastChordVoicingRef,
    skipChordVoicingRefSyncRef,
    pendingChordRestoreRef,
    chordKeepZone,
    chordVoicingFilterLevel,
    // En móvil (sin controles de rango) no se filtra por rango.
    chordFretWindow: chordFretWindowFilter,
  });

  // Voicing de vista previa: mientras la chord DB carga asíncronamente y activeChordVoicing es null,
  // reconstruye el voicing guardado (chordSelectedFrets) para que el mástil no aparezca en blanco.
  const chordActiveVoicingDisplay = useMemo(() => {
    if (activeChordVoicing) return activeChordVoicing;
    if (!chordVoicingsResolving || !chordSelectedFrets) return null;
    const fretsLH = parseChordDbFretsString(chordSelectedFrets);
    if (!fretsLH) return null;
    return buildVoicingFromFretsLH({ fretsLH, rootPc: chordRootPc, maxFret });
  }, [activeChordVoicing, chordVoicingsResolving, chordSelectedFrets, chordRootPc, maxFret]);

  useChordBuilderPendingCopyResolutionSync({
    storageHydrated,
    chordSelectedFrets,
    chordStructure,
    setChordStructure,
    chordAllowOpenStrings,
    setChordAllowOpenStrings,
    pendingChordCopyResolutionRef,
  });

  useChordBuilderAsyncCopyFallbackSync({
    storageHydrated,
    chordCopyNotice,
    chordSelectedFrets,
    chordStructure,
    setChordStructure,
    chordAllowOpenStrings,
    setChordAllowOpenStrings,
    chordRootPc,
    chordQuality,
    chordSuspension,
    chordExt7,
    chordExt6,
    chordExt9,
    chordExt11,
    chordExt13,
    chordOmit,
    chordFifth,
    chordNinth,
    chordBassPc,
    maxFret,
    ensureChordDbCatalogVoicings,
  });

  useChordBuilderTertianVoicingRefSync({
    storageHydrated,
    chordResolvedSelection,
    lastChordVoicingRef,
    skipChordVoicingRefSyncRef,
  });

  // --------------------------------------------------------------------------
  // CÁLCULOS DERIVADOS: DETECCIÓN DE ACORDES EN MÁSTIL
  // --------------------------------------------------------------------------

  const refChordDisplayName = useMemo(() => {
    if (!chordRefEnabled) return null;
    const refAccStr = chordRefAcc === -1 ? "b" : chordRefAcc === 1 ? "#" : "";
    const refQualitySuffix = { Mayor: "", maj7: "maj7", "7": "7", menor: "m", m7: "m7", "m7(b5)": "m7(b5)", dim: "dim", dim7: "dim7", sus4: "sus4", "7sus4": "7sus4" }[chordRefQuality] ?? chordRefQuality;
    return `${chordRefNatural}${refAccStr}${refQualitySuffix}`;
  }, [chordRefEnabled, chordRefNatural, chordRefAcc, chordRefQuality]);

  useEffect(() => {
    if (!chordDetectMode) setChordDetectClearMinHeight(null);
  }, [chordDetectMode, setChordDetectClearMinHeight]);

  useEffect(() => {
    if (!chordDetectClearMinHeight) return;
    const timer = window.setTimeout(() => setChordDetectClearMinHeight(null), 800);
    return () => window.clearTimeout(timer);
  }, [chordDetectClearMinHeight, setChordDetectClearMinHeight]);

  useEffect(() => {
    if (!chordDetectSpanNotice) return;
    const timer = window.setTimeout(() => setChordDetectSpanNotice(false), 2500);
    return () => window.clearTimeout(timer);
  }, [chordDetectSpanNotice]);

  // --------------------------------------------------------------------------
  // HELPERS LOCALES: DETECCIÓN DE ACORDES (audio y selección)
  // --------------------------------------------------------------------------

  function clearChordDetectSelection(e = null) {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (!chordDetectSelectedKeys.length) return;
    setChordDetectClearMinHeight(null);
    preserveChordDetectViewportScroll({ focusPanel: true });
    clearChordDetectPlaybackVisuals();
    clearChordDetectSelectionState();
  }

  function updateChordDetectPrioritizeContext(value) {
    setChordDetectPrioritizeContext(!!value);
    setChordDetectPrioritizeContextTouched(true);
  }

  function applyChordStructureSelection(value) {
    setChordStructure(value);
    if (value === "triad") {
      setChordExt6(false);
      setChordExt7(false);
      setChordExt9(false);
      setChordExt11(false);
      setChordExt13(false);
    }
    if (value === "tetrad") {
      const maxExtSlots = 1 + (chordOmit !== "none" ? 1 : 0);
      let slotsUsed = chordExt7 ? 1 : 0;
      const addCleanup = [
        { active: chordExt6, set: setChordExt6 },
        { active: chordExt9, set: setChordExt9 },
        { active: chordExt11, set: setChordExt11 },
        { active: chordExt13, set: setChordExt13 },
      ];
      for (const { active, set } of addCleanup) {
        if (!active) continue;
        if (slotsUsed >= maxExtSlots) { set(false); } else { slotsUsed++; }
      }
    }
    if (value === "triad" || value === "tetrad") {
      setChordInversion("all");
      setChordPositionForm("open");
      setChordForm("open");
    }
  }

  async function applyDetectedCandidate(candidate) {
    if (!candidate) return;
    setChordDetectCandidateId(candidate.id);
    if (!candidate.uiPatch) return;
    setStudyTarget("main");

    const p = candidate.uiPatch;
    const detectedInversion = deriveDetectedCandidateCopyInversion(candidate);
    const manualCopiedVoicing = buildManualSelectionVoicing(chordDetectSelectedNotes, p.rootPc, maxFret);
    const copiedHasOpenStrings = manualCopiedVoicing ? voicingHasOpenStrings(manualCopiedVoicing) : false;
    const nextAllowOpenStrings = chordAllowOpenStrings || copiedHasOpenStrings;
    const wantedFrets = manualCopiedVoicing?.frets || null;
    const requiredMaxDist = manualCopiedVoicing?.reach ? clampChordMaxDistForReach(manualCopiedVoicing.reach) : null;

    const patch = await buildChordBuilderPatchFromDetectedCandidate({
      candidate,
      manualCopiedVoicing,
      detectedInversion,
      nextAllowOpenStrings,
      copiedHasOpenStrings,
      wantedFrets,
      requiredMaxDist,
      chordMaxDist,
      maxFret,
      baseCatalogVoicings: chordDb?.positions || [],
      fetchCatalogVoicings: ensureChordDbCatalogVoicings,
    });

    if (patch.family === "quartal") {
      setChordFamily(patch.family);
      setChordRootPc(patch.rootPc);
      setChordSpellPreferSharps(patch.spellPreferSharps);
      setChordQuartalType(patch.quartalType);
      setChordQuartalVoices(patch.quartalVoices);
      setChordQuartalSpread(patch.quartalSpread);
      setChordQuartalReference(patch.quartalReference);
      setChordQuartalSelectedFrets(patch.quartalSelectedFrets);
      setChordQuartalVoicingIdx(patch.quartalVoicingIdx);
      setChordOmit(patch.omit);
      setChordDetectMode(false);
      return;
    }

    if (patch.family === "guide_tones") {
      setChordFamily(patch.family);
      setChordRootPc(patch.rootPc);
      setChordSpellPreferSharps(patch.spellPreferSharps);
      setGuideToneQuality(patch.guideToneQuality);
      setGuideToneForm(patch.guideToneForm);
      setGuideToneInversion(patch.guideToneInversion);
      setChordAllowOpenStrings(patch.allowOpenStrings);
      if (patch.maxDist != null && patch.maxDist !== chordMaxDist) {
        setChordMaxDist(patch.maxDist);
      }
      setGuideToneSelectedFrets(patch.guideToneSelectedFrets);
      setGuideToneVoicingIdx(patch.guideToneVoicingIdx);
      setChordCopiedEntry(patch.copiedEntry);
      pendingChordRestoreRef.current = patch.pendingRestore;
      pendingChordCopyResolutionRef.current = patch.pendingCopyResolution;
      setChordCopyNotice(patch.notice);
      setChordDetectMode(false);
      return;
    }

    setChordFamily(patch.family);
    setChordRootPc(patch.rootPc);
    setChordSpellPreferSharps(patch.spellPreferSharps);
    setChordQuality(patch.quality);
    setChordSuspension(patch.suspension);
    applyChordStructureSelection(patch.structure);
    setChordAllowOpenStrings(patch.allowOpenStrings);
    // Si hay patrón físico, usar "all" para que el generador cubra todas las inversiones
    // y seleccione el patrón real cuando exista en alguna estructura compatible.
    setChordInversion(patch.inversion);
    setChordPositionForm(patch.positionForm);
    setChordForm(patch.form);
    setChordExt7(patch.ext7);
    setChordExt6(patch.ext6);
    setChordExt9(patch.ext9);
    setChordExt11(patch.ext11);
    setChordExt13(patch.ext13);
    setChordOmit(patch.omit);
    // Alteraciones de la lectura copiada (sin campos → valores por defecto de la calidad).
    setChordFifth(patch.fifth ?? defaultChordFifth(patch.quality, patch.suspension));
    setChordNinth(patch.ninth ?? "9");
    if (patch.maxDist != null && patch.maxDist !== chordMaxDist) {
      setChordMaxDist(patch.maxDist);
    }
    setChordCopiedEntry(patch.copiedEntry);
    pendingChordRestoreRef.current = patch.pendingRestore;
    pendingChordCopyResolutionRef.current = patch.pendingCopyResolution;
    setChordSelectedFrets(patch.restoreFrets);
    setChordVoicingIdx(0);
    setChordCopyNotice(patch.notice);
    setChordDetectMode(false);
  }

  function copyDetectedCandidateToNearSlot(candidate, slotIdx) {
    const patch = buildNearSlotPatchFromDetectedCandidate(candidate);
    if (!patch) return;
    setNearAutoScaleSync(false);
    updateNearSlot(slotIdx, patch);
  }

  function toggleChordDetectCell(sIdx, fret) {
    if (chordDetectClickAudio) playChordDetectNote(sIdx, fret);
    const result = toggleChordDetectCellSelection({
      sIdx,
      fret,
      windowSize: MOBILE_CHORD_INVESTIGATION_WINDOW_SIZE,
    });
    if (result.rejected && result.reason === "span_limit") {
      setChordDetectSpanNotice(true);
    }
  }

  const chordDetectStaffEvents = useMemo(
    () => buildChordDetectStaffEvents({
      selectedNotes: chordDetectSelectedNotes,
      selectedCandidate: chordDetectSelectedCandidate,
      preferSharps: chordPreferSharps,
    }),
    [chordDetectSelectedNotes, chordDetectSelectedCandidate, chordPreferSharps]
  );

  const chordDetectSelectionPositionsText = useMemo(
    () => {
      if (!chordDetectSelectedNotes.length) return "";
      const positions = [...chordDetectSelectedNotes]
        .sort((a, b) => a.pitch - b.pitch)
        .map((n) => `${n.sIdx + 1}ª/${n.fret}`)
        .join(" · ");
      const manualVoicing = buildManualSelectionVoicing(chordDetectSelectedNotes, chordDetectSelectedCandidate?.rootPc ?? chordRootPc, maxFret);
      return manualVoicing?.frets ? `${positions} · ${manualVoicing.frets}` : positions;
    },
    [chordDetectSelectedNotes, chordDetectSelectedCandidate, chordRootPc, maxFret]
  );

  const chordDetectPhysicalPatternText = useMemo(() => {
    const manualVoicing = chordDetectSelectedNotes.length
      ? buildManualSelectionVoicing(chordDetectSelectedNotes, chordDetectSelectedCandidate?.rootPc ?? chordRootPc, maxFret)
      : null;
    if (manualVoicing?.frets) return manualVoicing.frets;
    const typedPattern = String(voicingInputText || "").trim().toLowerCase();
    return typedPattern.length === 6 ? typedPattern : "";
  }, [chordDetectSelectedNotes, chordDetectSelectedCandidate, chordRootPc, maxFret, voicingInputText]);

  const chordDetectSelectedCandidateBadgeItems = useMemo(() => {
    return buildChordDetectSelectedCandidateBadgeItems({
      selectedCandidate: chordDetectSelectedCandidate,
      preferSharps: chordPreferSharps,
    });
  }, [chordDetectSelectedCandidate, chordPreferSharps]);

  const chordDetectSelectedCandidateBassNote = useMemo(() => {
    return buildChordDetectSelectedCandidateBassNote({
      selectedCandidate: chordDetectSelectedCandidate,
      preferSharps: chordPreferSharps,
    });
  }, [chordDetectSelectedCandidate, chordPreferSharps]);

  const chordBaseDisplayName = chordDisplayNameFromUI({
        rootPc: chordRootPc,
        preferSharps: chordPreferSharps,
        quality: chordQuality,
        suspension: chordSuspension,
        structure: chordStructure,
        ext7: chordExt7,
        ext6: chordExt6,
        ext9: chordExt9,
        ext11: chordExt11,
        ext13: chordExt13,
        omit: chordOmit,
        fifth: chordFifth,
        ninth: chordNinth,
      });

  const chordSectionDisplayName = buildChordHeaderSummary({
    name: chordBaseDisplayName,
    plan: chordEnginePlan,
    voicing: activeChordVoicing,
    positionForm: chordPositionForm,
    preferSharps: chordPreferSharps,
  });

  const guideToneSectionDisplayName = useMemo(() => {
    const inversionLabel = CHORD_GUIDE_TONE_INVERSIONS.find((x) => x.value === guideToneInversion)?.label || "Todas";
    const formLabel = CHORD_GUIDE_TONE_FORMS.find((x) => x.value === guideToneForm)?.label || "Cerrado";
    return `${guideToneDisplayName} · Notas guía · ${formLabel} · ${inversionLabel}`;
  }, [guideToneDisplayName, guideToneForm, guideToneInversion]);
  const chordControlsTitle = chordFamily === "quartal"
    ? `Acorde ${chordQuartalDisplayName}${chordQuartalDegreeText ? ` · ${chordQuartalDegreeText}` : ""}`
    : chordFamily === "guide_tones"
      ? `Acorde ${guideToneSectionDisplayName}`
      : `Acorde ${chordSectionDisplayName}`;

  const chordHeaderBadgeItems = useMemo(
    () => buildChordBadgeItems({
      notes: chordSpelledNotes,
      intervals: chordIntervals,
      degreeLabels: chordDegreeLabels,
      ext6: chordExt6,
      ext9: chordExt9,
      ext11: chordExt11,
      ext13: chordExt13,
      structure: chordStructure,
    }),
    [chordSpelledNotes, chordIntervals, chordDegreeLabels, chordExt6, chordExt9, chordExt11, chordExt13, chordStructure]
  );

  const chordHeaderBassNote = useMemo(() => {
    const bassPc = activeChordVoicing?.bassPc ?? chordBassPc;
    return chordPcToSpelledName(bassPc);
  }, [activeChordVoicing, chordBassPc, chordPcToSpelledName]);

  useEffect(() => {
    setChordDetectWindowStart((start) => {
      const safeStart = Math.floor(Number(start) || 1);
      return Math.max(chordDetectWindowStartMin, Math.min(chordDetectWindowAllowedStartMax, safeStart));
    });
  }, [chordDetectWindowAllowedStartMax, chordDetectWindowStartMin, setChordDetectWindowStart]);

  // Ventana de trastes de Acordes cercanos: mismo cálculo de límites que Acordes
  // (fretWindowCore), con estado propio.
  const nearFretWindow = useMemo(
    () => computeFretWindow({ start: nearWindowStart, size: nearWindowSize, maxFret }),
    [nearWindowStart, nearWindowSize, maxFret]
  );
  const nearFrom = nearFretWindow.from;
  const nearTo = nearFretWindow.to;
  const nearStartMax = nearFretWindow.startMax;

  function updateNearSlot(idx, patch) {
    setNearSlots((prev) => prev.map((slot, i) => {
      if (i !== idx) return slot;
      const next = { ...slot, ...patch };
      if (Object.prototype.hasOwnProperty.call(patch || {}, "form") && !isDropForm(next.form)) {
        next.positionForm = next.form;
      }
      return next;
    }));
  }

  function handleNearProgressionChange(id) {
    setNearProgressionId(id);
    // Reset enabled on slots 1-3 so the effects re-fill them with the new progression.
    setNearSlots((prev) => prev.map((s, i) => (i === 0 ? s : { ...s, enabled: false })));
  }

  function handleNearStyleChange(styleId) {
    setNearProgressionStyleId(styleId);
    const progs = getProgressionsForStyle(styleId);
    if (progs.length > 0 && !progs.find((p) => p.id === nearProgressionId)) {
      handleNearProgressionChange(progs[0].id);
    }
  }

  function buildEmptyNearSlot(rootPcValue = chordRootPc, spellPreferSharpsValue = chordSpellPreferSharps) {
    return {
      enabled: false,
      family: "tertian",
      rootPc: rootPcValue,
      quality: "maj",
      suspension: "none",
      structure: "triad",
      inversion: "all",
      form: "open",
      positionForm: "open",
      ext7: false,
      ext6: false,
      ext9: false,
      ext11: false,
      ext13: false,
      fifth: "5",
      ninth: "9",
      quartalType: "pure",
      quartalVoices: "4",
      quartalSpread: "closed",
      quartalReference: "root",
      quartalScaleName: "Mayor",
      guideToneQuality: "maj7",
      guideToneForm: "closed",
      guideToneInversion: "all",
      spellPreferSharps: spellPreferSharpsValue,
      maxDist: 4,
      allowOpenStrings: false,
      omit: "none",
      slashBassPc: null,
      selFrets: null,
    };
  }

  function applyStandardChordSetToNearChords(standard, label, symbols) {
    const title = standard?.title || "el standard";
    const cleanSymbols = Array.isArray(symbols) ? symbols.filter(Boolean) : [];
    const loadedSymbols = cleanSymbols.slice(0, 4);
    const truncated = cleanSymbols.length > loadedSymbols.length;

    if (!cleanSymbols.length) {
      return { type: "error", text: `No encuentro acordes para cargar desde ${title}.` };
    }

    try {
      // Cada cifrado se traduce por separado: los que la app no puede construir
      // exactamente dejan su hueco desactivado y se avisan; nunca se sustituyen
      // por otro acorde (p. ej. F7#11 no se carga como F7).
      const resolved = resolveNearSlotsFromChordSymbols(loadedSymbols, 4);
      const unsupported = resolved.filter((item) => !item.slot);
      if (unsupported.length === resolved.length) {
        return { type: "error", text: `No pude cargar ${label}: ${unsupported.map((item) => item.error).join(" ")}` };
      }
      pendingNearRestoreRef.current = Array.from({ length: 4 }, () => ({ active: true, frets: null }));
      setNearAutoScaleSync(false);
      setNearSlots((prev) => prev.map((slot, idx) => {
        const parsed = resolved[idx]?.slot || null;
        if (parsed) {
          return sanitizeNearSlotValue(
            {
              ...buildEmptyNearSlot(parsed.rootPc, parsed.spellPreferSharps),
              ...parsed,
              enabled: true,
              selFrets: null,
            },
            slot
          );
        }
        return sanitizeNearSlotValue(buildEmptyNearSlot(rootPc, preferSharps), slot);
      }));
      const unsupportedText = unsupported.length
        ? ` Sin cargar (su hueco queda desactivado): ${unsupported.map((item) => item.error).join(" ")}`
        : "";
      return {
        type: unsupported.length ? "warning" : "success",
        text: `${title} · ${label}: cargado en Acordes cercanos. Auto escala se ha desactivado para respetar la armonía del standard.${truncated ? " Solo se han cargado los 4 primeros cambios porque Acordes cercanos admite 4." : ""}${unsupportedText}`,
      };
    } catch (e) {
      return { type: "error", text: `No pude cargar ${label}: ${String(e?.message || e)}` };
    }
  }

  const nearSlotFamilyOf = useCallback((slot) => {
    return sanitizeOneOf(String(slot?.family || "tertian"), CHORD_FAMILIES.map((item) => item.value), "tertian");
  }, []);

  const buildNearSlotQuartalPitchSets = useCallback((slot) => {
    return fnBuildQuartalPitchSets({
      rootPc: mod12(slot?.rootPc || 0),
      voices: slot?.quartalVoices || "4",
      type: slot?.quartalType || "pure",
      reference: slot?.quartalReference || "root",
      scaleName: slot?.quartalScaleName || "Mayor",
    });
  }, []);

  const buildNearSlotNoteMeta = useCallback((slot, voicing = null) => {
    const family = nearSlotFamilyOf(slot);

    if (family === "quartal") {
      const pitchSets = buildNearSlotQuartalPitchSets(slot);
      const orderedPcs = Array.isArray(voicing?.quartalOrderedPcs) && voicing.quartalOrderedPcs.length
        ? voicing.quartalOrderedPcs
        : (Array.isArray(pitchSets?.[0]?.pcs) ? pitchSets[0].pcs : []);
      const rootPc = orderedPcs.length ? mod12(orderedPcs[0]) : mod12(slot?.rootPc || 0);
      const preferSharps = slot?.spellPreferSharps ?? preferSharpsFromMajorTonicPc(rootPc);
      const intervals = orderedPcs.map((pc) => mod12(pc - rootPc));
      const degreeLabels = intervals.map((interval) => intervalToSimpleChordDegreeToken(interval));
      const notes = intervals.map((interval) => spellNoteFromChordInterval(rootPc, interval, preferSharps));
      return { family, rootPc, preferSharps, intervals, degreeLabels, notes };
    }

    if (family === "guide_tones") {
      const rootPc = mod12(slot?.rootPc || 0);
      const preferSharps = slot?.spellPreferSharps ?? preferSharpsFromMajorTonicPc(rootPc);
      const definition = guideToneDefinitionFromQuality(slot?.guideToneQuality || "maj7");
      const intervals = definition.intervals.map(mod12);
      const degreeLabels = [...definition.degreeLabels];
      const notes = intervals.map((interval) => spellNoteFromChordInterval(rootPc, interval, preferSharps));
      return { family, rootPc, preferSharps, intervals, degreeLabels, notes, definition };
    }

    const rootPc = mod12(slot?.rootPc || 0);
    const preferSharps = slot?.spellPreferSharps ?? preferSharpsFromMajorTonicPc(rootPc);
    // Definición común: grados funcionales (#9, #5, bb7...) y deletreo por grado.
    const definition = buildChordToneDefinition({
      quality: slot?.quality,
      suspension: slot?.suspension || "none",
      structure: slot?.structure,
      ext7: !!slot?.ext7,
      ext6: !!slot?.ext6,
      ext9: !!slot?.ext9,
      ext11: !!slot?.ext11,
      ext13: !!slot?.ext13,
      omit: slot?.omit || "none",
      fifth: slot?.fifth,
      ninth: slot?.ninth,
    });
    const intervals = definition.intervals;
    const degreeLabels = definition.degreeLabels;
    const notes = spellChordNotes({ rootPc, chordIntervals: intervals, preferSharps, degreeLabels });
    return { family, rootPc, preferSharps, intervals, degreeLabels, notes, definition };
  }, [buildNearSlotQuartalPitchSets, nearSlotFamilyOf]);

  const buildNearSlotStudyEntry = useCallback((slot, plan, voicing, idx) => {
    if (!slot) return null;

    const family = nearSlotFamilyOf(slot);
    const noteMeta = buildNearSlotNoteMeta(slot, voicing);

    if (family === "quartal") {
      const typeLabel = CHORD_QUARTAL_TYPES.find((item) => item.value === (slot?.quartalType || "pure"))?.label || "Cuartal puro";
      const degreeText = slot?.quartalReference === "scale" ? fnBuildQuartalDegreeLabel(voicing?.quartalDegree) : "";
      const chordName = `${pcToName(noteMeta.rootPc, noteMeta.preferSharps)} ${typeLabel}${degreeText ? ` · ${degreeText}` : ""}`;
      const quartalVoicing = voicing
        ? {
            ...voicing,
            relIntervals: new Set((voicing.notes || []).map((n) => mod12(n.pc - noteMeta.rootPc))),
          }
        : null;
      const quartalPlan = {
        rootPc: noteMeta.rootPc,
        intervals: noteMeta.intervals,
        bassInterval: quartalVoicing?.bassPc != null ? mod12(quartalVoicing.bassPc - noteMeta.rootPc) : (noteMeta.intervals[0] ?? 0),
        thirdOffset: noteMeta.intervals[1] ?? 0,
        fifthOffset: noteMeta.intervals[2] ?? noteMeta.intervals[1] ?? 0,
        topVoiceOffset: noteMeta.intervals.length > 3 ? noteMeta.intervals[3] : null,
        form: slot?.quartalSpread || "closed",
        layer: "quartal",
        generator: "quartal",
        quartalType: slot?.quartalType || "pure",
        quartalReference: slot?.quartalReference || "root",
        quartalScaleName: slot?.quartalScaleName || "Mayor",
        quartalTonicPc: mod12(slot?.rootPc || 0),
        quartalSteps: Array.isArray(voicing?.quartalSteps) ? [...voicing.quartalSteps] : [],
        quartalDegree: typeof voicing?.quartalDegree === "number" ? voicing.quartalDegree : null,
        ui: { usesManualForm: true, allowThirdInversion: noteMeta.intervals.length > 3, dropEligible: false },
      };
      const spreadLabel = CHORD_QUARTAL_SPREADS.find((item) => item.value === (slot?.quartalSpread || "closed"))?.label || "Cerrado";
      const inversionLabel = quartalVoicing ? actualInversionLabelFromVoicing(quartalPlan, quartalVoicing) : "Según voicing";
      return {
        rootPc: noteMeta.rootPc,
        preferSharps: noteMeta.preferSharps,
        title: `Acorde cercano ${idx + 1}`,
        chordName,
        notes: noteMeta.notes,
        intervals: noteMeta.degreeLabels,
        plan: quartalPlan,
        voicing: quartalVoicing,
        positionForm: slot?.quartalSpread || "closed",
        bassName: quartalVoicing?.bassPc != null ? spellNoteFromChordInterval(noteMeta.rootPc, mod12(quartalVoicing.bassPc - noteMeta.rootPc), noteMeta.preferSharps) : "—",
        inversionLabel,
        summary: `${chordName} - ${spreadLabel} - ${inversionLabel}`,
      };
    }

    if (family === "guide_tones") {
      const definition = noteMeta.definition || guideToneDefinitionFromQuality(slot?.guideToneQuality || "maj7");
      const guidePlan = {
        rootPc: noteMeta.rootPc,
        intervals: noteMeta.intervals,
        bassInterval: voicing?.bassPc != null
          ? mod12(voicing.bassPc - noteMeta.rootPc)
          : (guideToneBassIntervalsForSelection(definition, slot?.guideToneInversion || "all")[0] ?? 0),
        thirdOffset: noteMeta.intervals[1] ?? 0,
        fifthOffset: noteMeta.intervals[2] ?? noteMeta.intervals[1] ?? 0,
        topVoiceOffset: null,
        form: slot?.guideToneForm || "closed",
        layer: "guide_tones",
        generator: "exact",
        guideToneQuality: slot?.guideToneQuality || "maj7",
        ui: { usesManualForm: true, allowThirdInversion: false, dropEligible: false },
      };
      const chordName = `${pcToName(noteMeta.rootPc, noteMeta.preferSharps)}${definition.suffix} · Notas guía`;
      const formLabel = CHORD_GUIDE_TONE_FORMS.find((item) => item.value === (slot?.guideToneForm || "closed"))?.label || "Cerrado";
      const inversionLabel = voicing
        ? actualInversionLabelFromVoicing(guidePlan, voicing)
        : (CHORD_GUIDE_TONE_INVERSIONS.find((item) => item.value === (slot?.guideToneInversion || "all"))?.label || "Fundamental");
      const bassName = voicing?.bassPc != null
        ? spellNoteFromChordInterval(noteMeta.rootPc, mod12(voicing.bassPc - noteMeta.rootPc), noteMeta.preferSharps)
        : spellNoteFromChordInterval(noteMeta.rootPc, guideToneBassIntervalsForSelection(definition, slot?.guideToneInversion || "all")[0] ?? 0, noteMeta.preferSharps);
      return {
        rootPc: noteMeta.rootPc,
        preferSharps: noteMeta.preferSharps,
        title: `Acorde cercano ${idx + 1}`,
        chordName,
        notes: noteMeta.notes,
        intervals: [...noteMeta.degreeLabels],
        plan: guidePlan,
        voicing,
        positionForm: slot?.guideToneForm || "closed",
        bassName,
        inversionLabel,
        summary: `${chordName} - ${formLabel} - ${inversionLabel}`,
      };
    }

    const chordName = chordDisplayNameFromUI({
      rootPc: noteMeta.rootPc,
      preferSharps: noteMeta.preferSharps,
      quality: slot?.quality,
      suspension: slot?.suspension || "none",
      structure: slot?.structure,
      ext7: slot?.ext7,
      ext6: slot?.ext6,
      ext9: slot?.ext9,
      ext11: slot?.ext11,
      ext13: slot?.ext13,
      omit: slot?.omit || "none",
      fifth: slot?.fifth,
      ninth: slot?.ninth,
    });

    const slashBassName = slot?.slashBassPc != null
      ? pcToName(slot.slashBassPc, noteMeta.preferSharps)
      : null;
    const displayChordName = slashBassName ? `${chordName}/${slashBassName}` : chordName;

    // Cuando slashBassPc filtra los voicings a un bajo específico, derivar el valor
    // de inversión efectivo desde el voicing real para mostrarlo en el selector.
    let effectiveInversionValue = slot?.inversion || "root";
    if (slot?.slashBassPc != null && voicing && plan) {
      const invDerived = deriveDetectedCandidateCopyInversion({
        rootPc: plan.rootPc,
        bassPc: voicing.bassPc,
        externalBassInterval: null,
        uiPatch: {
          quality: plan.quality,
          suspension: plan.suspension || "none",
          structure: plan.structure,
          ext7: plan.ext7, ext6: plan.ext6,
          ext9: plan.ext9, ext11: plan.ext11, ext13: plan.ext13,
          fifth: plan.fifth, ninth: plan.ninth,
        },
      });
      if (invDerived != null) effectiveInversionValue = invDerived;
    }

    return {
      rootPc: noteMeta.rootPc,
      preferSharps: noteMeta.preferSharps,
      title: `Acorde cercano ${idx + 1}`,
      chordName: displayChordName,
      notes: noteMeta.notes,
      intervals: noteMeta.degreeLabels,
      plan,
      voicing,
      positionForm: slot?.positionForm || positionFormFromEffectiveForm(slot?.form, "closed"),
      bassName: plan
        ? spellPlanInterval(plan, voicing ? mod12(voicing.bassPc - noteMeta.rootPc) : (plan.bassInterval || 0), noteMeta.preferSharps)
        : spellNoteFromChordInterval(noteMeta.rootPc, voicing ? mod12(voicing.bassPc - noteMeta.rootPc) : 0, noteMeta.preferSharps),
      inversionLabel: (voicing && slot?.slashBassPc != null)
        ? actualInversionLabelFromVoicing(plan, voicing)
        : CHORD_INVERSIONS.find((item) => item.value === (slot?.inversion || "root"))?.label || "Fundamental",
      effectiveInversionValue,
      summary: buildChordHeaderSummary({
        name: chordName,
        plan,
        voicing,
        positionForm: slot?.positionForm,
        showFrets: false,
        preferSharps: noteMeta.preferSharps,
      }),
    };
  }, [buildNearSlotNoteMeta, nearSlotFamilyOf]);

  const nearComputed = useMemo(() => {
    const baseIdx = nearSlots.findIndex((slot) => !!slot?.enabled);

    const rankVsBase = (candidate, baseVoicing) => {
      if (!candidate || !baseVoicing) return 0;

      const cCenter = ((candidate.minFret ?? 0) + (candidate.maxFret ?? 0)) / 2;
      const bCenter = ((baseVoicing.minFret ?? 0) + (baseVoicing.maxFret ?? 0)) / 2;
      const cBassPitch = candidate.notes?.length
        ? Math.min(...candidate.notes.map((n) => pitchAt(n.sIdx, n.fret)))
        : 0;
      const bBassPitch = baseVoicing.notes?.length
        ? Math.min(...baseVoicing.notes.map((n) => pitchAt(n.sIdx, n.fret)))
        : 0;
      const overlap = (candidate.notes || []).filter((n) =>
        (baseVoicing.notes || []).some((b) => b.sIdx === n.sIdx && b.fret === n.fret)
      ).length;

      return (
        Math.abs(cCenter - bCenter) * 3 +
        Math.abs(cBassPitch - bBassPitch) * 0.18 +
        Math.abs((candidate.reach ?? ((candidate.span ?? 0) + 1)) - (baseVoicing.reach ?? ((baseVoicing.span ?? 0) + 1))) * 1.1 -
        overlap * 5
      );
    };

    const buildSlotVoicings = (slot) => {
      if (!slot?.enabled) return { plan: null, ranked: [], err: null };
      const family = nearSlotFamilyOf(slot);
      const maxSpan = slot.maxDist || 4;
      const allowOpenStrings = !!slot.allowOpenStrings;
      const voicingFits = (v) => {
        if (!v || !isErgonomicVoicing(v, maxSpan)) return false;
        return voicingFitsFretWindow(v, { from: nearFrom, to: nearTo, allowOpenStrings });
      };

      const dedupeWindowed = (list) => dedupeAndSortVoicings(list).filter(voicingFits);

      if (family === "quartal") {
        const pitchSets = buildNearSlotQuartalPitchSets(slot);
        const plan = {
          rootPc: mod12(slot.rootPc),
          form: slot.quartalSpread || "closed",
          layer: "quartal",
          generator: "quartal",
          quartalType: slot.quartalType || "pure",
          quartalReference: slot.quartalReference || "root",
          quartalScaleName: slot.quartalScaleName || "Mayor",
          quartalTonicPc: mod12(slot.rootPc),
          ui: { usesManualForm: true, allowThirdInversion: (parseInt(String(slot.quartalVoices || "4"), 10) || 4) > 3, dropEligible: false },
        };
        const ranked = fnGenerateQuartalVoicings({
          pitchSets,
          maxDist: maxSpan,
          allowOpenStrings,
          maxFret,
        })
          .filter((v) => {
            const kind = v?.quartalSpreadKind || "closed";
            return (slot.quartalSpread || "closed") === "open" ? kind === "open" : kind === "closed";
          })
          .filter(voicingFits);
        return {
          plan,
          ranked,
          err: ranked.length ? null : `No he encontrado apilados ${(slot.quartalSpread || "closed") === "open" ? "abiertos" : "cerrados"} en este rango.`,
        };
      }

      if (family === "guide_tones") {
        const definition = guideToneDefinitionFromQuality(slot.guideToneQuality || "maj7");
        const allowedBassIntervals = guideToneBassIntervalsForSelection(definition, slot.guideToneInversion || "all");
        const allowedIntervals = new Set(definition.intervals.map(mod12));
        const requiredIntervals = new Set(definition.intervals.map(mod12));
        const plan = {
          rootPc: mod12(slot.rootPc),
          intervals: definition.intervals.map(mod12),
          bassInterval: allowedBassIntervals[0] ?? 0,
          thirdOffset: mod12(definition.intervals[1] ?? 0),
          fifthOffset: mod12(definition.intervals[2] ?? definition.intervals[1] ?? 0),
          topVoiceOffset: null,
          form: slot.guideToneForm || "closed",
          layer: "guide_tones",
          generator: "exact",
          guideToneQuality: slot.guideToneQuality || "maj7",
          inversion: slot.guideToneInversion || "all",
          ui: { usesManualForm: true, allowThirdInversion: false, dropEligible: false },
        };
        let ranked = allowedBassIntervals.flatMap((bassInterval) =>
          generateExactIntervalChordVoicings({
            rootPc: mod12(slot.rootPc),
            intervals: definition.intervals,
            bassInterval,
            maxFret,
            maxSpan,
          }).map((v) => normalizeGeneratedVoicingForDisplay(v, mod12(slot.rootPc), mod12(slot.rootPc)))
        );
        ranked = dedupeWindowed(ranked);
        if (allowOpenStrings) {
          ranked = augmentExactVoicingsWithOpenSubstitutions({
            voicings: ranked,
            rootPc: mod12(slot.rootPc),
            allowedIntervals,
            requiredIntervals,
            allowedBassIntervals,
            nearFrom,
            nearTo,
            maxFret,
            maxSpan,
            exactNoteCount: 3,
          });
          ranked = dedupeWindowed(ranked);
        }
        ranked = filterVoicingsByForm(dedupeAndSortVoicings(ranked), slot.guideToneForm || "closed").filter(voicingFits);
        return {
          plan,
          ranked,
          err: ranked.length ? null : "No he encontrado shells de notas guía en este rango.",
        };
      }

      const plan = buildChordEnginePlan({
        rootPc: slot.rootPc,
        quality: slot.quality,
        suspension: slot.suspension || "none",
        structure: slot.structure,
        inversion: slot.inversion,
        form: slot.form,
        ext7: !!slot.ext7,
        ext6: !!slot.ext6,
        ext9: !!slot.ext9,
        ext11: !!slot.ext11,
        ext13: !!slot.ext13,
        omit: slot.omit || "none",
        fifth: slot.fifth,
        ninth: slot.ninth,
      });
      const selectedBassIntervals = bassIntervalsForSelection(plan);
      const rootCandidates = symmetricRootCandidatesForPlan(plan);

      const finalize = (list) => {
        let base = dedupeWindowed(list);
        if (!allowOpenStrings) return base;

        const allowedIntervals = new Set((plan.intervals || []).map(mod12));
        const requiredIntervals = new Set((plan.intervals || []).map(mod12));

        if (plan.structure === "chord") {
          base = augmentVoicingsWithChordToneDuplicatesInWindow({
            voicings: base,
            rootPc: plan.rootPc,
            allowedIntervals,
            requiredIntervals,
            allowedBassIntervals: selectedBassIntervals,
            nearFrom,
            nearTo,
            maxFret,
            maxSpan,
          });
          return dedupeWindowed(base);
        }

        const exactNoteCount = allowedIntervals.size;
        if (exactNoteCount < 3 || exactNoteCount > 4) return base;

        base = augmentExactVoicingsWithOpenSubstitutions({
          voicings: base,
          rootPc: plan.rootPc,
          allowedIntervals,
          requiredIntervals,
          allowedBassIntervals: selectedBassIntervals,
          nearFrom,
          nearTo,
          maxFret,
          maxSpan,
          exactNoteCount,
        });
        return dedupeWindowed(base);
      };

      const applySlashBassFilter = (ranked) => {
        if (slot.slashBassPc == null) return ranked;
        const target = mod12(slot.slashBassPc);
        const filtered = ranked.filter((v) => mod12(v.bassPc ?? 0) === target);
        return filtered.length ? filtered : ranked;
      };

      if (plan.tooManyNotes) {
        return { plan, ranked: [], err: chordTooManyNotesMessage(plan) };
      }

      if (plan.generator === "triad") {
        const list = rootCandidates.flatMap((rootCandidate) =>
          concreteInversionsForSelection(plan.inversion, plan.ui?.allowThirdInversion).flatMap((inv) =>
            filterVoicingsByForm(
              generateTriadVoicings({
                rootPc: rootCandidate,
                thirdOffset: plan.thirdOffset,
                fifthOffset: plan.fifthOffset,
                inversion: inv,
                maxFret,
                maxSpan,
              }),
              plan.form
            ).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, rootCandidate))
          )
        );
        return { plan, ranked: applySlashBassFilter(finalize(list)), err: null };
      }

      if (plan.generator === "drop") {
        if (plan.topVoiceOffset == null) return { plan, ranked: [], err: "Sin voicings en este rango." };
        const list = rootCandidates.flatMap((rootCandidate) =>
          concreteInversionsForSelection(plan.inversion, plan.ui?.allowThirdInversion).flatMap((inv) =>
            generateDropTetradVoicings({
              rootPc: rootCandidate,
              thirdOffset: plan.thirdOffset,
              fifthOffset: plan.fifthOffset,
              seventhOffset: plan.topVoiceOffset,
              form: plan.form,
              inversion: inv,
              maxFret,
              maxSpan,
            }).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, rootCandidate))
          )
        );
        return { plan, ranked: applySlashBassFilter(finalize(list)), err: null };
      }

      if (plan.generator === "tetrad") {
        const list = plan.form === "open"
          ? buildOpenSupersetTetradVoicings({
              rootCandidates,
              inversionChoices: concreteInversionsForSelection(plan.inversion, plan.ui?.allowThirdInversion),
              plan,
              maxFret,
              maxSpan,
            })
          : rootCandidates.flatMap((rootCandidate) =>
              concreteInversionsForSelection(plan.inversion, plan.ui?.allowThirdInversion).flatMap((inv) =>
                filterVoicingsByForm(
                  generateTetradVoicings({
                    rootPc: rootCandidate,
                    thirdOffset: plan.thirdOffset,
                    fifthOffset: plan.fifthOffset,
                    seventhOffset: plan.topVoiceOffset,
                    inversion: inv,
                    maxFret,
                    maxSpan,
                  }),
                  plan.form
                ).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, rootCandidate))
              )
            );
        return { plan, ranked: applySlashBassFilter(finalize(list)), err: null };
      }

      if (plan.generator === "exact") {
        const list = selectedBassIntervals.flatMap((bassInterval) =>
          generateExactIntervalChordVoicings({
            rootPc: plan.rootPc,
            intervals: plan.intervals,
            bassInterval,
            maxFret,
            maxSpan,
          }).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, plan.rootPc))
        );
        return { plan, ranked: applySlashBassFilter(finalize(list)), err: null };
      }

      if (plan.generator === "json") {
        const suffix = chordSuffixFromUI({
          quality: slot.quality,
          suspension: slot.suspension || "none",
          structure: slot.structure,
          ext7: !!slot.ext7,
          ext6: !!slot.ext6,
          ext9: !!slot.ext9,
          ext11: !!slot.ext11,
          ext13: !!slot.ext13,
        });
        const cacheKey = `${chordDbKeyNameFromPc(slot.rootPc)}/${suffix}`;
        const json = chordDbCache[cacheKey];
        const cachedErr = chordDbCacheErr[cacheKey] || null;

        if (!json?.positions?.length) {
          return { plan, ranked: [], err: cachedErr || "Sin digitaciones en este rango." };
        }

        const allowed = new Set(plan.intervals.map(mod12));
        const required = new Set(plan.intervals.map(mod12));

        const strict = [];
        const loose = [];
        const seen = new Set();

        for (const p of json.positions || []) {
          const fretsLH = parseChordDbFretsString(p?.frets);
          if (!fretsLH) continue;
          const v = buildVoicingFromFretsLH({ fretsLH, rootPc: plan.rootPc, maxFret });
          if (!voicingFits(v)) continue;

          const extraOk = new Set([2, 5, 9, 10, 11]);
          let invalid = false;
          let extraCount = 0;

          for (const r of v.relIntervals) {
            if (!allowed.has(r)) {
              if (extraOk.has(r)) extraCount += 1;
              else {
                invalid = true;
                break;
              }
            }
          }
          if (invalid) continue;
          for (const r of required) {
            if (!v.relIntervals.has(r)) {
              invalid = true;
              break;
            }
          }
          if (invalid) continue;

          const bassInt = mod12(v.bassPc - plan.rootPc);
          const key = `${v.frets}`;
          if (seen.has(key)) continue;
          seen.add(key);

          const item = { ...v, _extra: extraCount };
          if (selectedBassIntervals.includes(bassInt)) strict.push(item);
          else if (plan.inversion !== "all") loose.push(item);
        }

        let list;
        if (strict.length) {
          list = strict;
        } else if (plan.inversion !== "root" && plan.inversion !== "all" && selectedBassIntervals.length === 1) {
          list = dedupeAndSortVoicings(generateExactIntervalChordVoicings({
            rootPc: plan.rootPc,
            intervals: plan.intervals,
            bassInterval: selectedBassIntervals[0],
            maxFret,
            maxSpan,
          }).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, plan.rootPc)));
        } else if (loose.length) {
          list = loose;
        } else {
          list = dedupeAndSortVoicings(generateExactIntervalChordVoicings({
            rootPc: plan.rootPc,
            intervals: plan.intervals,
            bassInterval: selectedBassIntervals[0] ?? 0,
            maxFret,
            maxSpan,
          }).map((v) => normalizeGeneratedVoicingForDisplay(v, plan.rootPc, plan.rootPc)));
        }
        list.sort((a, b) => ((a._extra ?? 0) - (b._extra ?? 0)) || (a.minFret - b.minFret) || (a.span - b.span) || (a.maxFret - b.maxFret));
        return { plan, ranked: applySlashBassFilter(finalize(list)), err: null };
      }

      return { plan, ranked: [], err: "Sin voicings en este rango." };
    };

    const initial = nearSlots.map((slot) => buildSlotVoicings(slot));
    const baseOptions = baseIdx >= 0 ? (initial[baseIdx]?.ranked || []) : [];
    const baseRef = baseIdx >= 0
      ? (baseOptions.find((v) => v.frets === nearSlots[baseIdx]?.selFrets) || baseOptions[0] || null)
      : null;

    const ranked = initial.map((entry, idx) => {
      if (idx === baseIdx || !baseRef || !(entry?.ranked?.length)) return entry;
      return {
        ...entry,
        ranked: [...entry.ranked].sort((a, b) => {
          const da = rankVsBase(a, baseRef);
          const db = rankVsBase(b, baseRef);
          if (da !== db) return da - db;
          return (a.minFret - b.minFret) || ((a.reach ?? (a.span + 1)) - (b.reach ?? (b.span + 1))) || a.frets.localeCompare(b.frets);
        }),
      };
    });

    const selected = ranked.map((entry, idx) => {
      if (!nearSlots[idx]?.enabled) return null;
      const options = entry?.ranked || [];
      if (!options.length) return null;
      return options.find((v) => v.frets === nearSlots[idx]?.selFrets) || options[0] || null;
    });

    return { baseIdx, ranked, selected };
  }, [nearSlots, nearFrom, nearTo, maxFret, chordDbCache, chordDbCacheErr, buildNearSlotQuartalPitchSets, nearSlotFamilyOf]);

  const nearRankSig = useMemo(
    () => nearComputed.ranked.map((entry) => (entry?.ranked || []).map((v) => v.frets).join(",")).join("|"),
    [nearComputed.ranked]
  );

  const nearSelectedSig = useMemo(
    () => nearComputed.selected.map((v) => v?.frets || "").join("|"),
    [nearComputed.selected]
  );

  const studyData = useMemo(() => buildStudyData({
    studyTarget,
    chordDetectMode, chordDetectSelectedCandidate, chordDetectSelectedNotes,
    chordFamily,
    chordRootPc, chordPreferSharps,
    chordQuality, chordSuspension, chordStructure,
    chordExt7, chordExt6, chordExt9, chordExt11, chordExt13, chordOmit, chordFifth, chordNinth,
    chordIntervals, chordDegreeLabels, chordEnginePlan, activeChordVoicing,
    chordBassPc, chordInversion, chordPositionForm, maxFret,
    chordQuartalPitchSets, activeQuartalVoicing, chordQuartalCurrentRootPc,
    chordQuartalDisplayName, chordQuartalSpread, chordQuartalType,
    chordQuartalReference, chordQuartalScaleName,
    guideToneDef, activeGuideToneVoicing, guideToneDisplayName,
    guideToneForm, guideToneInversion, guideToneQuality, guideToneBassNote,
    nearSlots, nearComputed, buildNearSlotStudyEntry,
  }), [studyTarget, chordDetectMode, chordDetectSelectedCandidate, chordDetectSelectedNotes, chordFamily, chordRootPc, chordPreferSharps, chordQuality, chordSuspension, chordStructure, chordExt7, chordExt6, chordExt9, chordExt11, chordExt13, chordOmit, chordFifth, chordNinth, chordIntervals, chordDegreeLabels, chordEnginePlan, activeChordVoicing, chordBassPc, chordInversion, chordPositionForm, maxFret, chordQuartalPitchSets, activeQuartalVoicing, chordQuartalCurrentRootPc, chordQuartalDisplayName, chordQuartalSpread, chordQuartalType, chordQuartalReference, chordQuartalScaleName, guideToneDef, activeGuideToneVoicing, guideToneDisplayName, guideToneForm, guideToneInversion, guideToneQuality, guideToneBassNote, nearSlots, nearComputed, buildNearSlotStudyEntry]);

  // --------------------------------------------------------------------------
  // COMPONENTES UI INTERNOS: PANEL DE ESTUDIO
  // --------------------------------------------------------------------------



  useEffect(() => {
    setNearSlots((prev) => {
      let changed = false;
      const next = prev.map((slot, idx) => {
        if (!slot?.enabled) return slot;

        const options = nearComputed.ranked[idx]?.ranked || [];
        if (!options.length) {
          return slot;
        }

        let nextFrets = slot.selFrets ?? null;

        const pending = pendingNearRestoreRef.current[idx];
        if (pending?.active) {
          if (pending.frets == null) {
            pendingNearRestoreRef.current[idx] = { active: false, frets: null };
          } else if (options.some((v) => v.frets === pending.frets)) {
            nextFrets = pending.frets;
            pendingNearRestoreRef.current[idx] = { active: false, frets: null };
          } else {
            return slot;
          }
        }

        const keepCurrent = !!nextFrets && options.some((v) => v.frets === nextFrets);
        if (!keepCurrent) {
          const ref = lastNearVoicingsRef.current[idx] || null;
          nextFrets = options[selectClosestPhysicalVoicingIndex(ref, options)]?.frets ?? options[0]?.frets ?? null;
        }

        if ((slot.selFrets ?? null) !== (nextFrets ?? null)) {
          changed = true;
          skipNearVoicingRefSyncRef.current[idx] = true;
          return { ...slot, selFrets: nextFrets };
        }
        return slot;
      });

      return changed ? next : prev;
    });
  }, [storageHydrated, nearComputed.ranked, nearRankSig]);

  useEffect(() => {
    if (!storageHydrated) return;
    if (!nearSelectedSig) return;
    nearComputed.selected.forEach((v, i) => {
      if (skipNearVoicingRefSyncRef.current[i]) {
        skipNearVoicingRefSyncRef.current[i] = false;
        return;
      }
      if (v) lastNearVoicingsRef.current[i] = v;
    });
  }, [storageHydrated, nearComputed.selected, nearSelectedSig]);


  const scaleNotesText = useMemo(() => spelledScaleNotes.join(" · "), [spelledScaleNotes]);
  // Booleano derivado de nearSlots: ¿el slot activo prefiere cuatriadas?
  // Es el único dato de nearSlots que necesita useHarmonyFeature.
  const harmonyWithSeventh = useMemo(() => {
    const base = nearSlots.find((s) => s?.enabled && String(s?.family || "tertian") === "tertian")
      || nearSlots.find((s) => !!s?.enabled)
      || nearSlots?.[0]
      || {};
    return String(base?.family || "tertian") === "tertian"
      ? base.structure === "tetrad" || !!base.ext7
      : true;
  }, [nearSlots]);

  const harmony = useHarmonyFeature({
    scaleTetradHarmony,
    rootPc,
    scaleName,
    scaleIntervals,
    harmonyMode,
    preferSharps,
    spelledScaleNotes,
    withSeventh: harmonyWithSeventh,
  });
  const { scaleTetradDegreesText, scaleTetradNotesText, harmonizedScale } = harmony;

  const nearTonalityAnalysis = useMemo(
    () => analyzeChordSetTonality({ slots: nearSlots, harmonyMode }),
    [nearSlots, harmonyMode]
  );

  useEffect(() => {
    if (!storageHydrated) return;
    if (!nearAutoScaleSync) return;
    setNearSlots((prev) => {
      if (!prev?.length) return prev;

      const s0 = prev[0] || {};
      const family = String(s0.family || "tertian");
      let patch = null;

      if (family === "quartal") {
        patch = {
          rootPc,
          spellPreferSharps: preferSharps,
          ...(s0.quartalReference === "scale" && CHORD_QUARTAL_SCALE_NAMES.includes(normalizeScaleName(scaleName))
            ? { quartalScaleName: normalizeScaleName(scaleName) }
            : {}),
        };
      } else if (family === "guide_tones") {
        patch = {
          rootPc,
          spellPreferSharps: preferSharps,
        };
      } else {
        const progression = findNearProgression(nearProgressionId);
        if (progression) {
          const deg0 = progression.degrees[0];
          patch = {
            rootPc: mod12(rootPc + deg0.semitones),
            quality: deg0.quality,
            suspension: "none",
            structure: deg0.structure ?? "triad",
            form: "open",
            positionForm: "open",
            ext7: deg0.ext7 ?? false,
            ext6: false,
            ext9: false,
            ext11: false,
            ext13: false,
            spellPreferSharps: preferSharps,
          };
        } else {
          const withSeventh = s0.structure === "tetrad" || !!s0.ext7;
          const built = buildHarmonyDegreeChord({ scaleName, harmonyMode, scaleIntervals, degreeIndex: 0, withSeventh });
          if (!built) return prev;
          patch = {
            rootPc: mod12(rootPc + built.rootOffset),
            quality: built.quality,
            suspension: "none",
            structure: built.structure,
            form: "open",
            positionForm: "open",
            ext7: built.ext7,
            ext6: false,
            ext9: false,
            ext11: false,
            ext13: false,
            spellPreferSharps: preferSharps,
          };
        }
      }

      let changed = false;
      for (const k of Object.keys(patch)) {
        if (s0?.[k] !== patch[k]) {
          changed = true;
          break;
        }
      }
      if (!changed) return prev;

      const next = [...prev];
      next[0] = { ...s0, ...patch };
      return next;
    });
  }, [storageHydrated, nearAutoScaleSync, nearProgressionId, rootPc, scaleName, harmonyMode, scaleIntervals, preferSharps]);

  // Auto-propuesta: si un slot NO está activo, lo ajustamos según la progresión seleccionada
  // o con los grados diatónicos preferidos (ii, IV, V) si no hay progresión.
  useEffect(() => {
    if (!storageHydrated) return;
    if (!nearAutoScaleSync) return;

    const progression = findNearProgression(nearProgressionId);
    const progressionPatches = progression
      ? resolveProgressionDegrees(nearProgressionId, rootPc, preferSharps)
      : null;

    setNearSlots((prev) => {
      if (!prev?.length) return prev;
      let changed = false;

      const next = prev.map((s, i) => {
        if (i === 0) return s;
        if (s?.enabled) return s;

        let patch;

        if (progressionPatches) {
          patch = { family: "tertian", ...progressionPatches[i] };
        } else {
          const preferredDegreeIdx = harmonizedScale.preferredDegreeIdx?.length
            ? harmonizedScale.preferredDegreeIdx
            : [1, 3, 4].filter((idx) => idx < harmonizedScale.degrees.length);
          const degree = harmonizedScale.degrees[preferredDegreeIdx[i - 1]];
          if (!degree?.supported) return s;
          patch = {
            family: "tertian",
            rootPc: degree.rootPc,
            quality: degree.quality,
            suspension: degree.suspension,
            structure: degree.structure,
            inversion: "all",
            form: "open",
            positionForm: "open",
            ext7: degree.ext7,
            ext6: false,
            ext9: false,
            ext11: false,
            ext13: false,
            spellPreferSharps: degree.spellPreferSharps,
          };
        }

        for (const k of Object.keys(patch)) {
          if (s?.[k] !== patch[k]) {
            changed = true;
            return { ...s, ...patch };
          }
        }
        return s;
      });

      return changed ? next : prev;
    });
  }, [storageHydrated, nearAutoScaleSync, nearProgressionId, harmonizedScale, rootPc, preferSharps]);


  const _spelledChordNotes = useMemo(
    () => spellChordNotes({ rootPc: chordRootPc, chordIntervals, preferSharps: chordPreferSharps }),
    [chordRootPc, chordIntervals, chordPreferSharps]
  );

  const legend = useMemo(() => {
    const thirds = thirdOffsets.map((o) => (o === 3 ? "m3" : "M3")).join(" / ");
    return {
      root: "Raíz (1)",
      third: thirdOffsets.length ? `3ª (${thirds})` : "3ª (no está)",
      fifth: hasFifth ? "5ª (P5)" : "5ª (no está)",
      other: "Otras notas de la escala",
      extra: "Notas extra",
    };
  }, [thirdOffsets, hasFifth]);

  // --------------------------------------------------------------------------
  // HELPERS LOCALES: ROLES Y ETIQUETAS MUSICALES
  // --------------------------------------------------------------------------

  // Escala activa
  function roleOfPc(pc) {
    const interval = mod12(pc - rootPc);

    // Blues: la “blue note” se pinta como NOTA EXTRA (mismo color que extras), aunque forme parte de la escala.
    // - Blues (menor): b5 / #4 => 6
    // - Blues (mayor): b3 => 3
    const bluesBlue = scaleName === "Pentatónica menor + blue note" ? 6 : scaleName === "Pentatónica mayor + blue note" ? 3 : null;
    if (bluesBlue != null && interval === bluesBlue) return "extra";

    if (interval === 0) return "root";
    if (thirdOffsets.includes(interval)) return "third";
    if (interval === 7) return "fifth";
    return "other";
  }

  // Acorde principal
  // Rol (color) de cada nota según la definición común del acorde: la #9 es novena
  // aunque comparta altura con una b3, la #5 es quinta y la bb7 de dim7 es séptima.
  function chordRoleOfPc(pc) {
    const interval = mod12(pc - chordRootPc);
    const idx = (chordEnginePlan.intervals || []).findIndex((x) => mod12(x) === interval);
    const role = idx >= 0 ? chordEnginePlan.toneRoles?.[idx] : null;
    if (role) return role;
    if (interval === 0) return "root";
    if (interval === chordThirdOffset) return "third";
    if (interval === chordFifthOffset) return "fifth";
    return "other";
  }

  function circleStyle(role) {
    const bg = colors[role] || "#e2e8f0";
    const dark = isDark(bg);
    return {
      backgroundColor: bg,
      color: role === "other" ? "#0f172a" : dark ? "#ffffff" : "#0f172a",
      boxShadow: `0 0 0 2px ${rgba(bg, 0.25)}`,
    };
  }

  function getDisplayRole({ pc, inScale, inExtra }) {
    const role = roleOfPc(pc);
    if (role !== "other") return role;
    if (inExtra) return "extra";
    if (inScale) return "other";
    return null;
  }

  function labelForPc(pc) {
    const interval = mod12(pc - rootPc);
    const itv = intervalToDegreeToken(interval);
    const note = pcToName(pc, preferSharps);

    const showI = !!showIntervalsLabel;
    const showN = !!showNotesLabel;

    if (!showI && !showN) return itv;
    if (showI && showN) return `${itv}-${note}`;
    if (showI) return itv;
    return note;
  }

  function labelForCellAt(sIdx, fret) {
    return labelForPc(mod12(STRINGS[sIdx].pc + fret));
  }

  // Etiqueta rápida al pasar el ratón por una celda
  function hoverCellNoteText(sIdx, fret) {
    const pc = mod12(STRINGS[sIdx].pc + fret);
    return pcToDualName(pc);
  }

  function labelForChordPc(pc) {
    const interval = mod12(pc - chordRootPc);
    const idx = chordIntervals.findIndex((x) => mod12(x) === interval);
    const itv = idx >= 0 && chordDegreeLabels?.[idx]
      ? chordDegreeLabels[idx]
      : intervalToChordToken(interval, { ext6: chordExt6, ext9: chordExt9 && chordStructure !== "triad", ext11: chordExt11 && chordStructure !== "triad", ext13: chordExt13 && chordStructure !== "triad" });
    const note = chordPcToSpelledName(pc);

    const showI = !!showIntervalsLabel;
    const showN = !!showNotesLabel;

    if (!showI && !showN) return itv;
    if (showI && showN) return `${itv}-${note}`;
    if (showI) return itv;
    return note;
  }

  // --------------------------------------------------------------------------
  // HELPERS LOCALES: MUTADORES DE COLOR Y AJUSTES VISUALES
  // --------------------------------------------------------------------------

  function setColor(key, value) {
    setColors((c) => ({ ...c, [key]: value }));
  }

  function setNearBgColor(idx, value) {
    setNearBgColors((arr) => {
      const next = [...arr];
      next[idx] = value;
      return next;
    });
  }

  function setClusterTestDot(idx, key, value) {
    setClusterTestDots((prev) => prev.map((dot, i) => {
      if (i !== idx) return dot;
      const n = Number(value);
      if (!Number.isFinite(n)) return dot;
      return {
        ...dot,
        [key]: key === "size"
          ? Math.max(8, Math.min(40, n))
          : Math.max(-20, Math.min(80, n)),
      };
    }));
  }

  // --------------------------------------------------------------------------
  // CÁLCULOS DERIVADOS: COMPARADOR DE ESCALAS, RUTA Y ESCALAS
  // --------------------------------------------------------------------------

  // Comparador de escalas: datos derivados para las filas visibles
  const scaleCompareDerived = useMemo(() => {
    return scaleCompareVisible.map((id) => {
      const row = scaleCompareRows.find((r) => r.id === id);
      if (!row) return null;
      const rootPcRow = rootPcFromLetterAcc(row.rootLetter, row.rootAcc);
      return {
        row,
        rootPcRow,
        pcs: computeScalePcs(rootPcRow, row.scaleName),
        intervalMap: buildIntervalLabelMap(rootPcRow, row.scaleName),
        preferSharps: preferSharpsFromMajorTonicPc(rootPcRow),
      };
    }).filter(Boolean);
  }, [scaleCompareVisible, scaleCompareRows]);

  // Reiniciar dirección de swap al cambiar las escalas visibles
  useEffect(() => { setResolutionSwapped(false); }, [scaleCompareVisible]);

  const resolutionPoints = useMemo(() => {
    if (!showResolutionPoints || scaleCompareDerived.length !== 2) return [];
    const [org, dst] = resolutionSwapped
      ? [scaleCompareDerived[1], scaleCompareDerived[0]]
      : [scaleCompareDerived[0], scaleCompareDerived[1]];
    return computeResolutionPoints(org, dst, maxFret);
  }, [showResolutionPoints, scaleCompareDerived, resolutionSwapped, maxFret]);

  const resolutionDestPcSet = useMemo(
    () => new Set(resolutionPoints.map((c) => c.destPc)),
    [resolutionPoints]
  );

  // IDs de fila de origen y destino para localizar los refs de marcador en el DOM
  const [resOriginRowId, resDestRowId] = useMemo(() => {
    if (!showResolutionPoints || scaleCompareDerived.length !== 2) return [null, null];
    const [o, d] = resolutionSwapped
      ? [scaleCompareDerived[1], scaleCompareDerived[0]]
      : [scaleCompareDerived[0], scaleCompareDerived[1]];
    return [o.row.id, d.row.id];
  }, [showResolutionPoints, scaleCompareDerived, resolutionSwapped]);

  // Medir posiciones DOM para dibujar flechas SVG en el mástil
  useEffect(() => {
    if (!showResolutionPoints || resolutionPoints.length === 0) {
      setScaleCompareArrows([]);
      return;
    }
    // Geometría de la punta de flecha:
    //   marker: <polygon points="0 0, 7 2.5, 0 5"> refX=5, markerUnits=strokeWidth, strokeWidth=2
    //   La punta está en x=7 (local), el ref en x=5 → extensión = (7-5)×2 = 4 px
    //   Fórmula:
    //     P1 = center_origin + u × (r1 + GAP)        — sale del borde del círculo origen
    //     P2 = center_dest   − u × (r2 + TIP_EXTRA)  — punta queda en center_dest − u × r2
    const TIP_EXTRA = 4; // px que la punta de flecha sobresale del endpoint de la línea
    const GAP       = 2; // px de separación visual en el extremo origen

    function measure() {
      const container = scaleCompareFretboardRef.current;
      if (!container) return;
      const cRect = container.getBoundingClientRect();
      if (cRect.width === 0) return;
      const nextArrows = [];
      for (const conn of resolutionPoints) {
        // Preferir el ref del marcador (da centro y radio exactos); fallback: celda
        const fromMarkerEl = scaleCompareMarkerRefs.current.get(`${conn.stringIdx}-${conn.originFret}-${resOriginRowId}`);
        const fromEl = fromMarkerEl || scaleCompareCellRefs.current.get(`${conn.stringIdx}-${conn.originFret}`);
        if (!fromEl) continue;

        const toMarkerEl = scaleCompareMarkerRefs.current.get(`${conn.stringIdx}-${conn.destFret}-${resDestRowId}`);
        const toEl = toMarkerEl || scaleCompareCellRefs.current.get(`${conn.stringIdx}-${conn.destFret}`);
        if (!toEl) continue;

        const fR = fromEl.getBoundingClientRect();
        const tR = toEl.getBoundingClientRect();

        // Centro de cada marcador relativo al contenedor SVG
        const x1c = fR.left - cRect.left + fR.width  / 2;
        const y1c = fR.top  - cRect.top  + fR.height / 2;
        const x2c = tR.left - cRect.left + tR.width  / 2;
        const y2c = tR.top  - cRect.top  + tR.height / 2;

        // Radio real medido del DOM; fallback si no hay marker ref
        const r1 = fromMarkerEl ? fR.width / 2 : 14;
        const r2 = toMarkerEl   ? tR.width / 2 : 14;

        const dx = x2c - x1c, dy = y2c - y1c;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < r1 + r2 + TIP_EXTRA) continue; // sin espacio para flecha
        const ux = dx / len, uy = dy / len;

        nextArrows.push({
          x1: x1c + ux * (r1 + GAP),
          y1: y1c + uy * (r1 + GAP),
          x2: x2c - ux * (r2 + TIP_EXTRA),
          y2: y2c - uy * (r2 + TIP_EXTRA),
        });
      }
      setScaleCompareArrows(nextArrows);
    }
    const rafId = requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    if (scaleCompareFretboardRef.current) ro.observe(scaleCompareFretboardRef.current);
    return () => { cancelAnimationFrame(rafId); ro.disconnect(); };
  }, [showResolutionPoints, resolutionPoints, isNarrowBoardLayout, resOriginRowId, resDestRowId]);

  const kingBoxOverlay = useMemo(
    () => buildKingBoxOverlayMap({
      enabled: isKingBoxEligibleScale && showKingBoxes,
      mode: kingBoxMode,
      rootPc,
      maxFret,
    }),
    [isKingBoxEligibleScale, showKingBoxes, kingBoxMode, rootPc, maxFret]
  );

  // Ruta: los derivados vienen de routeDerived (useRouteFeature)



  // --------------------------------------------------------------------------
  // COMPONENTES UI INTERNOS: ELEMENTOS BASE
  // --------------------------------------------------------------------------

  function HoverCellNote(props) {
    return <HoverCellNoteImpl {...props} hoverCellNoteText={hoverCellNoteText} />;
  }

  function InfoTitle(props) {
    return <InfoTitleImpl {...props} isMobileLayout={isMobileLayout} onInfo={openMobileInfoPopover} />;
  }

  function FretInlayRow(props) {
    return <FretInlayRowImpl {...props} maxFret={maxFret} />;
  }

  function MobileMainFretboard(props) {
    return <MobileMainFretboardImpl {...props} maxFret={maxFret} />;
  }

  // --------------------------------------------------------------------------
  // COMPONENTES UI INTERNOS
  // --------------------------------------------------------------------------

  function Circle({ pc, role, fret, badge, kingTags = [] }) {
    const baseRole = role === "extra" ? "extra" : role;
    const tagList = Array.isArray(kingTags) ? kingTags : [];
    const baseStyle = circleStyle(baseRole);
    const boxShadowParts = [baseStyle.boxShadow].filter(Boolean);
    const hasBbKingTag = tagList.includes("bb");
    const hasAlbertKingTag = tagList.includes("albert");
    if (hasBbKingTag) boxShadowParts.push(`0 0 0 2px ${kingBoxColors.bb}`);
    if (hasAlbertKingTag) boxShadowParts.push(`0 0 0 ${hasBbKingTag ? 4 : 2}px ${kingBoxColors.albert}`);
    const kingTitle = tagList.length
      ? ` · ${tagList.map((tag) => tag === "bb" ? KING_BOX_DEFAULTS.bb.label : KING_BOX_DEFAULTS.albert.label).join(" + ")}`
      : "";
    return (
      <div
        className={`relative z-20 inline-flex items-center justify-center rounded-full text-[10px] font-semibold ${mobileVerticalOpenNoteClass(fret, isNarrowBoardLayout)}`}
        style={{ ...baseStyle, boxShadow: boxShadowParts.join(", ") }}
        title={`${pcToDualName(pc)} · ${intervalToDegreeToken(mod12(pc - rootPc))}${kingTitle}`}
      >
        {labelForPc(pc)}
        {badge ? (
          <span className="absolute -right-1 -top-1 inline-flex min-w-4 items-center justify-center rounded-full bg-white px-1 text-[9px] font-bold leading-none text-slate-700 shadow-sm ring-1 ring-slate-200">
            {badge}
          </span>
        ) : null}
      </div>
    );
  }

  function quartalRoleOfPc(pc) {
    const interval = mod12(pc - chordQuartalCurrentRootPc);
    const degreeRaw = intervalToSimpleChordDegreeToken(interval);
    return chordBadgeRoleFromDegreeLabel(degreeRaw, interval);
  }

  function labelForQuartalPc(pc) {
    const interval = mod12(pc - chordQuartalCurrentRootPc);
    const degreeRaw = intervalToSimpleChordDegreeToken(interval);
    const degree = formatChordBadgeDegree(degreeRaw);
    const note = spellNoteFromChordInterval(chordQuartalCurrentRootPc, interval, chordPreferSharps);

    const showI = !!showIntervalsLabel;
    const showN = !!showNotesLabel;

    if (!showI && !showN) return degree;
    if (showI && showN) return `${degree}-${note}`;
    if (showI) return degree;
    return note;
  }

  function quartalNoteNameForPc(pc) {
    const interval = mod12(pc - chordQuartalCurrentRootPc);
    return spellNoteFromChordInterval(chordQuartalCurrentRootPc, interval, chordPreferSharps);
  }

  function guideToneRoleOfPc(pc) {
    const interval = mod12(pc - chordRootPc);
    if (interval === mod12(guideToneDef.intervals[0])) return "root";
    if (interval === mod12(guideToneDef.intervals[1])) return "third";
    return String(guideToneDef.degreeLabels?.[2] || "7").includes("6") ? "sixth" : "seventh";
  }

  function labelForGuideTonePc(pc) {
    const interval = mod12(pc - chordRootPc);
    const idx = guideToneDef.intervals.findIndex((x) => mod12(x) === interval);
    const degreeRaw = guideToneDef.degreeLabels[idx] || intervalToSimpleChordDegreeToken(interval);
    const degree = formatChordBadgeDegree(degreeRaw);
    const note = spellNoteFromChordInterval(chordRootPc, interval, chordPreferSharps);

    const showI = !!showIntervalsLabel;
    const showN = !!showNotesLabel;
    if (!showI && !showN) return degree;
    if (showI && showN) return `${degree}-${note}`;
    if (showI) return degree;
    return note;
  }

  // --------------------------------------------------------------------------
  // COMPONENTES UI INTERNOS: ACORDES Y DETECCIÓN
  // --------------------------------------------------------------------------

  // Cuerdas al aire: al cambiar se descarta la posición elegida de la familia
  // activa para que se vuelva a resolver con la nueva regla del traste 0.
  function handleChordAllowOpenStringsChange(checked) {
    setChordAllowOpenStrings(checked);
    if (chordFamily === "quartal") {
      setChordQuartalSelectedFrets(null);
      setChordQuartalVoicingIdx(0);
    } else if (chordFamily === "guide_tones") {
      setGuideToneSelectedFrets(null);
      setGuideToneVoicingIdx(0);
    } else {
      setChordSelectedFrets(null);
      setChordVoicingIdx(0);
    }
  }

  // Cabecera del mástil de Acordes: interruptores con icono y rango de trastes.
  function renderChordFretboardHeader() {
    const openStringsHelp = chordFamily === "quartal"
      ? "Incluye cuerdas al aire (traste 0) en la búsqueda de voicings cuartales, aunque queden fuera del rango."
      : chordFamily === "guide_tones"
        ? "Incluye cuerdas al aire (traste 0) en la búsqueda de shells de notas guía, aunque queden fuera del rango."
        : "Permite el traste 0 en las posiciones, aunque quede fuera del rango. La distancia se calcula solo con las notas pisadas.";
    return (
      <ChordFretboardHeader
        InfoTitle={InfoTitle}
        allowOpenStrings={chordAllowOpenStrings}
        onAllowOpenStringsChange={handleChordAllowOpenStringsChange}
        openStringsHelp={openStringsHelp}
        keepZone={chordKeepZone}
        onKeepZoneChange={setChordKeepZone}
        fretWindow={chordFretWindow}
        sizeValue={chordWindowSizeRaw ?? String(chordFretWindow.effectiveSize)}
        onSizeChange={(rawValue) => {
          setChordWindowSizeRaw(rawValue);
          const n = parseInt(rawValue, 10);
          if (Number.isFinite(n) && n >= 1) setChordWindowSize(Math.min(FRET_WINDOW_MAX_SIZE, n));
        }}
        onSizeBlur={() => setChordWindowSizeRaw(null)}
        onMoveLeft={() => { if (chordFretWindow.canMoveLeft) setChordWindowStart(chordFretWindow.from - 1); }}
        onMoveRight={() => { if (chordFretWindow.canMoveRight) setChordWindowStart(chordFretWindow.from + 1); }}
        onResetWindow={resetChordWindowToFullNeck}
        showRange={!isMobileLayout}
      />
    );
  }

  function renderChordVoicingFilterSelector(className = "") {
    if (chordDetectMode || chordFamily !== "tertian") return null;
    const filterSelectClass = isMobileLayout ? UI_SELECT_SM_COMPACT : UI_SELECT_SM_AUTO;
    return (
      <div className={className}>
        <label className={UI_LABEL_SM} htmlFor="voicing-filter-select">Voicings</label>
        <select
          id="voicing-filter-select"
          data-testid="voicing-filter-select"
          className={filterSelectClass + " mt-1"}
          title="Filtra los voicings mostrados: Todos, Habituales o solo los Esenciales."
          value={chordVoicingFilterLevel}
          onChange={(e) => setChordVoicingFilterLevel(e.target.value)}
        >
          <option value="all">Todos</option>
          <option value="habitual">Habituales</option>
          <option value="essential">Esenciales</option>
        </select>
      </div>
    );
  }

  function ChordFretboard({ voicing, emptyMessage = "", roleForPc = chordRoleOfPc, labelForPc = labelForChordPc, noteNameForPc = chordPcToSpelledName }) {
    return (
      <ChordFretboardImpl
        voicing={voicing} emptyMessage={emptyMessage}
        roleForPc={roleForPc} labelForPc={labelForPc} noteNameForPc={noteNameForPc}
        maxFret={maxFret} isNarrowBoardLayout={isNarrowBoardLayout} showNonScale={showNonScale}
        colors={colors} HoverCellNote={HoverCellNote} MobileMainFretboard={MobileMainFretboard}
        windowRange={chordFretWindowFilter}
      />
    );
  }


  function ChordInvestigationCircle({ pc, fret, candidate, isBass, isPlaying = false, compactOpen = false }) {
    const role = buildDetectedCandidateRoleForPc(pc, candidate);
    const bg = colors[role] || colors.other;
    const dark = isDark(bg);
    const noteLabel = buildDetectedCandidateLabelForPc(pc, candidate, chordPreferSharps, showIntervalsLabel, showNotesLabel);
    return (
      <div
        className={`relative z-20 inline-flex ${fretNoteSizeClass(fret, isNarrowBoardLayout, compactOpen)} items-center justify-center rounded-full text-[10px] font-semibold transition-transform duration-150 ${isPlaying ? "scale-110" : ""}`}
        style={{
          backgroundColor: bg,
          color: role === "other" ? "#0f172a" : dark ? "#ffffff" : "#0f172a",
          boxShadow: isPlaying
            ? `0 0 0 3px ${rgba("#ffffff", 0.95)}, 0 0 0 6px ${rgba("#2563eb", 0.35)}, 0 10px 22px ${rgba("#2563eb", 0.22)}`
            : (isBass ? `inset 0 0 0 2px ${rgba("#000000", 0.95)}` : `0 0 0 2px ${rgba(bg, 0.25)}`),
        }}
        title={`${noteLabel}${isBass ? " · bajo" : ""}`}
      >
        {noteLabel}
      </div>
    );
  }

  function GuideToneFretboard({ voicing, emptyMessage = "" }) {
    return (
      <GuideToneFretboardImpl
        voicing={voicing} emptyMessage={emptyMessage}
        maxFret={maxFret} isNarrowBoardLayout={isNarrowBoardLayout} showNonScale={showNonScale}
        chordPreferSharps={chordPreferSharps} colors={colors}
        HoverCellNote={HoverCellNote} MobileMainFretboard={MobileMainFretboard}
        guideToneRoleOfPc={guideToneRoleOfPc} labelForGuideTonePc={labelForGuideTonePc}
        chordRootPc={chordRootPc} labelForCellAt={labelForCellAt}
        windowRange={chordFretWindowFilter}
      />
    );
  }

  function renderChordInvestigationFretboard() {
    return (
      <ManualChordPanel
        layout={{ isCompactLayout, isMobileLayout, isNarrowBoardLayout }}
        reading={{
          chordDetectSelectedNotes,
          chordDetectSelectedCandidate,
          studyData,
          chordDetectPhysicalPatternText,
          chordPreferSharps,
          chordDetectSelectedCandidateBadgeItems,
          chordDetectSelectedCandidateBassNote,
          colors,
        }}
        actions={{
          chordDetectClickAudio,
          setChordDetectClickAudio,
          fnPlayChordDetectSelection: playChordDetectSelection,
          fnPlayChordDetectVoicingTogether: playChordDetectVoicingTogether,
          clearChordDetectSelection,
          openMainChordStudy,
        }}
        reference={{
          chordDetectPrioritizeContext,
          updateChordDetectPrioritizeContext,
          chordRefEnabled,
          setChordRefEnabled,
          chordRefNatural,
          setChordRefNatural,
          CHORD_REF_NATURAL_LETTERS,
          chordRefAcc,
          setChordRefAcc,
          chordRefQuality,
          setChordRefQuality,
          CHORD_REF_QUALITIES,
        }}
        patternInput={{
          voicingInputText,
          setVoicingInputText,
          setChordDetectSelectedKeys,
          chordDetectMode,
          setChordDetectMode,
        }}
        fretboard={{
          chordDetectPanelRef,
          chordDetectPlayingKeys,
          chordDetectSelectedKeys,
          setChordDetectWindowStart,
          chordDetectWindowStartMin,
          chordDetectWindowFrom,
          chordDetectWindowTo,
          chordDetectWindowAllowedStartMax,
          MobileMainFretboard,
          chordDetectVisibleFrets,
          toggleChordDetectCell,
          mobileVerticalFretBorderClass,
          HoverCellNote,
          ChordInvestigationCircle,
          showNonScale,
          showIntervalsLabel,
          showNotesLabel,
          labelForCellAt,
          maxFret,
          chordDetectSpanNotice,
        }}
        candidates={{
          InfoTitle,
          DETECTED_CHORDS_INFO_TEXT,
          chordDetectCandidatesRanked,
          chordDetectCandidateId,
          selectDetectedCandidate,
          formatChordNamePure,
          applyDetectedCandidate,
          copyDetectedCandidateToNearSlot,
        }}
        staff={{ chordDetectStaffEvents, chordDetectSelectionPositionsText }}
        ui={{ UI_BTN_SM }}
      />
    );
  }

  function ClusterOverlapDebugPanel() {
    return (
      <section className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3">
        <div className="text-sm font-semibold text-slate-800">Prueba solape (traste 23)</div>
        <div className="mt-1 text-xs text-slate-600">Usa X, Y y tamaño para ajustar manualmente 4 círculos de prueba fuera del mástil.</div>

        <div className="mt-3 flex flex-wrap gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="mb-2 text-xs font-semibold text-slate-700">Vista previa</div>
            <div className="flex items-start gap-2">
              <div className="pt-7 text-[11px] font-semibold text-slate-600">23</div>
              <div className="relative h-8 w-[72px] rounded-lg border border-slate-200 bg-slate-50">
                {clusterTestDots.map((dot, idx) => (
                  <div
                    key={idx}
                    className="absolute rounded-full border-2 bg-white"
                    style={{
                      left: `${dot.x}px`,
                      top: `${dot.y}px`,
                      width: `${dot.size}px`,
                      height: `${dot.size}px`,
                      borderColor: dot.color,
                      transform: "translate(-50%, -50%)",
                    }}
                    title={`Círculo ${idx + 1}: x ${dot.x}, y ${dot.y}, tamaño ${dot.size}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid flex-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
            {clusterTestDots.map((dot, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-xs font-semibold text-slate-700">Círculo {idx + 1}</div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <div>
                    <label className={UI_LABEL_SM}>X</label>
                    <input
                      type="number"
                      className={UI_INPUT_SM + " mt-1 w-full"}
                      value={dot.x}
                      onChange={(e) => setClusterTestDot(idx, "x", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={UI_LABEL_SM}>Y</label>
                    <input
                      type="number"
                      className={UI_INPUT_SM + " mt-1 w-full"}
                      value={dot.y}
                      onChange={(e) => setClusterTestDot(idx, "y", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={UI_LABEL_SM}>Tamaño</label>
                    <input
                      type="number"
                      className={UI_INPUT_SM + " mt-1 w-full"}
                      value={dot.size}
                      onChange={(e) => setClusterTestDot(idx, "size", e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // --------------------------------------------------------------------------
  // COMPONENTES UI INTERNOS: MÁSTILES PRINCIPALES
  // --------------------------------------------------------------------------

  function RouteLabFretboard() {
    return (
      <RouteLabFretboardComponent
        route={{ routeLabPickNext, setRouteLabStartCode, setRouteLabPickNext, setRouteLabEndCode }}
        derived={{ routeLabIndexByCell, routeLabText, routeLabResult, routeLabDebugLines, routeStaffEvents, routeKeySignature }}
        fretboard={{
          isNarrowBoardLayout, maxFret,
          scalePcs, showExtra, extraPcs, showNonScale,
          rootPc, preferSharps,
          scaleIntervalLabels, spelledScaleNotes, spelledExtraNotes, extraIntervals,
          thirdOffsets, scaleName, debugMode, colors,
        }}
        ui={{ Circle, HoverCellNote, MobileMainFretboard, labelForPc }}
      />
    );
  }

  function Fretboard({ title, subtitle, mode, testId }) {
    // mode: scale | route
    const showAllNotes = showNonScale;
    const usesKingOverlay = mode === "scale" && isKingBoxEligibleScale && showKingBoxes;

    return (
      <PanelBlock
        data-testid={testId}
        title={<InfoTitle label={title} info={subtitle} />}
        titleTooltip={!isMobileLayout ? subtitle : ""}
        headerAside={mode === "route" ? (
            <div className="text-xs text-slate-600">
              {routeResult.reason ? (
                <span className="font-semibold text-rose-600">{routeResult.reason}</span>
              ) : (
                <span>
                  Ruta: {routeStartCode} {"\u2192"} {routeEndCode} | pasos: <b>{routeResult.path.length}</b>
                </span>
              )}
            </div>
          ) : null}
      >
        {isNarrowBoardLayout ? (
          <MobileMainFretboard
            renderCell={({ sIdx, fret, cellClassName }) => {
              const st = STRINGS[sIdx];
              const pc = mod12(st.pc + fret);
              const inScale = scalePcs.has(pc);
              const inExtra = showExtra && extraPcs.has(pc);
              const displayRole = getDisplayRole({ pc, inScale, inExtra });

              const cellKey = `${sIdx}:${fret}`;

              const routeIdx = mode === "route" ? routeIndexByCell.get(cellKey) : null;
              const inRoute = mode === "route" && routeIdx != null;
              const bgRoute = inRoute
                ? {
                    backgroundImage: `linear-gradient(0deg, ${rgba(colors.route, 0.28)} 0%, ${rgba(colors.route, 0.28)} 100%)`,
                    boxShadow: `inset 0 0 0 2px ${rgba("#000000", 0.9)}`,
                  }
                : {};

              const kingTags = usesKingOverlay ? Array.from(kingBoxOverlay.get(cellKey) || []) : [];
              const effectiveRole = displayRole ?? (kingTags.length ? roleOfPc(pc) : null);
              const shouldRender = effectiveRole !== null || showAllNotes || kingTags.length > 0;

              return (
                <div
                  key={`${sIdx}-${fret}`}
                  onClick={() => {
                    if (mode !== "route") return;
                    if (!inScale) return;
                    const code = `${sIdx + 1}${fret}`;
                    if (routePickNext === "start") {
                      setRouteStartCode(code);
                      setRoutePickNext("end");
                    } else {
                      setRouteEndCode(code);
                      setRoutePickNext("start");
                    }
                  }}
                  className={`group relative flex w-full overflow-visible items-center justify-center rounded-lg border ${cellClassName} ${
                    mobileVerticalFretBorderClass(fret)
                  } ${mode === "route" && inScale ? "cursor-pointer hover:ring-2 hover:ring-slate-300" : ""}`}
                  style={{ backgroundColor: fret === 0 ? "transparent" : FRET_CELL_BG, ...bgRoute }}
                >
                  <HoverCellNote sIdx={sIdx} fret={fret} visible={!shouldRender} />
                  {shouldRender && effectiveRole ? (
                    <Circle pc={pc} role={effectiveRole} fret={fret} sIdx={sIdx} badge={mode === "route" ? routeIdx : null} kingTags={kingTags} />
                  ) : showAllNotes ? (
                    <div className="text-[10px] text-slate-400">{labelForPc(pc)}</div>
                  ) : null}
                </div>
              );
            }}
          />
        ) : (
          <>
            {/* Cabecera de trastes */}
            <div className="grid items-center gap-1" style={{ gridTemplateColumns: fretGridCols(maxFret) }}>
              <div className="text-xs font-semibold text-slate-600">Cuerda</div>
              {Array.from({ length: maxFret + 1 }, (_, fret) => (
                <WebFretNumberHeader key={fret} fret={fret} />
              ))}
            </div>

            <div className="mt-2 space-y-1">
              {STRINGS.map((st, sIdx) => (
                <React.Fragment key={st.label}>
                  <div className="grid items-center gap-1" style={{ gridTemplateColumns: fretGridCols(maxFret) }}>
                    <div className="text-xs font-medium text-slate-700">{st.label}</div>

                    {Array.from({ length: maxFret + 1 }, (_, fret) => {
                      const pc = mod12(st.pc + fret);
                      const inScale = scalePcs.has(pc);
                      const inExtra = showExtra && extraPcs.has(pc);
                      const displayRole = getDisplayRole({ pc, inScale, inExtra });

                      const cellKey = `${sIdx}:${fret}`;

                      const routeIdx = mode === "route" ? routeIndexByCell.get(cellKey) : null;
                      const inRoute = mode === "route" && routeIdx != null;
                      const bgRoute = inRoute
                        ? {
                            backgroundImage: `linear-gradient(0deg, ${rgba(colors.route, 0.28)} 0%, ${rgba(colors.route, 0.28)} 100%)`,
                            boxShadow: `inset 0 0 0 2px ${rgba("#000000", 0.9)}`,
                          }
                        : {};

                      const kingTags = usesKingOverlay ? Array.from(kingBoxOverlay.get(cellKey) || []) : [];
                      const effectiveRole = displayRole ?? (kingTags.length ? roleOfPc(pc) : null);
                      const shouldRender = effectiveRole !== null || showAllNotes || kingTags.length > 0;

                      return (
                        <div
                          key={`${sIdx}-${fret}`}
                          onClick={() => {
                            // Selección rápida de inicio/fin SOLO en el mástil de ruta y sobre notas de la escala.
                            if (mode !== "route") return;
                            if (!inScale) return;
                            const code = `${sIdx + 1}${fret}`;
                            if (routePickNext === "start") {
                              setRouteStartCode(code);
                              setRoutePickNext("end");
                            } else {
                              setRouteEndCode(code);
                              setRoutePickNext("start");
                            }
                          }}
                          className={`group relative isolate flex h-8 overflow-visible items-center justify-center rounded-lg border ${
                            fret === 0 ? "border-slate-300" : "border-slate-200"
                          } ${shouldRender && displayRole ? "z-[4]" : "z-0"} ${mode === "route" && inScale ? "cursor-pointer hover:ring-2 hover:ring-slate-300" : ""}`}
                          style={{ backgroundColor: FRET_CELL_BG, ...bgRoute }}
                        >
                          {hasInlayCell(fret, sIdx) ? (
                            <div
                              className="pointer-events-none absolute left-1/2 z-0 -translate-x-1/2"
                              style={{ bottom: "-10px" }}
                            >
                              <div className="h-4 w-4 rounded-full opacity-95" style={{ backgroundColor: FRET_INLAY_BG }} />
                            </div>
                          ) : null}
                          <HoverCellNote sIdx={sIdx} fret={fret} visible={!shouldRender} />
                          {shouldRender && effectiveRole ? (
                            <Circle pc={pc} role={effectiveRole} fret={fret} sIdx={sIdx} badge={mode === "route" ? routeIdx : null} kingTags={kingTags} />
                          ) : showAllNotes ? (
                            <div className="text-[10px] text-slate-400">{labelForPc(pc)}</div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </React.Fragment>
              ))}
            </div>
          </>
        )}

        <div className="mt-3 space-y-1 text-xs text-slate-600">
          <div>
            Escala activa ({pcToName(rootPc, preferSharps)}): {scaleIntervalLabels.join(" – ")}
          </div>
          <div>
            Escala activa ({pcToName(rootPc, preferSharps)}): {spelledScaleNotes.join(" – ")}
          </div>

          {showExtra ? (
            <>
              <div>
                Extra ({pcToName(rootPc, preferSharps)}): {extraIntervals.map((i) => intervalToDegreeToken(i)).join(" – ")}
              </div>
              <div>
                Extra ({pcToName(rootPc, preferSharps)}): {spelledExtraNotes.join(" – ")}
              </div>
            </>
          ) : null}
        </div>
      </PanelBlock>
    );
  }

  // --------------------------------------------------------------------------
  // COMPONENTES UI INTERNOS: AYUDA / MANUAL
  // --------------------------------------------------------------------------


  // --------------------------------------------------------------------------
  // CONSTANTES DE UI Y LAYOUT
  // --------------------------------------------------------------------------

  const wrap = "mx-auto w-full p-3";
  const wrapStyle = isMobileLayout
    ? undefined
    : isCompactLayout
      ? { width: "100%" }
      : {
          width: "100%",
          minWidth: `${webAppWidthPx(maxFret, WEB_FRET_CELL_MIN_WIDTH_PX)}px`,
          maxWidth: `${webAppWidthPx(maxFret, WEB_FRET_CELL_MAX_WIDTH_PX)}px`,
        };

  // UI compacto (especialmente para Acordes)
  const UI_SELECT_SM = "h-7 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs shadow-sm hover:bg-sky-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed";
  const UI_SELECT_SM_TONE = "h-7 w-[60px] rounded-xl border border-slate-200 bg-white px-1 text-xs shadow-sm hover:bg-sky-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed";
  const UI_SELECT_SM_AUTO = "h-7 rounded-xl border border-slate-200 bg-white px-2 text-xs shadow-sm hover:bg-sky-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed";
  const UI_SELECT_SM_COMPACT = `${UI_SELECT_SM_AUTO} w-fit max-w-full`;
  const fnMaxLabelCh = (items, fallback = 8) => {
    const maxLen = (items || []).reduce((acc, item) => {
      const label = typeof item === "string" ? item : (item?.label ?? item?.value ?? "");
      return Math.max(acc, String(label).length);
    }, fallback);
    return `${Math.max(maxLen + 3, fallback)}ch`;
  };
  const fnLabelWidthCh = (label, fallback = 8, padding = 2) => {
    const len = Math.max(String(label || "").length + padding, fallback);
    return `${len}ch`;
  };
  const chordFamilySelectWidth = fnMaxLabelCh(CHORD_FAMILIES, 10);
  const chordQualitySelectWidth = fnMaxLabelCh(CHORD_QUALITIES, 10);
  const chordSuspensionSelectWidth = fnMaxLabelCh(["Sus —", "sus2", "sus4"], 8);
  const chordFormSelectWidth = fnMaxLabelCh(CHORD_FORMS, 10);
  const chordInversionSelectWidth = fnMaxLabelCh(chordInversionOptions, 10);
  const chordSelectClass = isMobileLayout ? UI_SELECT_SM_COMPACT : UI_SELECT_SM;
  const chordAutoSelectClass = isMobileLayout ? UI_SELECT_SM_COMPACT : UI_SELECT_SM_AUTO;
  const _chordVoicingSelectClass = isMobileLayout ? UI_SELECT_SM_COMPACT : `${UI_SELECT_SM} min-w-0 flex-1`;
  const chordMobileEditorGridClass = "grid min-w-0 items-start justify-items-start gap-2 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]";
  const chordMobileEditorTertianGridClass = "grid min-w-0 items-start gap-2 [grid-template-columns:minmax(0,1fr)_minmax(0,1fr)]";
  const UI_BTN_SM = "h-7 w-7 rounded-xl border border-slate-200 bg-white text-xs font-semibold shadow-sm hover:bg-sky-50 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed";
  const UI_INPUT_SM = "h-7 rounded-xl border border-slate-200 bg-white px-2 text-xs shadow-sm hover:bg-sky-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed";
  const UI_LABEL_SM = "block text-[11px] font-semibold text-slate-700";
  const UI_HELP_SM = "text-[11px] text-slate-500";
  const UI_EXT_GRID = "mt-1 grid grid-cols-3 gap-x-3 gap-y-1 text-xs";
  const nearSlotDesktopEditorClass = "flex flex-wrap items-end gap-2";

  // Estado visual de b/# (solo para acordes): si la tónica es nota negra, resaltamos b o # según la ortografía.
  const chordAccidental = !NATURAL_PCS.has(mod12(chordRootPc));

  const scaleOptions = useMemo(
    () => Object.keys(SCALE_PRESETS).sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" })),
    []
  );
  const scaleSelectWidth = fnMaxLabelCh(scaleOptions.map((item) => scaleOptionLabel(item)), 18);
  const harmonyModeSelectWidth = fnMaxLabelCh(["Diatónica", "Funcional menor (V7)"], 20);

  const effectiveBoards = isMobileLayout
    ? {
        scale: mobileActiveSection === "scale",
        scaleCompare: mobileActiveSection === "scaleCompare",
        route: mobileActiveSection === "route",
        chords: mobileActiveSection === "chords",
        nearChords: mobileActiveSection === "nearChords",
        standards: mobileActiveSection === "standards",
        configuration: mobileMenuOpen,
      }
    : showBoards;

  const selectedQuickPresetIndex = Math.max(0, Math.min(QUICK_PRESET_COUNT - 1, parseInt(selectedQuickPresetSlot, 10) || 0));
  const selectedQuickPreset = quickPresets[selectedQuickPresetIndex] || null;
  const tonalContextSummary = `${pcToName(rootPc, preferSharps)} ${scaleName} · armonización ${harmonyMode === "functional_minor" ? "funcional menor" : "diatónica"}`;
  const standards = useStandardsFeature({
    standardsPanelActive: effectiveBoards.standards,
    isMobileLayout,
    onApplyToNearChords: applyStandardChordSetToNearChords,
  });
  const { notice: standardsNotice, catalog, mobileCatalog, selection, chart, actions } = standards;
  externalSwipeGuardsRef.current = !!(mobileCatalog?.mobileStandardsCatalogOpen) || manualOpen || studyOpen;
  const themeSoftBg = themeObjectBg;
  const themeHoverBg = themeObjectBg;
  const themeDisabledControlText = isDark(themeDisabledControlBg) ? "#f8fafc" : "#64748b";
  const themeDisabledControlBorder = isDark(themeDisabledControlBg) ? "#475569" : "#cbd5e1";
  const themeFretInlayBg = mixHexColors(themeSectionHeaderBg, "#71a3c1", 0.46);
  const mobileRenderedCenterSection = mobileSectionTransition?.fromSection || mobileActiveSection;
  const mobileRenderedSectionIdx = MOBILE_BOTTOM_NAV_OPTIONS.findIndex((option) => option.value === mobileRenderedCenterSection);
  const mobilePrevSection = mobileRenderedSectionIdx > 0 ? MOBILE_BOTTOM_NAV_OPTIONS[mobileRenderedSectionIdx - 1].value : null;
  const mobileNextSection =
    mobileRenderedSectionIdx >= 0 && mobileRenderedSectionIdx < MOBILE_BOTTOM_NAV_OPTIONS.length - 1
      ? MOBILE_BOTTOM_NAV_OPTIONS[mobileRenderedSectionIdx + 1].value
      : null;
  const mobileTransitionTargetSection = mobileSectionTransition?.targetSection || null;
  const mobileTransitionDirection = mobileSectionTransition?.direction || 0;
  const mobileRenderedPrevSection = mobileTransitionDirection < 0 ? mobileTransitionTargetSection : mobilePrevSection;
  const mobileRenderedNextSection = mobileTransitionDirection > 0 ? mobileTransitionTargetSection : mobileNextSection;
  const mobileBottomNavSelectedSection = mobileActiveSection;
  const appThemeStyle = {
    backgroundColor: themePageBg,
    backgroundImage: "none",
    "--page-bg": themePageBg,
    "--panel-bg": themeElementBg,
    "--panel-soft-bg": themeSoftBg,
    "--panel-hover-bg": themeHoverBg,
    "--section-header-bg": themeSectionHeaderBg,
    "--subsection-header-bg": themeObjectBg,
    "--fret-inlay-bg": themeFretInlayBg,
    "--fret-inlay-bg-soft": rgba(themeFretInlayBg, 0.78),
    "--control-disabled-bg": themeDisabledControlBg,
    "--control-disabled-text": themeDisabledControlText,
    "--control-disabled-border": themeDisabledControlBorder,
  };

  function chordControlsSummary() {
    const raw = chordFamily === "quartal"
      ? `${chordQuartalDisplayName}${chordQuartalDegreeText ? ` · ${chordQuartalDegreeText}` : ""}`
      : chordFamily === "guide_tones"
        ? guideToneSectionDisplayName
        : chordSectionDisplayName;
    return String(raw || "").replace(/\s+·\s+/g, " - ");
  }

  const mobileChordSummaryFullText = chordControlsSummary();
  const hideDesktopTonalContextOnConfiguration = !isMobileLayout && !isCompactLayout && effectiveBoards.configuration;

  useEffect(() => {
    if (!isMobileLayout) {
      setMobileChordSummaryUseCompact(false);
      return undefined;
    }

    const node = mobileChordSummaryMeasureRef.current;
    if (!node) {
      setMobileChordSummaryUseCompact(false);
      return undefined;
    }

    let frameId = 0;
    const update = () => {
      frameId = 0;
      setMobileChordSummaryUseCompact(node.scrollWidth > node.clientWidth + 1);
    };
    const schedule = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(update);
    };

    schedule();
    const ResizeObserverImpl = typeof window !== "undefined" ? window.ResizeObserver : undefined;
    const observer = ResizeObserverImpl ? new ResizeObserverImpl(schedule) : null;
    if (observer) observer.observe(node);
    if (typeof window !== "undefined") window.addEventListener("resize", schedule);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      if (observer) observer.disconnect();
      if (typeof window !== "undefined") window.removeEventListener("resize", schedule);
    };
  }, [isMobileLayout, mobileRenderedCenterSection, chordDetectMode, mobileChordSummaryFullText]);

  function renderChordBadgeStripBlock(className = "") {
    const commonClass = className.trim();
    if (chordFamily === "quartal") {
      return (
        <div className={commonClass} data-testid="chord-chips">
          <span data-testid="chord-family-state" className="sr-only">{chordFamily}</span>
          <span data-testid="chord-title" className="sr-only">{chordQuartalDisplayName}</span>
          <span data-testid="chord-controls-summary" aria-hidden="true" className="sr-only" data-content={chordSectionDisplayName} />
          <ChordNoteBadgeStrip items={chordQuartalBadgeItems} bassNote={chordQuartalBassNote} colorMap={colors} />
        </div>
      );
    }
    if (chordFamily === "guide_tones") {
      return (
        <div className={commonClass} data-testid="chord-chips">
          <span data-testid="chord-family-state" className="sr-only">{chordFamily}</span>
          <span data-testid="chord-title" className="sr-only">{guideToneDisplayName}</span>
          <span data-testid="chord-controls-summary" aria-hidden="true" className="sr-only" data-content={chordSectionDisplayName} />
          <ChordNoteBadgeStrip items={guideToneBadgeItems} bassNote={guideToneBassNote} colorMap={colors} />
        </div>
      );
    }
    return (
      <div className={commonClass} data-testid="chord-chips">
        <span data-testid="chord-family-state" className="sr-only">{chordFamily}</span>
        <span data-testid="chord-title" className="sr-only">{chordBaseDisplayName}</span>
        <span data-testid="chord-controls-summary" aria-hidden="true" className="sr-only" data-content={chordSectionDisplayName} />
        <ChordNoteBadgeStrip items={chordHeaderBadgeItems} bassNote={chordHeaderBassNote} colorMap={colors} />
      </div>
    );
  }

  function renderMainChordVoicingPicker(className = "") {
    if (chordDetectMode) return null;
    const isQuartal = chordFamily === "quartal";
    const isGuideTones = chordFamily === "guide_tones";
    const voicings = isQuartal ? chordQuartalVoicings : isGuideTones ? guideToneVoicings : chordVoicingsFiltered;
    const currentIdx = isQuartal ? chordQuartalVoicingIdx : isGuideTones ? guideToneVoicingIdx : chordResolvedSelection.idx;
    const selectedFrets = isQuartal ? chordQuartalSelectedFrets : isGuideTones ? guideToneSelectedFrets : chordResolvedSelection.frets;
    const setIdx = isQuartal ? setChordQuartalVoicingIdx : isGuideTones ? setGuideToneVoicingIdx : setChordVoicingIdx;
    const setSelectedFrets = isQuartal ? setChordQuartalSelectedFrets : isGuideTones ? setGuideToneSelectedFrets : setChordSelectedFrets;
    const voicingOptionLabels = voicings.map((v, i) => `${i + 1}. ${v.frets}${isQuartal && v.quartalDegree != null ? ` · ${fnBuildQuartalDegreeLabel(v.quartalDegree)}` : ""} (${v.isCopied ? "C " : ""}dist ${v.reach ?? (v.span + 1)})`);
    const voicingOptionLabelsMobile = voicings.map((v, i) => `${i + 1}. ${v.frets}`);
    const effectiveLabels = isMobileLayout ? voicingOptionLabelsMobile : voicingOptionLabels;
    const selectedOptionIdx = Math.max(0, voicings.findIndex((v) => v.frets === (selectedFrets || voicings[currentIdx]?.frets || "")));
    const selectedVoicingLabel = effectiveLabels[selectedOptionIdx] || "Voicing";
    const voicingSelectClass = isMobileLayout ? `${UI_SELECT_SM_COMPACT} w-[108px] shrink-0` : UI_SELECT_SM_AUTO;

    const selectIdx = (nextIdx) => {
      if (!voicings.length) return;
      const normalized = (nextIdx + voicings.length) % voicings.length;
      const nextVoicing = voicings[normalized] || null;
      if (isGuideTones) {
        lastGuideToneVoicingRef.current = nextVoicing;
      } else if (isQuartal) {
        lastChordQuartalVoicingRef.current = nextVoicing;
      } else {
        lastChordVoicingRef.current = nextVoicing;
      }
      setIdx(normalized);
      setSelectedFrets(nextVoicing?.frets ?? null);
    };

    return (
      <div className={className.trim()}>
        <span data-testid="active-voicing-pattern" aria-hidden="true" className="sr-only">{selectedFrets || voicings[currentIdx]?.frets || ""}</span>
        <label className={UI_LABEL_SM}>
          {!isQuartal && !isGuideTones && chordVoicingsTotalCount > MAX_VOICING_OPTIONS
            ? `Voicing (${voicings.length} de ${chordVoicingsTotalCount} opciones)`
            : `Voicing (${voicings.length} opciones)`}
        </label>
        <div className="mt-1 flex items-center gap-1.5">
          <button
            type="button"
            className={UI_BTN_SM}
            title="Anterior"
            onClick={() => selectIdx(currentIdx - 1)}
            disabled={!voicings.length}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <select
            className={voicingSelectClass}
            data-testid="voicing-select"
            style={isMobileLayout ? undefined : { width: fnLabelWidthCh(selectedVoicingLabel, 20, 2), maxWidth: "218px" }}
            value={selectedFrets || voicings[currentIdx]?.frets || ""}
            onChange={(e) => {
              const frets = e.target.value;
              const nextIdx = voicings.findIndex((v) => v.frets === frets);
              if (nextIdx >= 0) selectIdx(nextIdx);
            }}
            disabled={!voicings.length}
          >
            {voicings.map((v, i) => (
              <option key={`${v.frets}-${i}`} value={v.frets}>
                {effectiveLabels[i]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={UI_BTN_SM}
            title="Siguiente"
            onClick={() => selectIdx(currentIdx + 1)}
            disabled={!voicings.length}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        {!isQuartal && !isGuideTones && chordDbError ? <div className="mt-1 text-[11px] font-semibold text-rose-600">{chordDbError}</div> : null}
        {import.meta.env.DEV && !isQuartal && !isGuideTones && (
          <button
            type="button"
            className="mt-1 text-[10px] text-slate-400 underline"
            title="Copiar debug voicings (solo DEV)"
            onClick={() => {
              const seq = [];
              let si = currentIdx;
              for (let i = 0; i < 5; i++) {
                si = (si + 1 + voicings.length) % voicings.length;
                seq.push(voicings[si]?.frets ?? null);
              }
              const detail = (v) => ({ ...guitaristicBreakdown(v), isCopied: v.isCopied ?? false });
              const dbg = {
                filterLevel: chordVoicingFilterLevel,
                keepZone: chordKeepZone,
                allowOpenStrings: chordAllowOpenStrings,
                chordVoicingIdx,
                fullCount: chordVoicingsDisplay.length,
                displayCount: chordVoicingsDisplay.length,
                filteredCount: voicings.length,
                activeFrets: selectedFrets,
                fullListFirst20: chordVoicingsDisplay.slice(0, 20).map(detail),
                filteredList: voicings.map(detail),
                dropdownListFirst20: voicings.slice(0, 20).map(detail),
                nextSequenceFromCurrent: seq,
              };
              const json = JSON.stringify(dbg, null, 2);
              navigator.clipboard?.writeText(json).catch(() => {});
              console.log("VoicingDebug:", json);
            }}
          >
            dbg
          </button>
        )}
      </div>
    );
  }

  function openMainChordStudy() {
    setStudyTarget("main");
    setStudyOpen(true);
  }

  function renderMainChordDistControl(className = "") {
    if (chordDetectMode) return null;
    return (
      <div className={className}>
        <label className={UI_LABEL_SM}>Dist.</label>
        <select
          className={chordSelectClass + " mt-1"}
          data-testid="select-dist"
          value={chordMaxDist}
          onChange={(e) => setChordMaxDist(parseInt(e.target.value, 10))}
        >
          {[4, 5, 6].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </div>
    );
  }

  function _renderDesktopChordSummaryCard() {
    if (isMobileLayout || chordDetectMode) return null;
    return (
      <div
        className="rounded-2xl border border-slate-200 p-3 text-left shadow-sm ring-1 ring-slate-200"
        style={{ backgroundColor: "var(--subsection-header-bg, #ebf2fa)" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-slate-800">Resumen del acorde</div>
            <div className="mt-1 text-[13px] font-semibold leading-5 text-slate-600">{mobileChordSummaryFullText}</div>
          </div>
          <button
            type="button"
            className={UI_BTN_SM + " w-auto px-3"}
            title="Abre el análisis del acorde, del voicing y de sus tensiones."
            onClick={openMainChordStudy}
          >
            Estudiar
          </button>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            {renderChordBadgeStripBlock()}
          </div>
          <div className="ml-auto flex shrink-0 items-end gap-2">
            {renderMainChordVoicingPicker("shrink-0")}
            {renderMainChordDistControl("w-[50px] shrink-0")}
          </div>
        </div>
      </div>
    );
  }

  function renderMobileChordSummaryCard() {
    // Texto limpio del nombre completo: "Dmaj7 · Cuatriada · Abierto · 1ª inversión"
    const fullClean = mobileChordSummaryFullText
      .replace(/\s*\([^)]+\)\s*$/, "")
      .replace(/\s+-\s+/g, " · ");
    // Separar nombre base (en azul) del resto (en negro)
    const dotIdx = fullClean.indexOf(" · ");
    const displayBase = dotIdx >= 0 ? fullClean.slice(0, dotIdx) : fullClean;
    const displayRest = dotIdx >= 0 ? fullClean.slice(dotIdx) : "";
    // Frets del voicing activo
    const activeFrets =
      chordFamily === "quartal"
        ? (activeQuartalVoicing?.frets || null)
        : chordFamily === "guide_tones"
          ? (activeGuideToneVoicing?.frets || null)
          : (activeChordVoicing?.frets || null);

    return (
      <div className="overflow-hidden rounded-2xl shadow-sm ring-1 ring-slate-200">
        {/* Sección superior: nombre del acorde (clickable) */}
        <button
          type="button"
          className="w-full px-3 pt-3 pb-2 bg-white text-left"
          onClick={() => setMobileChordEditorOpen(true)}
        >
          <div className="inline-flex flex-wrap items-baseline gap-x-0.5 text-sm font-semibold leading-snug">
            <span className="text-sky-700">{displayBase}</span>
            {displayRest ? <span className="text-slate-800">{displayRest}</span> : null}
          </div>
        </button>
        {/* Chips (notas con colores) */}
        <div className="bg-white px-3 pb-3">
          {renderChordBadgeStripBlock()}
        </div>
        {/* Separador */}
        <div className="border-t border-slate-200" />
        {/* Sección inferior: editar + voicing + dist */}
        <div className="bg-white px-3 py-3">
          <div className="flex flex-wrap items-end gap-2">
            <button
              type="button"
              className={UI_BTN_SM + " w-auto px-3"}
              title="Abrir editor de acorde"
              onClick={() => setMobileChordEditorOpen(true)}
              aria-label="Editar acorde"
            >
              Editar
            </button>
            {renderChordVoicingFilterSelector("shrink-0")}
            <CopyVoicingButton frets={activeFrets} />
            {renderMainChordVoicingPicker()}
            {renderMainChordDistControl("shrink-0")}
          </div>
          {/* Estudiar (cuerdas al aire y zona anterior están en la cabecera del mástil) */}
          <div className="mt-2 rounded-xl border border-slate-200 px-3 py-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <button
                type="button"
                className={`${UI_BTN_SM} ml-auto inline-flex items-center justify-center`}
                title="Abre el análisis del acorde, del voicing y de sus tensiones."
                onClick={openMainChordStudy}
                aria-label="Estudiar acorde"
              >
                <BookOpen className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
        {/* Span oculto para medir overflow (compatibilidad con useEffect existente) */}
        <span
          ref={mobileChordSummaryMeasureRef}
          className="pointer-events-none invisible absolute"
          aria-hidden="true"
        >
          {mobileChordSummaryFullText}
        </span>
      </div>
    );
  }

  function buildTonalContextProps() {
    return {
      panel: { tonalContextRef, tonalContextSummary },
      root: { scaleRootLetter, setScaleRootLetter, scaleRootAcc, setScaleRootAcc, setRootPc },
      notation: { accMode, setAccMode },
      scale: { scaleName, setScaleName, scaleOptions, scaleOptionLabel, scaleSelectWidth, customInput, setCustomInput },
      harmony: { harmonyMode, setHarmonyMode, harmonyModeSelectWidth },
      extra: { extraInput, setExtraInput, showExtra, setShowExtra },
      kingBox: { isKingBoxEligibleScale, showKingBoxes, setShowKingBoxes, kingBoxMode, setKingBoxMode, kingBoxColors, setKingBoxColors },
      summary: { scaleTetradDegreesText, scaleTetradNotesText },
      ui: { ToggleButton, UI_LABEL_SM, UI_SELECT_SM, UI_SELECT_SM_TONE, UI_SELECT_SM_AUTO, UI_INPUT_SM, UI_BTN_SM },
    };
  }

  function configPanelProps() {
    return {
      view: { showNotesLabel, setShowNotesLabel, showIntervalsLabel, setShowIntervalsLabel, maxFret, setMaxFret, showNonScale, setShowNonScale, debugMode, setDebugMode },
      theme: { themePageBg, setThemePageBg, themeObjectBg, setThemeObjectBg, themeSectionHeaderBg, setThemeSectionHeaderBg, themeElementBg, setThemeElementBg, themeDisabledControlBg, setThemeDisabledControlBg },
      colorState: { colors, setColor, legend },
      presets: { selectedQuickPresetSlot, setSelectedQuickPresetSlot, quickPresets, loadQuickPreset, selectedQuickPresetIndex, selectedQuickPreset, saveQuickPreset, QUICK_PRESET_COUNT },
      actions: { exportUiConfig, resetUiConfig, importConfigInputRef },
      layout: { effectiveBoards, scaleIntervals },
      ui: { ToggleButton, UI_LABEL_SM, UI_SELECT_SM, UI_BTN_SM },
    };
  }

  function boardVisibilityForSection(section) {
    return {
      scale: section === "scale",
      scaleCompare: section === "scaleCompare",
      route: section === "route",
      chords: section === "chords",
      nearChords: section === "nearChords",
      standards: section === "standards",
      configuration: section === "configuration",
    };
  }

  function renderMobileTonalContextCard() {
    return (
      <div
        className="flex w-full items-center gap-2 rounded-2xl border border-slate-200 p-3 text-left shadow-sm ring-1 ring-slate-200"
        style={{ backgroundColor: "var(--subsection-header-bg, #ebf2fa)" }}
      >
        <button
          type="button"
          className="min-w-0 flex-1 text-left"
          onClick={() => setMobileTonalContextOpen(true)}
        >
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-800">Contexto tonal</div>
            <div className="mt-1 truncate text-xs font-semibold text-slate-600">{tonalContextSummary}</div>
          </div>
        </button>
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-600 hover:text-slate-900"
            onClick={(e) => openMobileInfoPopover(e, "Contexto tonal", TONAL_CONTEXT_TOOLTIP)}
            aria-label="Información sobre Contexto tonal"
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="inline-flex h-7 w-7 items-center justify-center rounded-xl text-slate-500 hover:bg-sky-50 hover:text-slate-900"
            onClick={() => setMobileTonalContextOpen(true)}
            aria-label="Abrir contexto tonal"
          >
            <ChevronRight className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
    );
  }

  // ── Comparador de escalas ───────────────────────────────────────────────────

  function ScaleCompareBoard() {
    // Mismo label que NearChordSlot.jsx
    const LBL = "block text-[11px] font-semibold text-slate-700";

    const originDerived = scaleCompareDerived.length === 2
      ? (resolutionSwapped ? scaleCompareDerived[1] : scaleCompareDerived[0])
      : null;
    const destDerived = scaleCompareDerived.length === 2
      ? (resolutionSwapped ? scaleCompareDerived[0] : scaleCompareDerived[1])
      : null;

    function updateRow(id, field, value) {
      setScaleCompareRows((prev) => prev.map((r) => r.id === id ? { ...r, [field]: value } : r));
    }

    function toggleVisible(id) {
      setScaleCompareVisible((prev) => toggleScaleCompareVisibleFn(prev, id));
    }

    function toggleAcc(rowId, accValue) {
      const row = scaleCompareRows.find((r) => r.id === rowId);
      updateRow(rowId, "rootAcc", row?.rootAcc === accValue ? "" : accValue);
    }

    function scalesInCell(pc) {
      return scaleCompareDerived.filter((d) => d.pcs.has(pc));
    }

    function circleLabel(d, pc) {
      if (showIntervalsLabel) return d.intervalMap.get(pc) ?? "·";
      if (showNotesLabel) return pcToName(pc, d.preferSharps);
      return "·";
    }

    function renderCell(pc, fret, sIdx, isDesktop) {
      const entries = scalesInCell(pc);
      const hasAny = entries.length > 0;
      const n = entries.length;

      // Indicador visual para notas-objetivo de resolución
      const isResDest = showResolutionPoints && hasAny && resolutionDestPcSet.has(pc);
      const haloEl = isResDest ? (
        <div className="absolute inset-0 z-[3] flex items-center justify-center pointer-events-none">
          <div className="h-7 w-7 rounded-full ring-2 ring-amber-400/70" />
        </div>
      ) : null;

      let cellContent;
      if (!hasAny) {
        cellContent = showNonScale ? (
          <div className="pointer-events-none relative z-[1] text-[10px] text-slate-400">{labelForPc(pc)}</div>
        ) : null;
      } else if (n === 1) {
        const d = entries[0];
        const ring = NEAR_CHORD_SLOT_COLORS[d.row.id]?.border || "#64748b";
        cellContent = (
          <div
            className="pointer-events-none relative z-[5]"
            ref={(el) => {
              const key = `${sIdx}-${fret}-${d.row.id}`;
              if (el) scaleCompareMarkerRefs.current.set(key, el);
              else scaleCompareMarkerRefs.current.delete(key);
            }}
          >
            <FretNoteMarker
              color={d.row.color}
              ring={ring}
              label={circleLabel(d, pc)}
              size={fret === 0 ? "s" : "m"}
            />
          </div>
        );
      } else {
        // 2 escalas en la misma celda: posicionamiento absoluto igual que NearChords
        const isFret0 = fret === 0;
        // Desktop: par lado-a-lado en celdas normales (como NearChords)
        // Mobile: apilar verticalmente siempre (calibratedClusterPos desborda en columnas estrechas)
        const getPos = isFret0
          ? (i) => (isDesktop ? fret0ClusterPos(n, i) : fret0ClusterPosMobile(n, i))
          : (i) => isDesktop
            ? (calibratedClusterPos(n, i) || { left: "50%", top: "50%", transform: "translate(-50%, -50%)" })
            : mobileNonFret0ClusterPos(n, i);
        // Desktop no-fret0: "pair" (26px) — caben bien en celdas de ~65px
        // Mobile o fret0: "cal" (21px) — caben en columnas estrechas/apiladas
        const size = isFret0 || !isDesktop ? "cal" : "pair";

        cellContent = (
          <div className="absolute inset-0 z-[5] pointer-events-none">
            {entries.slice(0, 2).map((d, i) => {
              const ring = NEAR_CHORD_SLOT_COLORS[d.row.id]?.border || "#64748b";
              return (
                <div
                  key={d.row.id}
                  className="absolute"
                  style={getPos(i)}
                  ref={(el) => {
                    const key = `${sIdx}-${fret}-${d.row.id}`;
                    if (el) scaleCompareMarkerRefs.current.set(key, el);
                    else scaleCompareMarkerRefs.current.delete(key);
                  }}
                >
                  <FretNoteMarker
                    color={d.row.color}
                    ring={ring}
                    label={circleLabel(d, pc)}
                    size={size}
                  />
                </div>
              );
            })}
          </div>
        );
      }

      if (!isDesktop) return haloEl ? <>{haloEl}{cellContent}</> : cellContent;

      return (
        <div
          key={fret}
          ref={(el) => {
            if (el) scaleCompareCellRefs.current.set(`${sIdx}-${fret}`, el);
            else scaleCompareCellRefs.current.delete(`${sIdx}-${fret}`);
          }}
          className={`group relative isolate flex h-8 overflow-visible items-center justify-center rounded-lg border ${
            fret === 0 ? "border-slate-300" : "border-slate-200"
          } ${hasAny ? "z-[4]" : "z-0"}`}
          style={{ backgroundColor: FRET_CELL_BG }}
        >
          {hasInlayCell(fret, sIdx) ? (
            <div className="pointer-events-none absolute left-1/2 z-0 -translate-x-1/2" style={{ bottom: "-10px" }}>
              <div className="h-4 w-4 rounded-full opacity-95" style={{ backgroundColor: FRET_INLAY_BG }} />
            </div>
          ) : null}
          {haloEl}
          {cellContent}
        </div>
      );
    }

    const mobileFret0TopPx = isNarrowBoardLayout
      ? computeMobileFret0TopPadding(Math.max(0, ...STRINGS.map((_, sIdx) =>
          scalesInCell(mod12(STRINGS[sIdx].pc)).length
        )))
      : 0;

    return (
      <PanelBlock
        data-testid="scale-compare-panel"
        title={<InfoTitle label="Comparador de escalas" info={SCALE_COMPARE_INFO_TEXT} />}
        titleTooltip={!isMobileLayout ? SCALE_COMPARE_INFO_TEXT : ""}
      >
        {/* ── 4 filas — 2 columnas en desktop, 1 en mobile ────────────────── */}
        <div className={`mt-2 ${isNarrowBoardLayout ? "space-y-1.5" : "grid grid-cols-2 gap-2"}`}>
          {scaleCompareRows.map((row) => {
            const isVisible = scaleCompareVisible.includes(row.id);
            const activeFlat  = row.rootAcc === "b";
            const activeSharp = row.rootAcc === "#";
            return (
              <div
                key={row.id}
                data-testid={`scale-compare-row-${row.id}`}
                className={`flex flex-wrap items-end gap-x-2 gap-y-1 rounded-lg border px-2 py-1.5 transition-all ${
                  isVisible ? "border-slate-300" : "border-slate-200 bg-slate-50"
                }`}
                style={isVisible ? {
                  backgroundColor: rgba(row.color, 0.20),
                  boxShadow: `inset 3px 0 0 0 ${row.color}, 0 1px 2px 0 rgba(0,0,0,0.05)`,
                } : undefined}
              >
                {/* Ver — siempre normal, es el control que activa la fila */}
                <button
                  type="button"
                  data-testid={`scale-compare-toggle-${row.id}`}
                  onClick={() => toggleVisible(row.id)}
                  title={isVisible ? "Ocultar del mástil" : "Ver en mástil (máx. 2 simultáneas)"}
                  className={`h-7 rounded-xl px-2 text-sm ring-1 shadow-sm ${isVisible ? "bg-sky-600 text-white ring-sky-600" : "bg-white text-slate-700 ring-slate-200 hover:bg-sky-50 hover:text-slate-900"}`}
                >
                  Ver
                </button>

                {/* Tono + Escala + Fondo */}
                <div className="flex min-w-0 flex-1 flex-wrap items-end gap-x-2 gap-y-1">

                  {/* Tono */}
                  <div className="flex flex-col items-start gap-0.5">
                    <span className={LBL}>Tono</span>
                    <div className="flex items-center gap-1">
                      <select
                        data-testid={`scale-compare-letter-${row.id}`}
                        className={UI_SELECT_SM_TONE}
                        style={{ width: "50px" }}
                        value={row.rootLetter}
                        onChange={(e) => updateRow(row.id, "rootLetter", e.target.value)}
                        title="Nota raíz"
                      >
                        {SCALE_COMPARE_LETTERS.map((l) => <option key={l} value={l}>{l}</option>)}
                      </select>
                      <button
                        type="button"
                        data-testid={`scale-compare-flat-${row.id}`}
                        className={`${UI_BTN_SM} ${activeFlat ? "!bg-[#71a3c1] !text-slate-900 !border-[#71a3c1]" : ""}`}
                        onClick={() => toggleAcc(row.id, "b")}
                        title="Bemol"
                      >b</button>
                      <button
                        type="button"
                        data-testid={`scale-compare-sharp-${row.id}`}
                        className={`${UI_BTN_SM} ${activeSharp ? "!bg-[#71a3c1] !text-slate-900 !border-[#71a3c1]" : ""}`}
                        onClick={() => toggleAcc(row.id, "#")}
                        title="Sostenido"
                      >#</button>
                    </div>
                  </div>

                  {/* Escala */}
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                    <span className={LBL}>Escala</span>
                    <select
                      data-testid={`scale-compare-scale-${row.id}`}
                      className={`${UI_SELECT_SM} w-full`}
                      value={row.scaleName}
                      onChange={(e) => updateRow(row.id, "scaleName", e.target.value)}
                      title="Escala"
                    >
                      {SCALE_COMPARE_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>

                  {/* Fondo */}
                  <div className="flex flex-col items-start gap-0.5">
                    <ColorPickerPopover
                      value={row.color}
                      onChange={(v) => updateRow(row.id, "color", v)}
                      label="Fondo"
                      data-testid={`scale-compare-color-${row.id}`}
                    />
                  </div>

                </div>
              </div>
            );
          })}
        </div>

        {/* ── leyenda de escalas visibles ──────────────────────────────────── */}
        {scaleCompareDerived.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
            {scaleCompareDerived.map((d) => (
              <span key={d.row.id} className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full border border-slate-300/50 shadow-sm" style={{ backgroundColor: d.row.color }} />
                <span className="font-medium">{d.row.rootLetter}{d.row.rootAcc} {d.row.scaleName}</span>
              </span>
            ))}
          </div>
        )}

        {/* ── Puntos de resolución ──────────────────────────────────────── */}
        <div
          data-testid="scale-resolution-block"
          className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-700">Puntos de resolución</span>
            <button
              type="button"
              data-testid="scale-resolution-toggle"
              onClick={() => setShowResolutionPoints((v) => !v)}
              title={showResolutionPoints ? "Desactivar puntos de resolución" : "Activar puntos de resolución"}
              className={`h-6 rounded-full px-3 text-xs ring-1 shadow-sm transition-colors ${
                showResolutionPoints
                  ? "bg-amber-500 text-white ring-amber-500"
                  : "bg-white text-slate-700 ring-slate-200 hover:bg-amber-50 hover:ring-amber-300"
              }`}
            >
              {showResolutionPoints ? "ON" : "OFF"}
            </button>
          </div>
          {scaleCompareDerived.length < 2 ? (
            <p className="mt-1 text-xs text-slate-500">
              Selecciona dos escalas para ver puntos de resolución.
            </p>
          ) : (
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span>
                <span className="font-medium">Origen:</span>{" "}
                <span className="font-semibold" style={{ color: originDerived.row.color }}>
                  {originDerived.row.rootLetter}{originDerived.row.rootAcc}{" "}
                  {originDerived.row.scaleName}
                </span>
              </span>
              <span className="text-slate-400">→</span>
              <span>
                <span className="font-medium">Destino:</span>{" "}
                <span className="font-semibold" style={{ color: destDerived.row.color }}>
                  {destDerived.row.rootLetter}{destDerived.row.rootAcc}{" "}
                  {destDerived.row.scaleName}
                </span>
              </span>
              <button
                type="button"
                data-testid="scale-resolution-swap"
                onClick={() => setResolutionSwapped((v) => !v)}
                title="Intercambiar origen y destino"
                className="rounded px-2 py-0.5 text-xs ring-1 ring-slate-200 bg-white hover:bg-slate-100 hover:ring-slate-300"
              >
                ⇄ Intercambiar
              </button>
            </div>
          )}
        </div>

        {/* ── mástil ─────────────────────────────────────────────────────── */}
        {scaleCompareDerived.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Activa hasta 2 escalas para visualizarlas en el mástil.</p>
        ) : isNarrowBoardLayout ? (
          <div className="relative" ref={scaleCompareFretboardRef}>
            <MobileMainFretboard
              fret0TopPadding={mobileFret0TopPx}
              renderCell={({ sIdx, fret, cellClassName }) => {
                const pc = mod12(STRINGS[sIdx].pc + fret);
                return (
                  <div
                    key={`${sIdx}-${fret}`}
                    ref={(el) => {
                      if (el) scaleCompareCellRefs.current.set(`${sIdx}-${fret}`, el);
                      else scaleCompareCellRefs.current.delete(`${sIdx}-${fret}`);
                    }}
                    className={`relative flex w-full overflow-visible items-center justify-center rounded-lg border ${cellClassName} ${mobileVerticalFretBorderClass(fret)}`}
                    style={{ backgroundColor: fret === 0 ? "transparent" : FRET_CELL_BG }}
                  >
                    {renderCell(pc, fret, sIdx, false)}
                  </div>
                );
              }}
            />
            {showResolutionPoints && scaleCompareArrows.length > 0 && (
              <svg
                className="pointer-events-none absolute inset-0 z-10 overflow-visible"
                aria-hidden="true"
                data-testid="scale-resolution-arrows"
                style={{ width: "100%", height: "100%" }}
              >
                <defs>
                  <marker id="sc-resolve-arrow-m" markerWidth="7" markerHeight="5" refX="5" refY="2.5" orient="auto">
                    <polygon points="0 0, 7 2.5, 0 5" fill="#f59e0b" />
                  </marker>
                </defs>
                {scaleCompareArrows.map((a, i) => (
                  <line key={i} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2}
                        stroke="#f59e0b" strokeWidth="2" strokeOpacity="0.85"
                        markerEnd="url(#sc-resolve-arrow-m)" />
                ))}
              </svg>
            )}
          </div>
        ) : (
          <>
            <div className="grid items-center gap-1" style={{ gridTemplateColumns: fretGridCols(maxFret) }}>
              <div className="text-xs font-semibold text-slate-600">Cuerda</div>
              {Array.from({ length: maxFret + 1 }, (_, fret) => (
                <WebFretNumberHeader key={fret} fret={fret} />
              ))}
            </div>
            <div className="relative mt-2 space-y-1" ref={scaleCompareFretboardRef}>
              {STRINGS.map((st, sIdx) => (
                <React.Fragment key={st.label}>
                  <div className="grid items-center gap-1" style={{ gridTemplateColumns: fretGridCols(maxFret) }}>
                    <div className="text-xs font-medium text-slate-700">{st.label}</div>
                    {Array.from({ length: maxFret + 1 }, (_, fret) => {
                      const pc = mod12(st.pc + fret);
                      return renderCell(pc, fret, sIdx, true);
                    })}
                  </div>
                </React.Fragment>
              ))}
              {showResolutionPoints && scaleCompareArrows.length > 0 && (
                <svg
                  className="pointer-events-none absolute inset-0 z-10 overflow-visible"
                  aria-hidden="true"
                  data-testid="scale-resolution-arrows"
                  style={{ width: "100%", height: "100%" }}
                >
                  <defs>
                    <marker id="sc-resolve-arrow" markerWidth="7" markerHeight="5" refX="5" refY="2.5" orient="auto">
                      <polygon points="0 0, 7 2.5, 0 5" fill="#f59e0b" />
                    </marker>
                  </defs>
                  {scaleCompareArrows.map((a, i) => (
                    <line key={i} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2}
                          stroke="#f59e0b" strokeWidth="2" strokeOpacity="0.85"
                          markerEnd="url(#sc-resolve-arrow)" />
                  ))}
                </svg>
              )}
            </div>
          </>
        )}

        {/* ── Lista de puntos de resolución ────────────────────────────── */}
        {showResolutionPoints && resolutionPoints.length > 0 && destDerived && (
          <div className="mt-3" data-testid="scale-resolution-list">
            <p className="mb-1.5 text-xs font-semibold text-slate-600">
              Hacia{" "}
              <span style={{ color: destDerived.row.color }}>
                {destDerived.row.rootLetter}{destDerived.row.rootAcc} {destDerived.row.scaleName}
              </span>
              :
            </p>
            <ol className="space-y-0.5">
              {resolutionPoints.map((c, i) => (
                <li
                  key={`${c.stringIdx}-${c.destFret}`}
                  className="flex flex-wrap items-baseline gap-x-2 gap-y-0 rounded px-1.5 py-0.5 text-xs even:bg-slate-50"
                >
                  <span className="w-4 shrink-0 text-right text-slate-400">{i + 1}.</span>
                  <span className="shrink-0 font-semibold text-slate-700">{c.stringLabel}</span>
                  <span className="shrink-0 text-slate-500">tr.{c.originFret}→{c.destFret}</span>
                  <span className="shrink-0">
                    <span className="font-mono text-slate-600">{c.originLabel}</span>
                    <span className="mx-0.5 text-slate-400">→</span>
                    <span className="font-mono font-bold text-amber-600">{c.destLabel}</span>
                  </span>
                  <span className="text-slate-500">({c.destRoleName})</span>
                  <span className={`ml-auto shrink-0 font-medium ${Math.abs(c.distance) === 1 ? "text-emerald-600" : "text-slate-500"}`}>
                    {c.distance > 0 ? "+" : ""}{c.distance}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </PanelBlock>
    );
  }

  function renderBoardPanels(boardVisibility, { paneClassName = "space-y-3", includeMobileTonalContext = false } = {}) {
    const showMobileTonalContext = includeMobileTonalContext && !boardVisibility.standards && !boardVisibility.scaleCompare;
    return (
      <div className={paneClassName}>
        {showMobileTonalContext ? renderMobileTonalContextCard() : null}
        {boardVisibility.scale ? <><Fretboard title="Escala" subtitle={SCALE_INFO_TEXT} mode="scale" testId="fretboard-scale" /><ChromaticEnclosures /></> : null}
        {boardVisibility.scaleCompare ? <ScaleCompareBoard /> : null}
        {boardVisibility.route ? (
          <PanelBlock
            data-testid="route-panel"
            title={<InfoTitle label="Ruta musical" info={routeLabPickHelpText} />}
            titleTooltip={!isMobileLayout ? routeLabPickHelpText : ""}
            headerAside={<div className="text-xs text-slate-600">
                {routeLabResult.reason ? (
                  <span className="font-semibold text-rose-600">{routeLabResult.reason}</span>
                ) : (
                  <span>
                    Ruta: {routeLabStartCode} {"\u2192"} {routeLabEndCode} | pasos: <b>{routeLabResult.path.length}</b>
                  </span>
                )}
              </div>}
          >
            <div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_76px] gap-2 sm:grid-cols-2 xl:grid-cols-[150px_150px_220px]">
              <div>
                <label className={UI_LABEL_SM}>Inicio</label>
                <input
                  data-testid="route-start-input"
                  className={UI_INPUT_SM + " mt-1 w-full"}
                  value={routeLabStartCode}
                  inputMode="numeric"
                  maxLength={3}
                  onChange={(e) => setRouteLabStartCode(sanitizePosCodeInput(e.target.value))}
                />
              </div>
              <div>
                <label className={UI_LABEL_SM}>Fin</label>
                <input
                  data-testid="route-end-input"
                  className={UI_INPUT_SM + " mt-1 w-full"}
                  value={routeLabEndCode}
                  inputMode="numeric"
                  maxLength={3}
                  onChange={(e) => setRouteLabEndCode(sanitizePosCodeInput(e.target.value))}
                />
              </div>
              <div>
                <label className={UI_LABEL_SM}>Máx. notas</label>
                <select className={UI_SELECT_SM + " mt-1"} value={routeLabMaxPerString} onChange={(e) => setRouteLabMaxPerString(parseInt(e.target.value, 10))}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3">
              <RouteLabFretboard />
            </div>
          </PanelBlock>
        ) : null}

        {boardVisibility.chords ? (
          <ChordsPanel
            layout={{ isMobileLayout, mobileChordEditorOpen, setMobileChordEditorOpen }}
            chordCtrl={{
              chordDetectMode, setChordDetectMode,
              chordCopyNotice,
              chordFamily, setChordFamily,
              chordRootPc, setChordRootPc,
              chordSpellPreferSharps, setChordSpellPreferSharps,
              chordAccidental,
              chordQuality, setChordQuality,
              chordSuspension, setChordSuspension,
              chordStructure, applyChordStructureSelection,
              chordForm, setChordForm, setChordPositionForm,
              chordInversion, setChordInversion, chordInversionOptions,
              chordExt7, setChordExt7,
              chordExt6, setChordExt6,
              chordExt9, setChordExt9,
              chordExt11, setChordExt11,
              chordExt13, setChordExt13,
              chordOmit, setChordOmit,
              chordFifth, setChordFifth,
              chordNinth, setChordNinth,
              chordEnginePlan,
              chordControlsTitle,
              chordBaseDisplayName,
            }}
            quartalCtrl={{
              chordQuartalType, setChordQuartalType,
              chordQuartalVoices, setChordQuartalVoices,
              chordQuartalSpread, setChordQuartalSpread,
              chordQuartalReference, setChordQuartalReference,
              chordQuartalScaleName, setChordQuartalScaleName,
            }}
            guideToneCtrl={{
              guideToneQuality, setGuideToneQuality,
              guideToneForm, setGuideToneForm,
              guideToneInversion, setGuideToneInversion,
            }}
            uiCls={{
              chordSelectClass, chordAutoSelectClass,
              chordMobileEditorGridClass, chordMobileEditorTertianGridClass,
              nearSlotDesktopEditorClass,
              chordFamilySelectWidth, chordFormSelectWidth,
              chordInversionSelectWidth, chordSuspensionSelectWidth, chordQualitySelectWidth,
            }}
            voicingData={{
              chordQuartalUiText, chordQuartalStepText,
              activeQuartalVoicing, chordQuartalVoicingIdx, chordQuartalVoicings,
              quartalRoleOfPc, labelForQuartalPc, quartalNoteNameForPc,
              activeGuideToneVoicing, guideToneVoicingIdx, guideToneVoicings,
              activeChordVoicing: chordActiveVoicingDisplay, chordVoicingIdx, chordVoicingsDisplay,
              chordFretWindow, chordVoicingsOutOfRange, chordQuartalVoicingsOutOfRange, guideToneVoicingsOutOfRange,
              chordDbError, chordVoicingsResolving,
            }}
            detectArea={{ chordDetectInvestigationAreaRef, chordDetectClearMinHeight }}
            renderFns={{
              renderChordBadgeStripBlock,
              renderMainChordVoicingPicker,
              renderMainChordDistControl,
              renderMobileChordSummaryCard,
              renderChordInvestigationFretboard,
              renderChordFretboardHeader,
              renderChordVoicingFilterSelector,
              openMainChordStudy,
              InfoTitle,
              ChordFretboard,
              GuideToneFretboard,
            }}
          />
        ) : null}

        {boardVisibility.nearChords ? (
          <KeyProgressionAnalyzer
            open={keyAnalyzerOpen}
            setOpen={setKeyAnalyzerOpen}
            input={keyAnalyzerInput}
            setInput={setKeyAnalyzerInput}
            expandedModal={keyAnalyzerExpandedModal}
            setExpandedModal={setKeyAnalyzerExpandedModal}
            modalScaleIdxs={keyAnalyzerModalScaleIdxs}
            setModalScaleIdxs={setKeyAnalyzerModalScaleIdxs}
            keyScaleIdxs={keyAnalyzerKeyScaleIdxs}
            setKeyScaleIdxs={setKeyAnalyzerKeyScaleIdxs}
            expandedKeys={keyAnalyzerExpandedKeys}
            setExpandedKeys={setKeyAnalyzerExpandedKeys}
            modalSectionOpen={keyAnalyzerModalSectionOpen}
            setModalSectionOpen={setKeyAnalyzerModalSectionOpen}
          />
        ) : null}

        <NearChordsPanel
          visible={boardVisibility.nearChords}
          nearSlots={nearSlots}
          nearComputed={nearComputed}
          nearWindowStart={nearWindowStart}
          nearWindowSize={nearWindowSize}
          nearWindowSizeRaw={nearWindowSizeRaw}
          nearAutoScaleSync={nearAutoScaleSync}
          nearBgColors={nearBgColors}
          mobileNearChordEditorIdx={mobileNearChordEditorIdx}
          nearFrom={nearFrom}
          nearTo={nearTo}
          nearStartMax={nearStartMax}
          nearTonalityAnalysis={nearTonalityAnalysis}
          isMobileLayout={isMobileLayout}
          isNarrowBoardLayout={isNarrowBoardLayout}
          showNonScale={showNonScale}
          showIntervalsLabel={showIntervalsLabel}
          showNotesLabel={showNotesLabel}
          colors={colors}
          maxFret={maxFret}
          labelForCellAt={labelForCellAt}
          updateNearSlot={updateNearSlot}
          setNearWindowStart={setNearWindowStart}
          setNearWindowSize={setNearWindowSize}
          setNearWindowSizeRaw={setNearWindowSizeRaw}
          setNearAutoScaleSync={setNearAutoScaleSync}
          nearProgressionId={nearProgressionId}
          onNearProgressionChange={handleNearProgressionChange}
          nearProgressionStyleId={nearProgressionStyleId}
          onNearStyleChange={handleNearStyleChange}
          nearParallelLabel={nearAutoScaleSync ? getProgressionParallelLabel(nearProgressionId, scaleName, pcToName(rootPc, preferSharps)) : null}
          setNearBgColor={setNearBgColor}
          setStudyTarget={setStudyTarget}
          setStudyOpen={setStudyOpen}
          setMobileNearChordEditorIdx={setMobileNearChordEditorIdx}
          openMobileInfoPopover={openMobileInfoPopover}
          nearSlotFamilyOf={nearSlotFamilyOf}
          buildNearSlotNoteMeta={buildNearSlotNoteMeta}
          buildNearSlotStudyEntry={buildNearSlotStudyEntry}
        />

        {boardVisibility.standards ? (
          <StandardsPanel
            layout={{ isMobileLayout }}
            notice={standardsNotice}
            catalog={catalog}
            mobileCatalog={mobileCatalog}
            selection={selection}
            chart={chart}
            actions={actions}
            ui={{ UI_BTN_SM, UI_LABEL_SM, UI_INPUT_SM, InfoTitle }}
          />
        ) : null}

        {(boardVisibility.chords || boardVisibility.nearChords) ? (
          <StudyPanel
            study={{ studyData, studyOpen, setStudyOpen }}
            tonal={{ rootPc, autoPreferSharps, scaleName, scaleIntervals, scaleNotesText, harmonyMode, harmonizedScale }}
            reference={{ refChordDisplayName, chordRefEnabled }}
            chordContext={{ chordRootPc, chordPreferSharps }}
            display={{ showIntervalsLabel, showNotesLabel, colors }}
            ui={{ InfoTitle, CHORD_STUDY_INFO_TEXT, UI_BTN_SM }}
          />
        ) : null}

        {boardVisibility.configuration ? (
          <div className="hidden xl:block">
            <AppConfigPanel {...configPanelProps()} />
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="app-theme min-h-screen overflow-x-auto text-slate-900" style={appThemeStyle}>
      <style>{`
        @keyframes mobile-section-slide-next {
          from { opacity: 0.55; transform: translate3d(calc(-33.333333% + 96px), 0, 0); }
          to { opacity: 1; transform: translate3d(calc(-33.333333% + 0px), 0, 0); }
        }
        @keyframes mobile-section-slide-prev {
          from { opacity: 0.55; transform: translate3d(calc(-33.333333% - 96px), 0, 0); }
          to { opacity: 1; transform: translate3d(calc(-33.333333% + 0px), 0, 0); }
        }
        .mobile-section-slide {
          --mobile-section-drag-x: 0px;
          display: flex;
          align-items: flex-start;
          width: 300%;
          touch-action: pan-y;
          transform: translate3d(calc(-33.333333% + var(--mobile-section-drag-x)), 0, 0);
          transition: transform 760ms cubic-bezier(0.22, 1, 0.36, 1), opacity 760ms cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform, opacity;
        }
        .mobile-section-pane {
          flex: 0 0 33.333333%;
          min-width: 0;
          width: 33.333333%;
        }
        .mobile-section-slide[data-motion="next"] {
          animation: mobile-section-slide-next 760ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .mobile-section-slide[data-motion="prev"] {
          animation: mobile-section-slide-prev 760ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        @media (prefers-reduced-motion: reduce) {
          .mobile-section-slide {
            transition: none !important;
          }
          .mobile-section-slide[data-motion] {
            animation: none !important;
          }
        }
        .app-theme .bg-white { background-color: var(--panel-bg) !important; }
        .app-theme .bg-sky-50 { background: var(--panel-soft-bg) !important; background-image: none !important; }
        .app-theme .bg-sky-100 { background: var(--panel-soft-bg) !important; background-image: none !important; }
        .app-theme .hover\\:bg-sky-50:hover { background-color: var(--panel-hover-bg) !important; }
        .app-theme select:disabled,
        .app-theme textarea:disabled,
        .app-theme button:disabled,
        .app-theme input:disabled:not([type="checkbox"]):not([type="radio"]) {
          background-color: var(--control-disabled-bg) !important;
          border-color: var(--control-disabled-border) !important;
          color: var(--control-disabled-text) !important;
          opacity: 1 !important;
        }
        .app-theme select:disabled:hover,
        .app-theme textarea:disabled:hover,
        .app-theme button:disabled:hover,
        .app-theme input:disabled:not([type="checkbox"]):not([type="radio"]):hover {
          background-color: var(--control-disabled-bg) !important;
          border-color: var(--control-disabled-border) !important;
          color: var(--control-disabled-text) !important;
        }
        .app-theme input[type="color"]:disabled {
          cursor: not-allowed;
        }
      `}</style>
      <div className={`fixed inset-0 z-40 bg-slate-900/35 transition-opacity duration-200 ${mobileMenuOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setMobileMenuOpen(false)} />
      <div ref={appRootRef} className={`${wrap} ${isCompactLayout ? "pb-28" : ""}`.trim()} style={wrapStyle}>
        <AppHeader
          appVersion={APP_VERSION}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          effectiveBoards={effectiveBoards}
          selectBoardView={selectBoardView}
          importConfigInputRef={importConfigInputRef}
          importUiConfigFromFile={importUiConfigFromFile}
          configNotice={configNotice}
          UI_BTN_SM={UI_BTN_SM}
          setManualOpen={setManualOpen}
        />
        <PwaStatus />

        <div className="space-y-4">
          <div className="space-y-4">
            <div className="space-y-4">
              {!isMobileLayout && !hideDesktopTonalContextOnConfiguration && !effectiveBoards.scaleCompare ? <TonalContextPanel {...buildTonalContextProps()} /> : null}
            </div>

            {/* MÁSTILES */}
            <div
              className={isMobileLayout ? "space-y-3 overflow-x-hidden" : "space-y-3"}
              onPointerDown={handleMobileSectionPointerDown}
              onPointerMove={handleMobileSectionPointerMove}
              onPointerUp={handleMobileSectionPointerEnd}
              onPointerCancel={handleMobileSectionPointerCancel}
              onClickCapture={handleMobileSectionClickCapture}
            >
              <div
                ref={mobileSectionSlideRef}
                key={isMobileLayout ? mobileRenderedCenterSection : "desktop-sections"}
                className={isMobileLayout ? "mobile-section-slide" : "space-y-3"}
                data-motion={isMobileLayout ? mobileSectionMotion : undefined}
                onTransitionEnd={isMobileLayout ? handleMobileSectionSlideTransitionEnd : undefined}
              >
                {isMobileLayout ? (
                  <div className="mobile-section-pane px-1 pointer-events-none">
                    {mobileRenderedPrevSection ? renderBoardPanels(boardVisibilityForSection(mobileRenderedPrevSection), { includeMobileTonalContext: true }) : <div className="min-h-[420px]" />}
                  </div>
                ) : null}
                {renderBoardPanels(
                  isMobileLayout ? boardVisibilityForSection(mobileRenderedCenterSection) : effectiveBoards,
                  {
                    paneClassName: isMobileLayout ? "mobile-section-pane space-y-3 px-1" : "space-y-3",
                    includeMobileTonalContext: isMobileLayout,
                  }
                )}
                {isMobileLayout ? (
                  <div className="mobile-section-pane px-1 pointer-events-none">
                    {mobileRenderedNextSection ? renderBoardPanels(boardVisibilityForSection(mobileRenderedNextSection), { includeMobileTonalContext: true }) : <div className="min-h-[420px]" />}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

        </div>
        {isMobileLayout && mobileTonalContextOpen ? (
          <>
            <div
              className="fixed inset-0 z-40 bg-slate-900/35 xl:hidden"
              onClick={() => setMobileTonalContextOpen(false)}
            />
            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 xl:hidden">
              <div className="w-full max-w-[720px] max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
                <div className="sticky top-0 flex items-start justify-between gap-3 border-b border-slate-200 bg-[#c7d8e5] px-3 py-3">
                  <div className="min-w-0">
                    <div className="text-base font-semibold text-slate-800">Contexto tonal</div>
                    <div className="mt-1 text-xs font-semibold text-slate-600">{tonalContextSummary}</div>
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm"
                    onClick={() => setMobileTonalContextOpen(false)}
                    title="Cerrar contexto tonal"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="p-3">
                  <TonalContextFields {...buildTonalContextProps()} />
                </div>
              </div>
            </div>
          </>
        ) : null}
        {mobileMenuOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
            <div
              className="w-full max-w-[420px] overflow-y-auto rounded-2xl bg-sky-100 shadow-2xl ring-1 ring-slate-200 sm:max-w-[720px]"
              style={{ maxHeight: "calc(100dvh - 32px)" }}
            >
              <div className="sticky top-0 z-10 flex items-start justify-between gap-3 rounded-t-2xl border-b border-slate-200 bg-[#c7d8e5] px-3 py-3">
                <div className="min-w-0">
                  <div className="text-base font-semibold text-slate-800">Configuración</div>
                  <div className="text-xs text-slate-600">Ajustes globales y visuales de la app.</div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" className={UI_BTN_SM + " w-auto px-3"} onClick={() => setManualOpen(true)}>
                    Ayuda
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm"
                    onClick={() => setMobileMenuOpen(false)}
                    title="Cerrar configuración"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="p-3">
                <AppConfigPanel {...configPanelProps()} />
              </div>
            </div>
          </div>
        ) : null}
        {isMobileLayout && mobileChordEditorOpen && !chordDetectMode ? (
          <div
            className="fixed inset-0 z-40 touch-none overscroll-contain bg-slate-900/35 xl:hidden"
            onClick={() => setMobileChordEditorOpen(false)}
            onTouchMove={(e) => e.preventDefault()}
            onWheel={(e) => e.preventDefault()}
          />
        ) : null}
        <MobileInfoPopover
          mobileInfoPopover={mobileInfoPopover}
          onClose={() => setMobileInfoPopover(null)}
        />
        {isCompactLayout ? (
          <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-30 flex justify-center px-3 xl:hidden">
            <div className="pointer-events-auto w-[min(92vw,430px)] rounded-[30px] border border-slate-200/80 bg-white/96 p-2 shadow-[0_14px_38px_rgba(15,23,42,0.16)] backdrop-blur-md">
              <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${MOBILE_BOTTOM_NAV_OPTIONS.length}, minmax(0, 1fr))` }}>
              {MOBILE_BOTTOM_NAV_OPTIONS.map((option) => {
                const isNavActive = isMobileLayout
                  ? mobileBottomNavSelectedSection === option.value
                  : showBoards[option.value] === true;
                return (
                <button
                  key={option.value}
                  type="button"
                  data-testid={`mobile-nav-${option.value}`}
                  data-active={isNavActive ? "true" : "false"}
                  className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-[22px] px-1.5 py-2 text-[10px] font-semibold leading-tight transition-colors ${isNavActive ? "bg-[#71a3c1] text-slate-900 shadow-[0_8px_20px_rgba(113,163,193,0.28)]" : "bg-transparent text-slate-600 hover:bg-sky-50 hover:text-slate-900"}`}
                  onClick={() => selectBoardView(option.value)}
                  title={option.label}
                  aria-disabled={mobileSectionTransition ? "true" : undefined}
                >
                  <option.icon className={`shrink-0 ${isNavActive ? "h-[18px] w-[18px]" : "h-[17px] w-[17px]"}`} aria-hidden="true" />
                  <span className={`block max-w-full text-center leading-tight ${option.value === "standards" ? "text-[9px]" : ""}`}>{option.label}</span>
                </button>
                );
              })}
              </div>
            </div>
          </div>
        ) : null}
              <ManualOverlay open={manualOpen} onClose={() => setManualOpen(false)} UI_BTN_SM={UI_BTN_SM} />
        <AppFooter />
      </div>
    </div>
  );
}
