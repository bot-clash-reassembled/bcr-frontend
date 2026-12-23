import React, { useState, useRef, useEffect } from "react";
import { Part, BOT_PART_PROPERTIES } from "../types";
import { GRID_SIZE, PartDragData, ROCKET_MASK } from "./types";
import { PartCanvas } from "./PartCanvas";
import { Explosion } from "../drawing";
import { movePart, placePart, removePart } from "./placement";

interface GridProps {
    isReadOnly: boolean;
    isExploringBattleResult?: boolean;
    placedParts: Record<number, Part>;
    partsRegistry: Part[];
    dragData: PartDragData | null;
    setDragData: (dragData: PartDragData | null) => void;
    setPlacedParts: (placedParts: Record<number, Part>) => void;
    setHoveredPart: (part: Part) => void;
    onUseRandomDesignTemplate: () => void;
}

const PADDING = 50;
const EXPLOSION_INTERVAL = 400;
const SHIELD_POP_DURATION = 600;

export const Grid: React.FC<GridProps> = ({
    isReadOnly,
    isExploringBattleResult = false,
    placedParts,
    partsRegistry,
    dragData,
    setDragData,
    setPlacedParts,
    setHoveredPart,
    onUseRandomDesignTemplate,
}) => {
    const [dragOverCell, setDragOverCell] = useState<number | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const explosionsRef = useRef<Explosion[]>([]);

    useEffect(() => {
        if (dragData === null) setDragOverCell(null);
    }, [dragData]);

    useEffect(() => {
        if (!isExploringBattleResult) return;

        let animationFrameId: number;

        const animate = () => {
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext('2d');
            if (canvas && ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                for (let i = explosionsRef.current.length - 1; i >= 0; i--) {
                    explosionsRef.current[i].update();
                    explosionsRef.current[i].draw(ctx);
                    if (explosionsRef.current[i].isDone()) {
                        explosionsRef.current.splice(i, 1);
                    }
                }
            }
            animationFrameId = requestAnimationFrame(animate);
        };

        animate();

        return () => {
            cancelAnimationFrame(animationFrameId);
        };
    }, [isExploringBattleResult]);

    useEffect(() => {
        if (!isExploringBattleResult) return;
        if (Object.keys(placedParts).length === 0) return;

        const color = '#ff4757';
        const timeouts: ReturnType<typeof setTimeout>[] = [];
        const scheduleExplosion = (callback: () => void, delay: number) => {
            timeouts.push(setTimeout(callback, delay));
        };
        const hasDepletedShield = Object.values(placedParts).some((part) => {
            const shieldPointsMax = part[BOT_PART_PROPERTIES.shieldPointsMax];
            const shieldPointsLeft = part[BOT_PART_PROPERTIES.shieldPointsLeft];
            return shieldPointsMax !== undefined
                && shieldPointsLeft !== undefined
                && shieldPointsLeft < shieldPointsMax;
        });
        const shieldPopDelay = hasDepletedShield ? SHIELD_POP_DURATION : 0;
        const damagedCells: number[] = [];
        const destroyedCells: number[] = [];

        for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
            const part = placedParts[i];
            if (part) {
                const maxHp = part[BOT_PART_PROPERTIES.hitPointsMax];
                const leftHp = part[BOT_PART_PROPERTIES.hitPointsLeft];
                if (maxHp !== undefined && leftHp !== undefined) {
                    if (leftHp <= 0) {
                        destroyedCells.push(i);
                    } else if (leftHp < maxHp) {
                        damagedCells.push(i);
                    }
                }
            }
        }

        damagedCells.forEach((cellIndex, k) => {
            const col = cellIndex % GRID_SIZE;
            const row = Math.floor(cellIndex / GRID_SIZE);
            const cx = PADDING + 1 + col * 41 + 20;
            const cy = PADDING + 1 + row * 41 + 20;

            scheduleExplosion(() => {
                explosionsRef.current.push(new Explosion(cx, cy, color));
            }, shieldPopDelay + k * EXPLOSION_INTERVAL);
        });

        const damagedAnimationDuration = damagedCells.length * EXPLOSION_INTERVAL;

        destroyedCells.forEach((cellIndex) => {
            const col = cellIndex % GRID_SIZE;
            const row = Math.floor(cellIndex / GRID_SIZE);
            const cx = PADDING + 1 + col * 41 + 20;
            const cy = PADDING + 1 + row * 41 + 20;

            for (let i = 0; i < 3; i++) {
                scheduleExplosion(() => {
                    const offsetX = i === 0 ? 0 : (Math.random() - 0.5) * 20;
                    const offsetY = i === 0 ? 0 : (Math.random() - 0.5) * 20;
                    explosionsRef.current.push(new Explosion(cx + offsetX, cy + offsetY, color));
                }, shieldPopDelay + damagedAnimationDuration + i * EXPLOSION_INTERVAL);
            }
        });

        return () => {
            timeouts.forEach(clearTimeout);
        };
    }, [isExploringBattleResult, placedParts]);

    const onDragStart = (e: React.DragEvent, partIndex: number, sourceGridIndex?: number) => {
        if (isReadOnly) return;
        const dragData: PartDragData = {
            partListIndex: partIndex,
            existingGridIndex: sourceGridIndex,
        };
        e.dataTransfer.setData('application/json', JSON.stringify(dragData));
        setDragData(dragData);
    };

    const onDrop = (e: React.DragEvent, targetGridIndex: number) => {
        if (isReadOnly) return;
        e.preventDefault();
        setDragOverCell(null);

        try {
            const data: PartDragData = JSON.parse(e.dataTransfer.getData('application/json'));
            const sourceIndex = data.existingGridIndex;

            if (sourceIndex !== undefined) {
                const newPlacedParts = movePart(placedParts, sourceIndex, targetGridIndex);
                if (newPlacedParts && newPlacedParts !== placedParts) setPlacedParts(newPlacedParts);
                return;
            }

            const part = partsRegistry[data.partListIndex];
            if (!part) return;

            const newPlacedParts = placePart(placedParts, targetGridIndex, part);
            if (newPlacedParts) setPlacedParts(newPlacedParts);
        } catch (err) {
            console.error('Drop failed', err);
        } finally {
            setDragData(null);
        }
    };

    const isDropAllowed = (targetGridIndex: number) => {
        if (!dragData) {
            const row = Math.floor(targetGridIndex / GRID_SIZE);
            const col = targetGridIndex % GRID_SIZE;
            return ROCKET_MASK[row]?.[col] === 1 && placedParts[targetGridIndex] === undefined;
        }

        if (dragData.existingGridIndex !== undefined) {
            return movePart(placedParts, dragData.existingGridIndex, targetGridIndex) !== null;
        }

        const draggedPart = partsRegistry[dragData.partListIndex];
        return draggedPart !== undefined && placePart(placedParts, targetGridIndex, draggedPart) !== null;
    };

    const onDoubleClick = (gridIndex: number) => {
        if (isReadOnly) return;
        setPlacedParts(removePart(placedParts, gridIndex));
        setHoveredPart(null);
    };

    const isGridEmpty = Object.keys(placedParts).length === 0;

    return (
        <div className="flex-1 flex flex-col justify-center items-center p-10 relative">
            {isGridEmpty && !isReadOnly && (
                <button
                    onClick={onUseRandomDesignTemplate}
                    className="absolute p-2 px-4 bg-[#3498db]/20 text-white border-2 border-[#3498db] rounded font-mono text-sm cursor-pointer hover:bg-[#3498db]/40 hover:shadow-[0_0_10px_rgba(52,152,219,0.5)] transition-all z-20 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                >
                    Use random design
                </button>
            )}
            <div className="relative">
                <div className="grid grid-cols-[repeat(9,40px)] grid-rows-[repeat(9,40px)] gap-px bg-[#444] border border-[#444]">
                    {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                        const row = Math.floor(i / GRID_SIZE);
                        const col = i % GRID_SIZE;
                        const isAvailable = ROCKET_MASK[row]?.[col] === 1;
                        const part = placedParts[i];
                        const isDragOver = dragOverCell === i;
                        const isDropInvalid = isDragOver && !isDropAllowed(i);

                        return (
                            <div
                                key={i}
                                className={`w-10 h-10 flex justify-center items-center relative
                                  ${!isAvailable ? 'bg-[#3d1a1a]' : 'bg-[#222]'}
                                  ${isDragOver ? 'bg-[#333] outline outline-2 outline-[#3498db] z-10' : ''}
                                  ${isDropInvalid ? 'outline-[#e74c3c]' : ''}
                                `}
                                onDragOver={(e) => {
                                    if (isReadOnly) return;
                                    e.preventDefault();
                                    if (dragOverCell !== i) setDragOverCell(i);
                                }}
                                onDragEnter={(e) => {
                                    if (isReadOnly) return;
                                    e.preventDefault();
                                    if (dragOverCell !== i) setDragOverCell(i);
                                }}
                                onDragLeave={(e) => {
                                    if (isReadOnly) return;
                                    if (dragOverCell === i) setDragOverCell(null);
                                }}
                                onDrop={(e) => onDrop(e, i)}
                                onDoubleClick={() => onDoubleClick(i)}
                                onMouseEnter={() => setHoveredPart(part)}
                            >
                                {part && (
                                    <PartCanvas
                                        part={part}
                                        className="w-full h-full"
                                        animateShieldOverlay={isExploringBattleResult
                                            && part[BOT_PART_PROPERTIES.shieldPointsMax] !== undefined
                                            && part[BOT_PART_PROPERTIES.shieldPointsLeft] !== undefined
                                            && part[BOT_PART_PROPERTIES.shieldPointsLeft] < part[BOT_PART_PROPERTIES.shieldPointsMax]}
                                        draggable={!isReadOnly}
                                        onDragStart={(e) => {
                                            if (isReadOnly) return;
                                            const partId = part[BOT_PART_PROPERTIES.partId];
                                            const partIndex = partsRegistry.findIndex(p => p[BOT_PART_PROPERTIES.partId] === partId);
                                            onDragStart(e, partIndex, i);
                                        }}
                                        onDragEnd={() => setDragData(null)}
                                    />
                                )}
                                {isDropInvalid && (
                                    <div className="absolute text-[#e74c3c] text-2xl font-bold pointer-events-none z-10">✕</div>
                                )}
                            </div>
                        );
                    })}
                </div>
                {isExploringBattleResult && (
                    <canvas
                        ref={canvasRef}
                        width={370 + PADDING * 2}
                        height={370 + PADDING * 2}
                        style={{
                            top: -PADDING,
                            left: -PADDING,
                            width: 370 + PADDING * 2,
                            height: 370 + PADDING * 2,
                        }}
                        className="absolute pointer-events-none z-20"
                    />
                )}
            </div>
        </div>
    );
};
