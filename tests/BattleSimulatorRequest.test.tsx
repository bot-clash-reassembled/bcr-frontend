import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Spaceship } from '../src/BattleSimulator/drawing';
import { useBattleSimulator } from '../src/BattleSimulator/hooks';
import { SESSION_STORAGE_KEYS } from '../src/types';

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));

function renderBattleRequest(isReplay: boolean, fetchImplementation?: typeof fetch) {
    sessionStorage.clear();
    if (isReplay) {
        sessionStorage.setItem(SESSION_STORAGE_KEYS.replayBattle, JSON.stringify({
            id: 42,
            userDesignId: 1,
            opponentDesignId: 2,
            userBotName: 'Alpha',
            opponentBotName: 'Beta',
        }));
    } else {
        sessionStorage.setItem(SESSION_STORAGE_KEYS.tryBattleDesign, JSON.stringify({
            id: 1,
            name: 'Alpha',
            color: '#ff4757',
            slot: 0,
        }));
    }

    const fetchMock = vi.fn(fetchImplementation || ((_input, init) => new Promise((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
    })));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const ship1 = new Spaceship(100, 50, '#ff4757', 1);
    const ship2 = new Spaceship(700, 50, '#2ed573', -1);
    const result = renderHook(() => useBattleSimulator(
        { current: ship1 },
        { current: ship2 },
        isReplay,
        { current: null },
        { current: null },
        { current: { width: 800, height: 600, getContext: () => null } },
        { current: { clientWidth: 800, clientHeight: 600 } },
        vi.fn(),
        vi.fn(),
        vi.fn(),
        true,
    ));

    return { fetchMock, ...result };
}

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('battle simulator requests', () => {
    it.each([
        {
            label: 'simulated battles',
            isReplay: false,
            url: '/api/v1/battles?simulated=true',
            method: 'POST',
        },
        {
            label: 'battle replays',
            isReplay: true,
            url: '/api/v1/battles/42/replay',
            method: 'GET',
        },
    ])('sends and aborts the request for $label', async ({ isReplay, url, method }) => {
        const { fetchMock, unmount } = renderBattleRequest(isReplay);

        await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
        const [requestUrl, requestOptions] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(requestUrl).toBe(url);
        expect(requestOptions.method).toBe(method);
        expect(requestOptions.signal).toBeInstanceOf(AbortSignal);

        if (isReplay) {
            expect(requestOptions.body).toBeUndefined();
        } else {
            expect(requestOptions.headers).toEqual({ 'Content-Type': 'application/json' });
            expect(JSON.parse(requestOptions.body as string)).toEqual({ user_design_id: 1 });
        }

        await act(async () => {
            unmount();
            await Promise.resolve();
        });

        expect(requestOptions.signal?.aborted).toBe(true);
    });

    it('logs genuine request failures but does not log cancellation failures', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        const requestError = new Error('network failed');
        const { unmount } = renderBattleRequest(false, vi.fn().mockRejectedValue(requestError));

        await waitFor(() => expect(consoleError).toHaveBeenCalledWith(requestError));
        unmount();

        consoleError.mockClear();
        const { fetchMock, unmount: unmountCanceledRequest } = renderBattleRequest(false);
        await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
        await act(async () => {
            unmountCanceledRequest();
            await Promise.resolve();
        });

        expect(consoleError).not.toHaveBeenCalled();
    });
});