import { useCallback } from "react";
import { BOT_PART_PROPERTIES, Part } from "../types";

// TODO: Remove total & max prefixes from this generic interface
export interface DesignVitalityStats {
    totalAP: number;
    totalPower: number;
    totalWeight: number;
    maxDamage: number;
}

export function useCalculateDesignStats(
    placedParts: Record<number, Part>,
    selectedLibraryPart: Part | null,
    selectedDesignPart: Part | null,
) {
    const calculateStats = useCallback(() => {
        let minAPCost = 0;
        let totalAP = 0;
        let totalPower = 0;
        let totalWeight = 0;
        let maxDamage = 0;
        const partsByDamage = {};

        Object.values(placedParts).forEach((part) => {
            if (part[BOT_PART_PROPERTIES.hitPointsLeft] !== undefined && part[BOT_PART_PROPERTIES.hitPointsLeft] <= 0) return;
            const partAP = part[BOT_PART_PROPERTIES.actionPoints] || 0;
            if (partAP > 0) {
                totalAP += partAP;
            } else if (partAP < 0) {
                if (minAPCost === 0) {
                    minAPCost = Math.abs(partAP);
                } else if (minAPCost > Math.abs(partAP)) {
                    minAPCost = Math.abs(partAP);
                }
            }
            totalPower += part[BOT_PART_PROPERTIES.power] || 0;
            totalWeight += part[BOT_PART_PROPERTIES.weight] || 0;
            const partDamage = (part[BOT_PART_PROPERTIES.damageHpBase] || 0) + (part[BOT_PART_PROPERTIES.damageHpAux] || 0);
            if (!(partDamage in partsByDamage)) partsByDamage[partDamage] = [];
            partsByDamage[partDamage].push(part);
            if (partDamage > maxDamage) maxDamage = partDamage;
        });

        let APSummary;
        if (minAPCost === 0) {
            APSummary = 'No weapons';
        } else if (totalAP < minAPCost) {
            APSummary = `Not enough AP to use any weapon, ${minAPCost - totalAP} more AP is required`;
        } else {
            APSummary = `Can fire weapon up to ${Math.floor(totalAP / minAPCost)} times per turn`;
        }

        const vitalityStats: DesignVitalityStats = { totalAP, totalPower, totalWeight, maxDamage };

        let libraryPartDiff: DesignVitalityStats = null;
        if (selectedLibraryPart) {
            const libraryPartAP = selectedLibraryPart[BOT_PART_PROPERTIES.actionPoints] || 0;
            let libraryPartAPDiff = null;
            if (libraryPartAP > 0) {
                libraryPartAPDiff = libraryPartAP;
            } else if (libraryPartAP < 0 && minAPCost === 0) {
                libraryPartAPDiff = "it's a weapon!";
            }

            const libraryPartDamage = (selectedLibraryPart[BOT_PART_PROPERTIES.damageHpBase] || 0) + (selectedLibraryPart[BOT_PART_PROPERTIES.damageHpAux] || 0);
            const libraryPartMaxDamageDiff = libraryPartDamage - maxDamage;

            libraryPartDiff = {
                totalAP: libraryPartAPDiff,
                totalPower: selectedLibraryPart[BOT_PART_PROPERTIES.power] || null,
                totalWeight: selectedLibraryPart[BOT_PART_PROPERTIES.weight] || null,
                maxDamage: libraryPartMaxDamageDiff > 0 ? libraryPartMaxDamageDiff : null
            };
        }

        let designPartDiff: DesignVitalityStats = null;
        if (selectedDesignPart) {
            let designPartMaxDamageDiff = null;
            const partsDamageTiers = Object.keys(partsByDamage);
            if (partsDamageTiers.length > 0) {
                partsDamageTiers.sort((a, b) => b - a);
                const topDamageTierParts = partsByDamage[partsDamageTiers[0]];
                const selectedDesignPartIndex = topDamageTierParts.indexOf(selectedDesignPart);
                if (selectedDesignPartIndex > -1 && topDamageTierParts.length === 1) {
                    designPartMaxDamageDiff = (partsDamageTiers.length > 1 ? partsDamageTiers[1] : 0) - maxDamage;
                }
            }

            const designPartAP = selectedDesignPart[BOT_PART_PROPERTIES.actionPoints] || 0;

            designPartDiff = {
                totalAP: designPartAP > 0 && -designPartAP,
                totalPower: -selectedDesignPart[BOT_PART_PROPERTIES.power] || null,
                totalWeight: -selectedDesignPart[BOT_PART_PROPERTIES.weight] || null,
                maxDamage: designPartMaxDamageDiff,
            };
        }

        return { APSummary, vitalityStats, libraryPartDiff, designPartDiff };
    }, [placedParts, selectedLibraryPart, selectedDesignPart]);

    const { APSummary, vitalityStats, libraryPartDiff, designPartDiff } = calculateStats();
    const { totalPower, totalWeight, maxDamage } = vitalityStats;
    const isDesignValid = APSummary.startsWith("Can fire weapon up to") && totalPower >= 0 && totalWeight >= 0 && maxDamage > 0;

    return { isDesignValid, APSummary, vitalityStats, libraryPartDiff, designPartDiff };
}
