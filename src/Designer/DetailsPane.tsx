import React, { useMemo, useState, useEffect, useRef } from "react";
import { Part, BOT_PART_PROPERTIES } from "../types";
import { DesignVitalityStats } from "./hooks";


const BOT_PART_PROPERTY_ICONS = {
    [BOT_PART_PROPERTIES.hitPointsMax]: '❤️',
    [BOT_PART_PROPERTIES.hitPointsLeft]: '💔',
    [BOT_PART_PROPERTIES.actionPoints]: '💡',
    [BOT_PART_PROPERTIES.power]: '⚡',
    [BOT_PART_PROPERTIES.weight]: '⚓',
    [BOT_PART_PROPERTIES.damageHpBase]: '🎯',
    [BOT_PART_PROPERTIES.damageHpAux]: '🎯⬆️',
    [BOT_PART_PROPERTIES.cooldownTurns]: '⌛',
    [BOT_PART_PROPERTIES.damageSplashFunction]: '💥',
    [BOT_PART_PROPERTIES.shieldPointsCoverage]: '🌐☂️',
    [BOT_PART_PROPERTIES.shieldPointsRegenRate]: '🌐➕',
    [BOT_PART_PROPERTIES.shieldPointsMax]: '🌐',
    [BOT_PART_PROPERTIES.shieldPointsLeft]: '🌐',
};

const BOT_PART_PROPERTY_DESCRIPTIONS_COMMON = {
    [BOT_PART_PROPERTIES.actionPoints]: 'Action points: negative means part consumes AP',
    [BOT_PART_PROPERTIES.power]: 'Power: positive means part generates power',
    [BOT_PART_PROPERTIES.weight]: 'Weight: positive means part adds capacity to carry weight',
    [BOT_PART_PROPERTIES.damageHpBase]: 'Damage: base damage of the weapon',
    [BOT_PART_PROPERTIES.damageHpAux]: 'Damage: possible damage increase of the weapon',
    [BOT_PART_PROPERTIES.cooldownTurns]: 'Cooldown turns: weapon cannot be used again for this many turns',
    [BOT_PART_PROPERTIES.damageSplashFunction]: 'Splash damage: damage dealt to adjacent parts',
    [BOT_PART_PROPERTIES.shieldPointsCoverage]: 'Shield points coverage: how many shield points covered parts receive',
    [BOT_PART_PROPERTIES.shieldPointsRegenRate]: 'Shield points regen rate: how many shield points are regenerated every turn',
};

const BOT_PART_PROPERTY_DESIGN_DESCRIPTIONS = {
    [BOT_PART_PROPERTIES.hitPointsMax]: 'Hit points',
    [BOT_PART_PROPERTIES.shieldPointsMax]: 'Shield points: provided by nearby shield if any',
    ...BOT_PART_PROPERTY_DESCRIPTIONS_COMMON,
};

const BOT_PART_PROPERTY_BATTLE_RESULT_DESCRIPTIONS = {
    [BOT_PART_PROPERTIES.hitPointsLeft]: 'Hit points left: zero or negative means part was destroyed',
    [BOT_PART_PROPERTIES.shieldPointsLeft]: 'Shield points left',
    ...BOT_PART_PROPERTY_DESCRIPTIONS_COMMON,
};

interface PropertyInfoProps {
    hoveredPart: Part;
    propertyKey: string;
}

const PropertyInfo = ({
    hoveredPart,
    propertyKey,
}: PropertyInfoProps) => {
    if (!(propertyKey in hoveredPart) || !(propertyKey in BOT_PART_PROPERTY_ICONS)) return null;

    let propertyValue = hoveredPart[propertyKey];

    if (propertyKey === BOT_PART_PROPERTIES.damageHpBase) {
        const affectsPoints = hoveredPart[BOT_PART_PROPERTIES.damageAffectsPoints];
        if (typeof affectsPoints === 'string' && affectsPoints !== 'both') {
            let suffix = undefined;
            if (affectsPoints === 'shield') {
                suffix = 'only shields';
            }
            if (!!suffix) propertyValue = `${propertyValue} (${suffix})`;
        }
    }

    if (propertyKey === BOT_PART_PROPERTIES.damageSplashFunction) {
        const splashParams = hoveredPart[BOT_PART_PROPERTIES.damageSplashParams];
        if (typeof splashParams === 'number') {
            propertyValue = `${propertyValue} (${splashParams} grid cells)`;
        } else {
            propertyValue = `${propertyValue} (${splashParams["label"]})`;
        }
    }

    if (propertyKey === BOT_PART_PROPERTIES.hitPointsLeft) {
        const hitPointsMax = hoveredPart[BOT_PART_PROPERTIES.hitPointsMax];
        propertyValue = `${propertyValue} / ${hitPointsMax}`;
    }

    if (propertyKey === BOT_PART_PROPERTIES.shieldPointsLeft) {
        const shieldPointsMax = hoveredPart[BOT_PART_PROPERTIES.shieldPointsMax];
        propertyValue = `${propertyValue} / ${shieldPointsMax}`;
    }

    const icon = BOT_PART_PROPERTY_ICONS[propertyKey];
    return (
        <>
            <dt className="font-bold text-[#888]">{icon}</dt>
            <dd className="m-0">{propertyValue}</dd>
        </>
    );
};

interface DetailsPaneProps {
    isExploringBattleResult: boolean;
    hoveredPart: Part;
    isDesignValid: boolean;
    APSummary: string;
    vitalityStats: DesignVitalityStats;
    partDiff: DesignVitalityStats;
    leftDockDetailsPane?: boolean;
    setLeftDockDetailsPane?: (val: boolean) => void;
}

function getTextClass(isValid: boolean) {
    return isValid ? 'text-[#2ecc71]' : 'text-[#e74c3c]';
}

function getDiffTextClass(primaryIsValid: boolean, diff: number | string) {
    if (typeof diff === "string") return 'ml-1 text-[#2ecc71]';
    if (primaryIsValid) {
        return diff > 0 ? 'ml-1 text-[#cda314]' : 'ml-1 text-[#e74c3c]';
    } else {
        return diff > 0 ? 'ml-1 text-[#2ecc71]' : 'ml-1 text-[#3498db]';
    }
}

function formatDiff(diff: number | string | null, suffix: string | null = null) {
    if (diff === null) return null;
    const fullSuffix = suffix ? ` ${suffix}` : '';
    if (typeof diff === "string") return `(${diff})`;
    return diff > 0 ? `(+${diff}${fullSuffix})` : `(${diff}${fullSuffix})`;
}

interface StatListItemProps {
    summary: string;
    summaryIsValid: boolean;
    diff: number | string | null;
    diffSuffix: string | null;
    isInitialMount: boolean;
}

const StatListItem = ({
    icon,
    summary,
    summaryIsValid,
    diff,
    diffSuffix = null,
    isInitialMount,
}: StatListItemProps) => {
    const valueKey = `${summary}${formatDiff(diff)}`;
    const prevKeyRef = useRef(valueKey);
    const [animationKey, setAnimationKey] = useState(0);
    const [isAnimating, setIsAnimating] = useState(false);

    useEffect(() => {
        if (isInitialMount) {
            prevKeyRef.current = valueKey;
            return;
        }
        if (prevKeyRef.current !== valueKey) {
            prevKeyRef.current = valueKey;
            setIsAnimating(true);
            setAnimationKey((k) => k + 1);
        }
    }, [valueKey, isInitialMount]);

    const mountedWhenNotInitialRef = useRef(!isInitialMount);
    useEffect(() => {
        if (mountedWhenNotInitialRef.current) {
            mountedWhenNotInitialRef.current = false;
            setIsAnimating(true);
            setAnimationKey((k) => k + 1);
        }
    }, []);

    const handleAnimationEnd = () => {
        setIsAnimating(false);
    };

    return (
        <li
            key={animationKey}
            onAnimationEnd={handleAnimationEnd}
            className={`w-fit origin-left transition-colors duration-200 ${
                isAnimating ? 'animate-stat-jump relative z-10' : 'relative'
            }`}
        >
            <span className="mr-2">{icon}</span>
            <span className={getTextClass(summaryIsValid)}>{summary}</span>
            {diff && <span className={getDiffTextClass(summaryIsValid, diff)}>{formatDiff(diff, diffSuffix)}</span>}
        </li>
    );
};

export const DetailsPane: React.FC<DetailsPaneProps> = ({
    isExploringBattleResult,
    hoveredPart,
    isDesignValid,
    APSummary,
    vitalityStats,
    partDiff,
    leftDockDetailsPane = false,
    setLeftDockDetailsPane,
}) => {
    const [isLegendExpanded, setIsLegendExpanded] = useState(false);
    const [isInitialMount, setIsInitialMount] = useState(true);

    useEffect(() => {
        setIsInitialMount(false);
    }, []);

    const handleLegendClick = () => {
        setIsLegendExpanded(!isLegendExpanded);
    };

    const handleChangeDock = () => {
        if (setLeftDockDetailsPane) setLeftDockDetailsPane((prev) => !prev);
    };

    const { totalPower, totalWeight, maxDamage } = vitalityStats;
    const { totalAP: apDiff, totalPower: powerDiff, totalWeight: weightDiff, maxDamage: maxDamageDiff } = partDiff;

    // TODO: Make this check explicit instead of contains hack
    const apSummaryIsValid = APSummary.toLowerCase().indexOf("can fire") != -1;

    const maxDamageIsValid = apSummaryIsValid && maxDamage > 0;
    const maxDamageSummary = useMemo(() => {
        if (!maxDamageIsValid) return null;
        return `Can inflict up to ${maxDamage} HP of base damage per shot (splash excluded if any)`;
    }, [APSummary, maxDamage]);

    const powerIsValid = totalPower >= 0;
    const powerSummary = useMemo(() => {
        if (!powerIsValid) return `Not enough power (need ${Math.abs(totalPower)} more)`;
        if (totalPower === 0) return 'Enough power';
        return `Enough power (and ${totalPower} more available)`;
    }, [totalPower]);

    const weightIsValid = totalWeight >= 0;
    const weightSummary = useMemo(() => {
        if (!weightIsValid) return `Too much weight (overloaded by ${Math.abs(totalWeight)})`;
        if (totalWeight === 0) return 'Can carry all weight';
        return `Can carry all weight (and ${totalWeight} more)`;
    }, [totalWeight]);

    const partPropertyDescriptions = isExploringBattleResult
        ? BOT_PART_PROPERTY_BATTLE_RESULT_DESCRIPTIONS : BOT_PART_PROPERTY_DESIGN_DESCRIPTIONS;

    // TODO: Re-order design & part panels after mobile accommodation
    // Now due to hovering part selection can easily get reset, so it may be difficult to see all its props
    // After mobile rework parts will be explicitly selected, so it will become non-issue and it'll be possible to make design panel go first
    return (
        <div className={`w-[300px] bg-[#2a2a2a] ${leftDockDetailsPane ? 'border-r-2' : 'border-l-2'} border-[#444] p-5 overflow-y-auto overflow-x-clip`}>
            <div>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="mt-0 text-[#3498db] text-xl font-bold mb-0">Part</h2>
                    {setLeftDockDetailsPane && (
                        <button
                            onClick={handleChangeDock}
                            className="p-[5px] cursor-pointer border-none"
                            title="Change dock"
                        >
                            {leftDockDetailsPane ? '➡️' : '⬅️'}
                        </button>
                    )}
                </div>
                <div className="text-[1.1em] mt-5">
                    {hoveredPart ? (
                        <dl className="grid grid-cols-[auto_1fr] gap-[5px_10px]">
                            <dd className="font-bold text-[#888] col-span-2">{hoveredPart[BOT_PART_PROPERTIES.partNameEn]}</dd>
                            <dd className="m-0 col-span-2">{hoveredPart[BOT_PART_PROPERTIES.partDescriptionEn]}</dd>
                            {Object.keys(partPropertyDescriptions).map((key) => (
                                <PropertyInfo
                                    key={key}
                                    hoveredPart={hoveredPart}
                                    propertyKey={key}
                                />
                            ))}
                        </dl>
                    ) : (
                        <>
                            <p className="mb-2">Select a part to see its details</p>
                            <p className="mb-2 cursor-pointer" onClick={handleLegendClick}>
                                {isLegendExpanded ? 'Collapse legend ⬆️' : 'Expand legend ⬇️'}
                            </p>
                            {isLegendExpanded && <dl className="grid grid-cols-[auto_1fr] gap-[5px_10px]">
                                {Object.entries(partPropertyDescriptions).map(([key, descr]) => (
                                    <React.Fragment key={key}>
                                        <dt className="font-bold text-[#888]">{BOT_PART_PROPERTY_ICONS[key]}</dt>
                                        <dd className="m-0">{descr}</dd>
                                    </React.Fragment>
                                ))}
                            </dl>}
                        </>
                    )}
                </div>
            </div>
            <hr className="border-0 border-t border-[#444] my-5" />
            <div>
                <h2 className="mt-0 text-[#3498db] text-xl font-bold mb-4">Design</h2>
                <p className={`m-0 text-lg mb-4 font-bold ${getTextClass(isDesignValid)}`}>
                    {isDesignValid ? '✅ VALID' : '❌ INVALID'}
                </p>
                <ul className="font-bold space-y-2">
                    <StatListItem
                        icon="💡"
                        summary={APSummary}
                        summaryIsValid={apSummaryIsValid}
                        diff={apDiff}
                        diffSuffix="AP"
                        isInitialMount={isInitialMount}
                    />
                    {maxDamageSummary && (
                        <StatListItem
                            icon="🎯"
                            summary={maxDamageSummary}
                            summaryIsValid={maxDamageIsValid}
                            diff={maxDamageDiff}
                            isInitialMount={isInitialMount}
                        />
                    )}
                    <StatListItem
                        icon="⚡"
                        summary={powerSummary}
                        summaryIsValid={powerIsValid}
                        diff={powerDiff}
                        isInitialMount={isInitialMount}
                    />
                    <StatListItem
                        icon="⚓"
                        summary={weightSummary}
                        summaryIsValid={weightIsValid}
                        diff={weightDiff}
                        isInitialMount={isInitialMount}
                    />
                </ul>
            </div>
        </div>
    );
};
