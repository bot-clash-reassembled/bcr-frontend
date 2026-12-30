import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { deepEqual } from 'fast-equals';
import {
    Part,
    LOCAL_STORAGE_KEYS,
    ApiDesign,
    SESSION_STORAGE_KEYS,
    ApiParticipation,
    BOT_PART_PROPERTIES
} from '../types';
import { GRID_SIZE, ApiDesignTemplate, PartDragData } from './types';
import { initializeShieldPoints, placePart } from './placement';
import { useCalculateDesignStats } from './hooks';
import { PartsList } from './PartsList';
import { Grid } from './Grid';
import { DetailsPane } from "./DetailsPane";
import { ControlsPane } from "./ControlsPane";
import { DesignerPageHeader } from "./DesignerPageHeader";
import { useActiveDesign, useCurrentUserParticipation } from "../hooks";
import { fetchApiReponse } from "../SpinnerButton";
import { NarrowScreenStub } from "../NarrowScreenStub";
import { InfoBanner } from "../InfoBanner";

export const Main: React.FC = () => {
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const slotSelectedViaQuery = queryParams.get('selectedSlot') || '1';
    const slotSelected = parseInt(slotSelectedViaQuery, 10);
    const defaultSelectedSlot = 1 <= slotSelected && slotSelected <= 5 ? slotSelected : 1;

    const [selectedSlot, setSelectedSlot] = useState<number>(defaultSelectedSlot);
    const [isSlotSelectionEnabled, setIsSlotSelectionEnabled] = useState(true);
    const [designId, setDesignId] = useState<number>(null);
    const [designName, setDesignName] = useState<string>(null);
    const [designColor, setDesignColor] = useState<string>(null);
    const [placedParts, setPlacedParts] = useState<Record<number, Part>>({});
    const [partsClipboard, setPartsClipboard] = useState<Record<number, Part>>({});
    const [designStateSnapshot, setDesignStateSnapshot] = useState({});
    const [partsRegistry, setPartsRegistry] = useState<Part[]>([]);
    const [designTemplatesRegistry, setDesignTemplatesRegistry] = useState<ApiDesignTemplate[]>([]);
    const [dragData, setDragData] = useState<PartDragData | null>(null);
    const [hoveredPart, setHoveredPart] = useState<Part | null>(null);
    const [selectedLibraryPart, setSelectedLibraryPart] = useState<Part | null>(null);
    const [selectedDesignPart, setSelectedDesignPart] = useState<Part | null>(null);
    const [leftDockDetailsPane, setLeftDockDetailsPane] = useState<boolean>(null);

    const navigate = useNavigate();
    const { participation, updateParticipation, resetParticipation } = useCurrentUserParticipation();
    const { activeDesign, updateActiveDesign, resetActiveDesign } = useActiveDesign();

    const exploreBattleResult = queryParams.get('exploreBattleResult');
    const isExploringBattleResult = exploreBattleResult === 'left' || exploreBattleResult === 'right';
    const hasPartsInDesign = Object.keys(placedParts).length > 0;
    const hasPartsInClipboard = Object.keys(partsClipboard).length > 0;
    const isDesignSaved = !!designId;
    const currentDesignInTournament = isDesignSaved && !!activeDesign && activeDesign.id === designId;
    const anotherDesignInTournament = isDesignSaved && !!activeDesign && activeDesign.id !== designId;
    const isCurrentSlotReadonly = isExploringBattleResult || currentDesignInTournament;

    const { isDesignValid, APSummary, vitalityStats, libraryPartDiff, designPartDiff } = useCalculateDesignStats(placedParts, selectedLibraryPart, selectedDesignPart);
    const hasUnsavedChanges = useMemo(() => {
        return !deepEqual(designStateSnapshot, { designName, designColor, placedParts });
    }, [designName, designColor, placedParts, designStateSnapshot]);

    const handleSaveClick = async () => {
        if (isCurrentSlotReadonly || !hasPartsInDesign || !hasUnsavedChanges) return;

        const partToIdsMapping = Object.fromEntries(
            Object.entries(placedParts).map(([key, part]) => [key, part[BOT_PART_PROPERTIES.partId]])
        );
        const design: ApiDesign = {
            name: designName,
            color: designColor,
            slot: selectedSlot,
            parts: partToIdsMapping,
        };
        if (isDesignSaved) design.id = designId;
        const url = isDesignSaved
            ? `/api/v1/designs/${designId}`
            : '/api/v1/designs';

        return await fetchApiReponse(
            () => fetch(url, {
                method: isDesignSaved ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(design),
            }),
            'saving'
        );
    };

    const handleSaveResult = (data: ApiDesign) => {
        localStorage.setItem(`${LOCAL_STORAGE_KEYS.designSlot_PREFIX}${selectedSlot}`, JSON.stringify(data));
        setDesignId(data.id);
        const initializedParts = initializeShieldPoints(data.parts);
        setPlacedParts(initializedParts);
        setDesignStateSnapshot({
            designName: data.name,
            designColor: data.color,
            placedParts: initializedParts,
        });
    };

    const handleTryBattle = () => {
        if (isExploringBattleResult || !isDesignValid || !isDesignSaved || hasUnsavedChanges) return;

        sessionStorage.setItem(
            SESSION_STORAGE_KEYS.tryBattleDesign,
            localStorage.getItem(`${LOCAL_STORAGE_KEYS.designSlot_PREFIX}${selectedSlot}`),
        );

        navigate('/battle-sim');
    };

    const handleEnterTournamentClick = async () => {
        if (isExploringBattleResult || !isDesignValid || !isDesignSaved || currentDesignInTournament || hasUnsavedChanges || anotherDesignInTournament) return;

        setIsSlotSelectionEnabled(false);

        let errorMessage = null;
        const operationName = 'entering tournament';
        try {
            const response = await fetch('/api/v1/participations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    design_id: designId,
                })
            });
            if (response.ok) {
                return await response.json();
            } else if (response.status === 400) {
                const errJson = await response.json();
                if ('detail' in errJson) {
                    errorMessage = errJson['detail'];
                    setTimeout(() => alert(errorMessage), 0);
                } else {
                    errorMessage = JSON.stringify(errJson);
                }
            } else {
                errorMessage = `Unsuccessful status code ${response.status} during ${operationName}: ${await response.text()}`;
            }
        } catch (error) {
            console.error(`Error while ${operationName}:`, error);
            throw error;
        }
        if (errorMessage) {
            console.error(errorMessage);
            throw new Error(errorMessage);
        }
    };

    const handleEnterTournamentResult = (data: ApiParticipation) => {
        updateParticipation(data);
        updateActiveDesign(JSON.parse(localStorage.getItem(`${LOCAL_STORAGE_KEYS.designSlot_PREFIX}${selectedSlot}`)));
        setIsSlotSelectionEnabled(true);
    };

    const handleExitTournamentClick = async () => {
        if (isExploringBattleResult || !currentDesignInTournament) return;

        setIsSlotSelectionEnabled(false);

        return await fetchApiReponse(
            () => fetch(`/api/v1/participations/${participation.id}`, {
                method: 'DELETE',
            }),
            'exiting tournament',
            false,
        );
    };

    const handleExitTournamentResult = () => {
        resetParticipation();
        resetActiveDesign();
        setIsSlotSelectionEnabled(true);
    };

    const handleLoad = (designData) => {
        if (designData) {
            try {
                const design: ApiDesign = JSON.parse(designData);
                setDesignId(design.id);
                setDesignName(design.name);
                setDesignColor(design.color);
                const loadedParts = isExploringBattleResult ? design.parts : initializeShieldPoints(design.parts);
                setPlacedParts(loadedParts);
                setDesignStateSnapshot({
                    designName: design.name,
                    designColor: design.color,
                    placedParts: loadedParts,
                });
            } catch (e) {
                // TODO: Implement better error handling
                console.error('Failed to load design', e);
            }
        } else {
            setDesignId(null);
            setDesignName("");
            setDesignColor("");
            setPlacedParts({});
            setDesignStateSnapshot({
                designName: "",
                designColor: "",
                placedParts: {},
            });
        }
    };

    const handleInventoryPartDoubleClick = (partIndex: number) => {
        if (isCurrentSlotReadonly) return;

        const part = partsRegistry[partIndex];
        if (!part) return;

        const center = Math.floor(GRID_SIZE / 2);
        let bestPlacement: Record<number, Part> | null = null;
        let minDistance = Infinity;

        for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
            const row = Math.floor(i / GRID_SIZE);
            const col = i % GRID_SIZE;
            const newPlacedParts = placePart(placedParts, i, part);

            if (newPlacedParts) {
                const distance = Math.sqrt(Math.pow(row - center, 2) + Math.pow(col - center, 2));
                if (distance < minDistance) {
                    minDistance = distance;
                    bestPlacement = newPlacedParts;
                }
            }
        }

        if (bestPlacement) setPlacedParts(bestPlacement);
    };

    const handleClear = () => {
        if (isCurrentSlotReadonly || !hasPartsInDesign) return;

        if (!confirm('Remove all parts from design?')) return;

        setPlacedParts({});
    };

    const handleCopyResult = () => {
        if (isCurrentSlotReadonly || !hasPartsInDesign) return;

        setPartsClipboard(placedParts);
    };

    const handlePaste = () => {
        if (isCurrentSlotReadonly || hasPartsInDesign || !hasPartsInClipboard) return;

        setPlacedParts(partsClipboard);
    };

    const handleUseRandomDesignTemplate = () => {
        if (designTemplatesRegistry.length === 0) return;
        const randomIndex = Math.floor(Math.random() * designTemplatesRegistry.length);
        const template = designTemplatesRegistry[randomIndex];
        setPlacedParts(initializeShieldPoints(template.parts));
    };

    const handleNewSlotSelected = (newSlot: number) => {
        if (!isSlotSelectionEnabled) return;

        const newDesignChanged = !isDesignSaved && hasPartsInDesign;
        const existingDesignChanged = isDesignSaved && hasUnsavedChanges;
        if (newDesignChanged || existingDesignChanged) {
            if (!confirm('Unsaved changes will be lost. Are you sure?')) {
                return;
            }
        }

        setSelectedSlot(newSlot);
        const designData = localStorage.getItem(`${LOCAL_STORAGE_KEYS.designSlot_PREFIX}${newSlot}`);
        handleLoad(designData);
    };

    const selectLibraryPart = (part: Part) => {
        setHoveredPart(part);
        setSelectedLibraryPart(part);
        setSelectedDesignPart(null);
    };

    const selectGridPart = (part: Part) => {
        setHoveredPart(part);
        setSelectedLibraryPart(null);
        if (!isCurrentSlotReadonly) setSelectedDesignPart(part);
    };

    const initRegistry = (registryName, lsKey, stateSetter) => {
        const storedRegistry = localStorage.getItem(lsKey);
        if (!storedRegistry) {
            const errorMessage = `No pre-cached ${registryName} found!`;
            console.error(errorMessage);
            alert(errorMessage);
            navigate('/');
            return;
        }

        try {
            const registry = JSON.parse(storedRegistry);
            stateSetter(registry);
        } catch (e) {
            const errorMessage = `Failed to parse ${registryName}`;
            console.error(errorMessage);
            alert(errorMessage);
            navigate('/');
        }
    };

    useEffect(() => initRegistry(
        'parts registry',
        LOCAL_STORAGE_KEYS.partsRegistry,
        setPartsRegistry,
    ), []);

    useEffect(() => initRegistry(
        'design templates registry',
        LOCAL_STORAGE_KEYS.designTemplatesRegistry,
        setDesignTemplatesRegistry,
    ), []);

    useEffect(() => {
        let designData;
        if (isExploringBattleResult) {
            designData = sessionStorage.getItem(`${SESSION_STORAGE_KEYS.battleResultDesign_PREFIX}${exploreBattleResult}`);
        } else {
            designData = localStorage.getItem(`${LOCAL_STORAGE_KEYS.designSlot_PREFIX}${selectedSlot}`);
        }
        handleLoad(designData);
    }, []);

    useEffect(() => {
        const storedLeftDockDetailsPane = localStorage.getItem(LOCAL_STORAGE_KEYS.designerLeftDockDetailsPane);
        setLeftDockDetailsPane(storedLeftDockDetailsPane ? JSON.parse(storedLeftDockDetailsPane) : false);
    }, []);

    useEffect(() => {
        if (leftDockDetailsPane === null) return;
        localStorage.setItem(LOCAL_STORAGE_KEYS.designerLeftDockDetailsPane, JSON.stringify(leftDockDetailsPane));
    }, [leftDockDetailsPane]);

    // TODO: Implement touch-based screens support
    // Specified width is enough but input should be handled very differently
    // const screenWidthAboveThreshold = useScreenWidthAboveThresholdCheck(1070);
    const isTouchScreen = window.matchMedia("(pointer: coarse)").matches;

    return (
        <div className="flex flex-col flex-1 min-h-0 bg-[#1a1a1a] text-[#eee] font-sans overflow-hidden">
            <div className="p-2 bg-gray-900 border-b border-gray-800 shrink-0">
                <DesignerPageHeader
                    isExploringBattleResult={isExploringBattleResult}
                    selectedSlot={selectedSlot}
                    designName={designName}
                    setDesignName={setDesignName}
                    designColor={designColor}
                    setDesignColor={setDesignColor}
                />
            </div>

            <InfoBanner
                storageKey={LOCAL_STORAGE_KEYS.designerInfoBannerDismissed}
                title="Design your bot here:"
                items={[
                    "Compose your own design or use existing templates.",
                    "Drag & drop a part from the left to bot's hull, double click existing part to remove.",
                    "Balance parts to get valid design ready for battle.",
                    "Save design to make it last and enter tournament when ready!",
                ]}
                className="mx-6 my-4 shrink-0"
            />

            {!isTouchScreen ? (
                <div className="flex flex-1 min-h-0 overflow-hidden">
                    {leftDockDetailsPane && <DetailsPane
                        isExploringBattleResult={isExploringBattleResult}
                        hoveredPart={hoveredPart}
                        isDesignValid={isDesignValid}
                        APSummary={APSummary}
                        vitalityStats={vitalityStats}
                        partDiff={libraryPartDiff || designPartDiff || {}}
                        leftDockDetailsPane={leftDockDetailsPane}
                        setLeftDockDetailsPane={setLeftDockDetailsPane}
                    />}

                    {!isCurrentSlotReadonly && <PartsList
                        partsRegistry={partsRegistry}
                        setHoveredPart={selectLibraryPart}
                        onInventoryPartDoubleClick={handleInventoryPartDoubleClick}
                        onPartDragStart={(partIndex) => setDragData({ partListIndex: partIndex })}
                        onPartDragEnd={() => setDragData(null)}
                    />}

                    <div className="flex-1 min-h-0 flex flex-col bg-[#111] overflow-auto relative">
                        {!isExploringBattleResult && <ControlsPane
                            selectedSlot={selectedSlot}
                            isSlotSelectionEnabled={isSlotSelectionEnabled}
                            onNewSlotSelected={handleNewSlotSelected}
                            saveButtonProps={{
                                canUse: !isCurrentSlotReadonly,
                                handleClick: handleSaveClick,
                                handleResult: handleSaveResult,
                                isDisabled: !hasPartsInDesign || !hasUnsavedChanges,
                                disabledTooltip: !hasUnsavedChanges ? "No changes to save" : "Add some parts first",
                            }}
                            tryInBattleButtonProps={{
                                canUse: isDesignValid,
                                handleClick: handleTryBattle,
                                isDisabled: !isDesignSaved || hasUnsavedChanges,
                                disabledTooltip: "Save design first",
                            }}
                            enterTournamentButtonProps={{
                                canUse: isDesignValid && isDesignSaved && !currentDesignInTournament,
                                handleClick: handleEnterTournamentClick,
                                handleResult: handleEnterTournamentResult,
                                isDisabled: hasUnsavedChanges || anotherDesignInTournament,
                                disabledTooltip: anotherDesignInTournament ? "Another design is in tournament already" : "Save design first"
                            }}
                            exitTournamentButtonProps={{
                                canUse: currentDesignInTournament,
                                handleClick: handleExitTournamentClick,
                                handleResult: handleExitTournamentResult,
                                isDisabled: false,
                            }}
                            clearButtonProps={{
                                canUse: !isCurrentSlotReadonly && hasPartsInDesign,
                                handleClick: handleClear,
                                isDisabled: false,
                            }}
                            copyButtonProps={{
                                canUse: !isCurrentSlotReadonly && hasPartsInDesign,
                                handleResult: handleCopyResult,
                                isDisabled: false,
                            }}
                            pasteButtonProps={{
                                canUse: !isCurrentSlotReadonly && !hasPartsInDesign,
                                handleClick: handlePaste,
                                isDisabled: !hasPartsInClipboard,
                                disabledTooltip: "No parts in clipboard",
                            }}
                        />}

                        <Grid
                            isReadOnly={isCurrentSlotReadonly}
                            isExploringBattleResult={isExploringBattleResult}
                            placedParts={placedParts}
                            partsRegistry={partsRegistry}
                            dragData={dragData}
                            setDragData={setDragData}
                            setPlacedParts={setPlacedParts}
                            setHoveredPart={selectGridPart}
                            onUseRandomDesignTemplate={handleUseRandomDesignTemplate}
                        />
                    </div>

                    {!leftDockDetailsPane && <DetailsPane
                        isExploringBattleResult={isExploringBattleResult}
                        hoveredPart={hoveredPart}
                        isDesignValid={isDesignValid}
                        APSummary={APSummary}
                        vitalityStats={vitalityStats}
                        partDiff={libraryPartDiff || designPartDiff || {}}
                        leftDockDetailsPane={leftDockDetailsPane}
                        setLeftDockDetailsPane={setLeftDockDetailsPane}
                    />}
                </div>
            ) : (
                <NarrowScreenStub subheader="Touch based devices aren't supported by designer at the moment">
                    <>No design <br/> for you!</>
                </NarrowScreenStub>
            )}
        </div>
    );
};
