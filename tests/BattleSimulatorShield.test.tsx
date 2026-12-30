import { act, render, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Spaceship } from '../src/BattleSimulator/drawing';
import { useBattleSimulator } from '../src/BattleSimulator/hooks';
import { SESSION_STORAGE_KEYS } from '../src/types';

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));

function createSimulator() {
    const ship1 = new Spaceship(100, 50, '#ff4757', 1);
    const ship2 = new Spaceship(700, 50, '#2ed573', -1);
    const ship1Ref = { current: ship1 };
    const ship2Ref = { current: ship2 };
    let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;
    const body = new ReadableStream<Uint8Array>({
        start(controller) {
            streamController = controller;
        },
    });
    const fetchMock = vi.fn().mockResolvedValue({ body });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    let messages: ReactNode[] = [];
    let allMessages: ReactNode[] = [];
    sessionStorage.setItem(SESSION_STORAGE_KEYS.tryBattleDesign, JSON.stringify({
        id: 1,
        name: 'Alpha',
        color: '#ff4757',
        slot: 0,
    }));

    renderHook(() => useBattleSimulator(
        ship1Ref,
        ship2Ref,
        false,
        { current: null },
        { current: null },
        { current: { width: 800, height: 600, getContext: () => null } },
        { current: { clientWidth: 800, clientHeight: 600 } },
        (update: (previous: ReactNode[]) => ReactNode[]) => { messages = update(messages); },
        (update: (previous: ReactNode[]) => ReactNode[]) => { allMessages = update(allMessages); },
        vi.fn(),
        true,
    ));

    const sendRawEvent = async (event: string) => {
        await waitFor(() => expect(fetchMock).toHaveBeenCalled());
        const controller = streamController;
        if (!controller) throw new Error('Battle event stream is not ready');

        await act(async () => {
            controller.enqueue(new TextEncoder().encode(`data: ${event}\n`));
            await new Promise(resolve => setTimeout(resolve, 0));
        });
    };
    const sendEvent = (event: object) => sendRawEvent(JSON.stringify(event));

    return {
        ship1,
        ship2,
        sendEvent,
        sendRawEvent,
        streamController: () => streamController,
        allMessages: () => allMessages,
    };
}

function createCanvasContext() {
    const shieldStrokes: number[] = [];
    const savedStates: { globalAlpha: number, strokeStyle: string }[] = [];
    const context = {
        globalAlpha: 1,
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        lineCap: 'butt',
        shadowColor: '',
        shadowBlur: 0,
        save: vi.fn(() => savedStates.push({ globalAlpha: context.globalAlpha, strokeStyle: context.strokeStyle })),
        restore: vi.fn(() => Object.assign(context, savedStates.pop())),
        translate: vi.fn(),
        scale: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        quadraticCurveTo: vi.fn(),
        closePath: vi.fn(),
        arc: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(() => {
            if (context.strokeStyle === '#57d8ff') shieldStrokes.push(context.globalAlpha);
        }),
        fillRect: vi.fn(),
        strokeRect: vi.fn(),
    };
    return { context: context as unknown as CanvasRenderingContext2D, shieldStrokes };
}

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('battle simulator shields', () => {
    it('updates hit target vitality and shield state and renders shield absorption details', async () => {
        const { ship1, ship2, sendEvent, streamController, allMessages } = createSimulator();
        await sendEvent({
            event_type: 'battle.started',
            oppenent_design: { id: 2, name: 'Beta', color: '#2ed573' },
        });

        await sendEvent({
            event_type: 'shoot.hit',
            event_data: {
                shooter: 'Alpha',
                target: 'Beta',
                weapon: 'Flak Cannon',
                part_hit: 'Engine',
                splash_damage: true,
                damage_absorbed_by_shields: true,
                target_vitality_percentage: 72.5,
                target_shield_ratio: 0.4,
            },
        });

        expect(ship2.targetVitalityRatio).toBe(72.5);
        expect(ship2.shieldRatio).toBe(0.4);
        expect(ship1.lasers).toHaveLength(1);

        await sendEvent({
            event_type: 'shoot.hit',
            event_data: {
                shooter: 'Alpha',
                target: 'Beta',
                weapon: 'Flak Cannon',
                part_hit: 'Engine',
            },
        });
        expect(ship2.shieldRatio).toBe(0.4);

        const { container } = render(<>{allMessages().map((message, index) => <div key={index}>{message}</div>)}</>);
        expect(container.children[0]).toHaveTextContent('Bot Alpha HIT Beta into 🛡️Engine using ⚔️Flak Cannon with splash damage 💥 all damage absorbed by shields 🌐 Chance of survival 72.50%');
        expect(container.children[1]).toHaveTextContent('Bot Alpha HIT Beta into 🛡️Engine using ⚔️Flak Cannon');
        expect(container.children[1]).not.toHaveTextContent('absorbed by shields');

        streamController()?.close();
    });

    it('updates either hit target, clamps ratios, and ignores invalid or missed-shot ratios', async () => {
        const { ship1, ship2, sendEvent, sendRawEvent, streamController } = createSimulator();
        await sendEvent({
            event_type: 'battle.started',
            oppenent_design: { id: 2, name: 'Beta', color: '#2ed573' },
        });
        await sendEvent({ event_type: 'battle.new_turn', event_data: { current_turn: 1, bot_shield_ratios: { Alpha: 0.6, Beta: 0.7 } } });
        await sendEvent({ event_type: 'shoot.hit', event_data: { shooter: 'Beta', target: 'Alpha', weapon: 'Laser', part_hit: 'CPU', target_shield_ratio: -0.5 } });
        expect(ship1.shieldRatio).toBe(0);
        expect(ship2.shieldRatio).toBe(0.7);

        await sendEvent({ event_type: 'shoot.hit', event_data: { shooter: 'Beta', target: 'Alpha', weapon: 'Laser', part_hit: 'CPU', target_shield_ratio: 1.5 } });
        expect(ship1.shieldRatio).toBe(1);
        await sendRawEvent('{"event_type":"shoot.hit","event_data":{"shooter":"Beta","target":"Alpha","weapon":"Laser","part_hit":"CPU","target_shield_ratio":1e999}}');
        await sendEvent({ event_type: 'shoot.hit', event_data: { shooter: 'Beta', target: 'Alpha', weapon: 'Laser', part_hit: 'CPU', target_shield_ratio: '0.2' } });
        await sendEvent({ event_type: 'shoot.missing', event_data: { shooter: 'Beta', target: 'Alpha', weapon: 'Laser', target_shield_ratio: 0 } });
        expect(ship1.shieldRatio).toBe(1);
        expect(ship2.shieldRatio).toBe(0.7);

        streamController()?.close();
    });

    it('updates, retains, depletes, restores, and clears streamed bot shield ratios', async () => {
        const { ship1, ship2, sendEvent, streamController } = createSimulator();
        expect(ship1.shieldRatio).toBe(0);
        expect(ship2.shieldRatio).toBe(0);

        await sendEvent({
            event_type: 'battle.started',
            oppenent_design: { id: 2, name: 'Beta', color: '#2ed573' },
        });
        await waitFor(() => expect(ship2.name).toBe('Beta'));

        const expectRatios = async (alpha: number, beta: number) => {
            await waitFor(() => {
                expect(ship1.shieldRatio).toBe(alpha);
                expect(ship2.shieldRatio).toBe(beta);
            });
        };

        await sendEvent({ event_type: 'battle.new_turn', event_data: { current_turn: 1, bot_shield_ratios: { Alpha: 1, Beta: 0.6 } } });
        await expectRatios(1, 0.6);
        await sendEvent({ event_type: 'battle.new_turn', event_data: { current_turn: 2 } });
        await expectRatios(1, 0.6);
        await sendEvent({ event_type: 'battle.new_turn', event_data: { current_turn: 3, bot_shield_ratios: { Alpha: 0.35 } } });
        await expectRatios(0.35, 0.6);
        await sendEvent({ event_type: 'battle.new_turn', event_data: { current_turn: 4, bot_shield_ratios: { Alpha: 1.5, Beta: '0.3' } } });
        await expectRatios(1, 0.6);
        await sendEvent({ event_type: 'battle.new_turn', event_data: { current_turn: 5, bot_shield_ratios: { Alpha: 0, Beta: 0 } } });
        await expectRatios(0, 0);
        await sendEvent({ event_type: 'battle.new_turn', event_data: { current_turn: 6, bot_shield_ratios: { Alpha: 0.8, Beta: 1 } } });
        await expectRatios(0.8, 1);
        await sendEvent({ event_type: 'bot.defeated', event_data: { defeated: 'Alpha' } });
        await expectRatios(0, 1);
        await sendEvent({ event_type: 'battle.finished', event_data: { is_tie: true } });
        await expectRatios(0, 0);

        streamController()?.close();
    });

    it('draws a forward-facing shield arc with opacity matching capacity and omits it at zero', () => {
        const ship = new Spaceship(100, 50, '#ff4757', 1);
        const { context, shieldStrokes } = createCanvasContext();

        ship.shieldRatio = 1;
        ship.draw(context);
        expect(shieldStrokes).toEqual([1]);
        expect(context.arc).toHaveBeenCalledWith(0, 0, 45, -Math.PI / 3, Math.PI / 3);

        ship.shieldRatio = 0.25;
        ship.draw(context);
        expect(shieldStrokes).toEqual([1, 0.015625]);
        expect(context.globalAlpha).toBe(1);

        ship.shieldRatio = 0;
        ship.draw(context);
        expect(shieldStrokes).toEqual([1, 0.015625]);
    });

    it('mirrors the forward-facing shield arc with the right-hand ship', () => {
        const ship = new Spaceship(700, 50, '#2ed573', -1);
        const { context } = createCanvasContext();

        ship.shieldRatio = 1;
        ship.draw(context);

        expect(context.scale).toHaveBeenCalledWith(-1, 1);
        expect(context.arc).toHaveBeenCalledWith(0, 0, 45, -Math.PI / 3, Math.PI / 3);
        expect(vi.mocked(context.scale).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(context.arc).mock.invocationCallOrder[1]);
    });
});