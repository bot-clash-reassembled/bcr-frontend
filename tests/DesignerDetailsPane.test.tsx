import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DetailsPane } from '../src/Designer/DetailsPane';
import { DesignVitalityStats } from '../src/Designer/hooks';
import { BOT_PART_PROPERTIES, Part } from '../src/types';

function createPart(overrides: Record<string, unknown> = {}) {
    return {
        [BOT_PART_PROPERTIES.partNameEn]: 'Test weapon',
        [BOT_PART_PROPERTIES.partDescriptionEn]: 'A test part',
        [BOT_PART_PROPERTIES.hitPointsMax]: 100,
        [BOT_PART_PROPERTIES.hitPointsLeft]: 80,
        [BOT_PART_PROPERTIES.shieldPointsMax]: 20,
        [BOT_PART_PROPERTIES.shieldPointsLeft]: 12,
        [BOT_PART_PROPERTIES.shieldPointsCoverage]: 10,
        [BOT_PART_PROPERTIES.shieldPointsRegenRate]: 2,
        [BOT_PART_PROPERTIES.damageHpBase]: 30,
        [BOT_PART_PROPERTIES.damageAffectsPoints]: 'shield',
        [BOT_PART_PROPERTIES.damageSplashFunction]: 'Blast',
        [BOT_PART_PROPERTIES.damageSplashParams]: 2,
        ...overrides,
    } as Part;
}

function renderDetailsPane(hoveredPart: Part, isExploringBattleResult = false) {
    const stats: DesignVitalityStats = {
        totalAP: 1,
        totalPower: 0,
        totalWeight: 0,
        maxDamage: 30,
    };

    return render(
        <DetailsPane
            isExploringBattleResult={isExploringBattleResult}
            hoveredPart={hoveredPart}
            isDesignValid={true}
            APSummary="Can fire weapon up to 1 times per turn"
            vitalityStats={stats}
            partDiff={{ totalAP: 0, totalPower: 0, totalWeight: 0, maxDamage: 0 }}
        />,
    );
}

describe('Designer details pane', () => {
    it('shows design shield properties, shield-only damage, numeric splash range, and damage summary', () => {
        renderDetailsPane(createPart());

        const partDetails = document.querySelector('dl');
        if (!partDetails) throw new Error('Part details were not rendered');
        const properties = within(partDetails);

        expect(properties.getByText('20')).toBeInTheDocument();
        expect(properties.getByText('10')).toBeInTheDocument();
        expect(properties.getByText('2')).toBeInTheDocument();
        expect(properties.getByText('30 (only shields)')).toBeInTheDocument();
        expect(properties.getByText('Blast (2 grid cells)')).toBeInTheDocument();
        expect(properties.queryByText('12 / 20')).not.toBeInTheDocument();
        expect(screen.getByText('Can inflict up to 30 HP of base damage per shot (splash excluded if any)')).toBeInTheDocument();
    });

    it('shows battle-result shield points remaining and labeled splash parameters', () => {
        renderDetailsPane(createPart({
            [BOT_PART_PROPERTIES.damageAffectsPoints]: 'both',
            [BOT_PART_PROPERTIES.damageSplashParams]: { label: 'Adjacent parts' },
        }), true);

        const partDetails = document.querySelector('dl');
        if (!partDetails) throw new Error('Part details were not rendered');
        const properties = within(partDetails);

        expect(properties.getByText('80 / 100')).toBeInTheDocument();
        expect(properties.getByText('12 / 20')).toBeInTheDocument();
        expect(properties.getByText('30')).toBeInTheDocument();
        expect(properties.getByText('Blast (Adjacent parts)')).toBeInTheDocument();
    });
});