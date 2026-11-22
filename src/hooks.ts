import { useEffect, useState } from 'react';
import { ApiDesign, LOCAL_STORAGE_KEYS, ApiParticipation, ApiUser } from "./types";

function initStateFromLocalStorage<StateType>(stateName, lsKey, stateSetter) {
    const storedState = localStorage.getItem(lsKey);
    if (!storedState) {
        stateSetter(null);
        return
    }

    try {
        const parsedState: StateType = JSON.parse(storedState);
        stateSetter(parsedState);
    } catch (e) {
        console.error(`Failed to parse ${stateName}: `, e);
        stateSetter(null);
    }
}

export function useActiveDesign() {
    const [activeDesign, setActiveDesign] = useState<ApiDesign>(null);

    useEffect(() => initStateFromLocalStorage<ApiDesign>(
        "active design",
        LOCAL_STORAGE_KEYS.currentUserActiveDesign,
        setActiveDesign,
    ), []);

    const updateActiveDesign = (data: ApiDesign) => {
        setActiveDesign(data);
        localStorage.setItem(LOCAL_STORAGE_KEYS.currentUserActiveDesign, JSON.stringify(data));
    };

    const resetActiveDesign = () => {
        setActiveDesign(null);
        localStorage.removeItem(LOCAL_STORAGE_KEYS.currentUserActiveDesign);
    };

    return { activeDesign, updateActiveDesign, resetActiveDesign };
}

export function useCurrentUserParticipation() {
    const [participation, setParticipation] = useState<ApiParticipation>(null);

    useEffect(() => initStateFromLocalStorage<ApiParticipation>(
        "current user participation",
        LOCAL_STORAGE_KEYS.currentUserParticipation,
        setParticipation,
    ), []);

    const updateParticipation = (data: ApiParticipation) => {
        setParticipation(data);
        localStorage.setItem(LOCAL_STORAGE_KEYS.currentUserParticipation, JSON.stringify(data));
    };

    const resetParticipation = () => {
        setParticipation(null);
        localStorage.removeItem(LOCAL_STORAGE_KEYS.currentUserParticipation);
    };

    return { participation, updateParticipation, resetParticipation };
}

export function useCurrentUser() {
    const [currentUserInitialized, setCurrentUserInitialized] = useState(false);
    const [currentUser, setCurrentUser] = useState<ApiUser>(null);

    useEffect(() => {
        initStateFromLocalStorage<ApiUser>(
            "current user",
            LOCAL_STORAGE_KEYS.currentUser,
            setCurrentUser,
        );
        setCurrentUserInitialized(true);
    }, []);

    const updateCurrentUser = (data: ApiUser) => {
        setCurrentUser(data);
        localStorage.setItem(LOCAL_STORAGE_KEYS.currentUser, JSON.stringify(data));
    };

    const resetCurrentUser = () => {
        setCurrentUser(null);
        localStorage.removeItem(LOCAL_STORAGE_KEYS.currentUser);
    };

    return { currentUser, currentUserInitialized, updateCurrentUser, resetCurrentUser };
}

export function useScreenWidthAboveThresholdCheck(threshold) {
    const [screenWidthAboveThreshold, setScreenWidthAboveThreshold] = useState<boolean>(() => window.innerWidth > threshold);

    useEffect(() => {
        const mediaQuery = window.matchMedia('(orientation: portrait)');

        const handleOrientationChange = () => {
            setScreenWidthAboveThreshold(window.innerWidth > threshold);
        };

        mediaQuery.addEventListener('change', handleOrientationChange);

        return () => {
            mediaQuery.removeEventListener('change', handleOrientationChange);
        };
    }, []);

    return screenWidthAboveThreshold;
}
