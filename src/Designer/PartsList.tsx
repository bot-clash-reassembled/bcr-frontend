import React from "react";
import { BOT_PART_PROPERTIES, Part } from "../types";
import { PartCanvas } from './PartCanvas';
import { PartDragData } from "./types";
import { CornerEmojiFrame } from "./CornerEmojiFrame";

const BOT_PART_CATEGORIES = {
    AP: 'ap',
    POWER: 'power',
    WEIGHT: 'weight',
    WEAPON: 'weapon',
    ARMOR: 'armor',
};

const BOT_PART_CATEGORY_PROPS = {
    emoji: 'emoji',
    color: 'color',
};

const BOT_PART_CATEGORY_PROPS_RESOLVER = {
    [BOT_PART_CATEGORIES.AP]: { [BOT_PART_CATEGORY_PROPS.emoji]: '💡', [BOT_PART_CATEGORY_PROPS.color]: '#ffd700' },
    [BOT_PART_CATEGORIES.POWER]: { [BOT_PART_CATEGORY_PROPS.emoji]: '⚡', [BOT_PART_CATEGORY_PROPS.color]: '#2ed573' },
    [BOT_PART_CATEGORIES.WEIGHT]: { [BOT_PART_CATEGORY_PROPS.emoji]: '⚓', [BOT_PART_CATEGORY_PROPS.color]: '#3498db' },
    [BOT_PART_CATEGORIES.WEAPON]: { [BOT_PART_CATEGORY_PROPS.emoji]: '🎯', [BOT_PART_CATEGORY_PROPS.color]: '#ff4757' },
    [BOT_PART_CATEGORIES.ARMOR]: { [BOT_PART_CATEGORY_PROPS.emoji]: '🛡️', [BOT_PART_CATEGORY_PROPS.color]: '#ffc0cb' },
};

interface PartsListProps {
    partsRegistry: Part[],
    setHoveredPart: (part: Part) => void,
    onInventoryPartDoubleClick: (index: number) => void,
    onPartDragStart: (partIndex: number) => void,
    onPartDragEnd: () => void,
}

export const PartsList: React.FC<PartsListProps> = ({
    partsRegistry,
    setHoveredPart,
    onInventoryPartDoubleClick,
    onPartDragStart,
    onPartDragEnd,
}) => {
    const onDragStart = (e: React.DragEvent, partIndex: number) => {
        const dragData: PartDragData = {
            partListIndex: partIndex,
        };
        e.dataTransfer.setData('application/json', JSON.stringify(dragData));
        onPartDragStart(partIndex);
    };

    return (
        <div
            className="w-[150px] bg-[#2a2a2a] border-r-2 border-[#444] p-[10px] overflow-y-auto flex flex-col gap-[10px] items-center">
            {partsRegistry.map((part, index) => {
                const partCategoryProps = BOT_PART_CATEGORY_PROPS_RESOLVER[part[BOT_PART_PROPERTIES.partCategory]];
                return (<div
                    key={index}
                    className="w-20 h-20 bg-[#333] border border-[#555] cursor-grab flex-shrink-0"
                    onMouseEnter={() => setHoveredPart(part)}
                    onDoubleClick={() => onInventoryPartDoubleClick(index)}
                >
                    <CornerEmojiFrame size={80} emoji={partCategoryProps.emoji} color={partCategoryProps.color}>
                        <PartCanvas
                            part={part}
                            className="w-full h-full"
                            draggable
                            onDragStart={(e) => onDragStart(e, index)}
                            onDragEnd={onPartDragEnd}
                        />
                    </CornerEmojiFrame>
                </div>);
            })}
        </div>
    );
};
