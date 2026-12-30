import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Main } from '../src/Designer/Main';
import { BOT_PART_PROPERTIES, LOCAL_STORAGE_KEYS, Part, SESSION_STORAGE_KEYS } from '../src/types';

vi.mock('../src/hooks', () => ({
  useActiveDesign: () => ({ activeDesign: null, updateActiveDesign: vi.fn(), resetActiveDesign: vi.fn() }),
  useCurrentUserParticipation: () => ({ participation: null, updateParticipation: vi.fn(), resetParticipation: vi.fn() }),
}));

vi.mock('../src/Designer/hooks', () => ({
  useCalculateDesignStats: () => ({
    isDesignValid: false,
    APSummary: {},
    vitalityStats: {},
    libraryPartDiff: null,
    designPartDiff: null,
  }),
}));

vi.mock('../src/Designer/Grid', () => ({
  Grid: ({ placedParts, onUseRandomDesignTemplate }) => (
    <div>
      <output data-testid="placed-parts">{JSON.stringify(placedParts)}</output>
      <button onClick={onUseRandomDesignTemplate}>Load template</button>
    </div>
  ),
}));

vi.mock('../src/Designer/PartsList', () => ({ PartsList: () => null }));
vi.mock('../src/Designer/DetailsPane', () => ({ DetailsPane: () => null }));
vi.mock('../src/Designer/ControlsPane', () => ({
  ControlsPane: ({ saveButtonProps }) => (
    <output data-testid="save-disabled">{String(saveButtonProps.isDisabled)}</output>
  ),
}));
vi.mock('../src/Designer/DesignerPageHeader', () => ({ DesignerPageHeader: () => null }));
vi.mock('../src/InfoBanner', () => ({ InfoBanner: () => null }));
vi.mock('../src/NarrowScreenStub', () => ({ NarrowScreenStub: () => null }));

const coverage = BOT_PART_PROPERTIES.shieldPointsCoverage;
const shieldMax = BOT_PART_PROPERTIES.shieldPointsMax;
const shieldLeft = BOT_PART_PROPERTIES.shieldPointsLeft;

function createPart(overrides: Record<string, unknown> = {}) {
  return {
    [BOT_PART_PROPERTIES.partNameEn]: 'Part',
    [BOT_PART_PROPERTIES.partDrawingFunction]: 'cpu_v1',
    [BOT_PART_PROPERTIES.partId]: 1,
    [BOT_PART_PROPERTIES.hitPointsMax]: 10,
    [BOT_PART_PROPERTIES.hitPointsLeft]: 10,
    ...overrides,
  } as Part;
}

function renderMain(path = '/designer') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Main />
    </MemoryRouter>,
  );
}

function getRenderedParts(): Record<number, Part> {
  return JSON.parse(screen.getByTestId('placed-parts').textContent || '{}');
}

function initializeStorage() {
  localStorage.clear();
  sessionStorage.clear();
  window.matchMedia = (() => ({ matches: false })) as typeof window.matchMedia;
  localStorage.setItem(LOCAL_STORAGE_KEYS.partsRegistry, JSON.stringify([]));
  localStorage.setItem(LOCAL_STORAGE_KEYS.designTemplatesRegistry, JSON.stringify([]));
}

describe('Designer shield initialization', () => {
  beforeEach(initializeStorage);

  it('initializes shield coverage when loading a saved slot', async () => {
    const shield = createPart({ [coverage]: 6 });
    const coveredPart = createPart({ [BOT_PART_PROPERTIES.partId]: 2 });
    localStorage.setItem(`${LOCAL_STORAGE_KEYS.designSlot_PREFIX}1`, JSON.stringify({
      id: 12,
      name: 'Saved',
      color: '#ffffff',
      slot: 1,
      parts: { 40: shield, 41: coveredPart },
    }));

    renderMain();

    await waitFor(() => expect(getRenderedParts()[41][shieldLeft]).toBe(6));
    expect(getRenderedParts()[41][shieldMax]).toBe(6);
    expect(screen.getByTestId('save-disabled')).toHaveTextContent('true');
  });

  it('initializes shield coverage when loading a template', async () => {
    const shield = createPart({ [coverage]: 0 });
    const coveredPart = createPart({ [BOT_PART_PROPERTIES.partId]: 2 });
    localStorage.setItem(LOCAL_STORAGE_KEYS.designTemplatesRegistry, JSON.stringify([{
      name: 'Template',
      parts: { 40: shield, 41: coveredPart },
    }]));

    renderMain();
    fireEvent.click(screen.getByRole('button', { name: 'Load template' }));

    await waitFor(() => expect(getRenderedParts()[41][shieldLeft]).toBe(0));
    expect(getRenderedParts()[41][shieldMax]).toBe(0);
  });

  it('preserves depleted shield values from battle-result designs', async () => {
    const shield = createPart({ [coverage]: 6 });
    const coveredPart = createPart({
      [BOT_PART_PROPERTIES.partId]: 2,
      [shieldMax]: 6,
      [shieldLeft]: 1,
    });
    sessionStorage.setItem(`${SESSION_STORAGE_KEYS.battleResultDesign_PREFIX}left`, JSON.stringify({
      id: 12,
      name: 'Battle result',
      color: '#ffffff',
      slot: 1,
      parts: { 40: shield, 41: coveredPart },
    }));

    renderMain('/designer?exploreBattleResult=left');

    await waitFor(() => expect(getRenderedParts()[41][shieldLeft]).toBe(1));
    expect(getRenderedParts()[41][shieldMax]).toBe(6);
  });
});