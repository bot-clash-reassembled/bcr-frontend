import React, { useEffect, useState, useRef } from "react";
import { PageHeader, PageHeaderButtonIcon } from "../PageHeader";
import { useNavigate } from "react-router-dom";

interface DesignerPageHeaderProps {
    isExploringBattleResult: boolean;
    selectedSlot: number;
    designName: string;
    setDesignName: (name: string) => void;
    designColor: string;
    setDesignColor: (color: string) => void;
}

// NOTE: This is required for Tailwind to generate the CSS classes
const SUPPORTED_SHIP_COLOR_CLASSES = [
    'text-[#ff4757]',
    'text-[#2ed573]',
    'text-[#3498db]',
    'text-[#cda314]',
    'text-[#800080]',
    'text-[#00ffff]',
    'text-[#ffc0cb]',
    'text-[#00ff00]',
    'text-[#0000ff]',
    'text-[#ffd700]',
];

const BLANK_DESIGN_NAME_OPTIONS = [
    'Alpha One',
    'StarLord_X',
    'VoidVoyager',
    'NebulaKnight',
    'AstroArcher',
    'AcePilot_Prime',
    'CosmoQueen',
    'SolarSailor',
    'GalacticGuru',
    'LunarLancer',
];

const BLANK_DESIGN_COLOR_OPTIONS = [
    '#ff4757',
    '#2ed573',
    '#3498db',
    '#cda314',
    '#800080',
    '#00ffff',
    '#ffc0cb',
    '#00ff00',
    '#0000ff',
    '#ffd700',
];

function pickRandomOption(options) {
    return options[Math.floor(Math.random() * options.length)];
}

export const DesignerPageHeader: React.FC<DesignerPageHeaderProps> = ({
    isExploringBattleResult,
    selectedSlot,
    designName,
    setDesignName,
    designColor,
    setDesignColor,
}) => {
    const navigate = useNavigate();

    const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
    const colorPickerRef = useRef<HTMLDivElement>(null);

    const handleCloseDesignExplore = () => window.close();

    const handleBackToDashboard = () => navigate("/dashboard");

    const handleEditName = () => {
        const newName = window.prompt("Enter new design name", designName);
        if (newName === null || newName.trim() === "") {
            return;
        }

        let processedName = newName.trim();
        if (processedName.length > 30) {
            processedName = processedName.substring(0, 29) + "…";
        }
        setDesignName(processedName);
    };

    useEffect(() => {
        setDesignName(prev => prev === "" ? pickRandomOption(BLANK_DESIGN_NAME_OPTIONS) : prev);
    }, [selectedSlot, designName]);

    useEffect(() => {
        setDesignColor(prev => prev === "" ? pickRandomOption(BLANK_DESIGN_COLOR_OPTIONS) : prev);
    }, [selectedSlot, designColor]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (colorPickerRef.current && !colorPickerRef.current.contains(event.target as Node)) {
                setIsColorPickerOpen(false);
            }
        };

        if (isColorPickerOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isColorPickerOpen]);

    return (
        <PageHeader
            header="Bot Designer"
            buttonCaption={isExploringBattleResult ? "Close": "Dashboard"}
            buttonIcon={isExploringBattleResult ? PageHeaderButtonIcon.Close : PageHeaderButtonIcon.Back}
            onButtonClick={isExploringBattleResult ? handleCloseDesignExplore : handleBackToDashboard}
        >
            {isExploringBattleResult ? (
                <>READ-ONLY MODE: Exploring battle result</>
            ) : (
                <>
                    <span>Design and customize ship configuration for </span>
                    <em>{`Slot ${selectedSlot}`}</em>
                    <span>: </span>
                    <span className={`text-[${designColor}] font-semibold`}>{designName}</span>
                    <button
                        onClick={handleEditName}
                        className="p-[5px] cursor-pointer border-none"
                        title="Edit name"
                    >
                        ✏️
                    </button>
                    <div className="relative inline-block">
                        <button
                            onClick={() => setIsColorPickerOpen(!isColorPickerOpen)}
                            className="p-[5px] cursor-pointer border-none"
                            title="Edit color"
                        >
                            🎨
                        </button>
                        {isColorPickerOpen && (
                            <div
                                ref={colorPickerRef}
                                className="absolute top-full left-0 mt-1 p-2 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[150] flex flex-wrap w-[130px] gap-2"
                            >
                                {BLANK_DESIGN_COLOR_OPTIONS.map(color => (
                                    <div
                                        key={color}
                                        className="w-6 h-6 cursor-pointer rounded-full border border-gray-600 hover:scale-110 transition-transform"
                                        style={{ backgroundColor: color }}
                                        onClick={() => {
                                            setDesignColor(color);
                                            setIsColorPickerOpen(false);
                                        }}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}
        </PageHeader>
    );
}
