import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { Loader } from "./Loader";
import { ApiDesign, ApiParticipation, ApiUser, LOCAL_STORAGE_KEYS, SESSION_STORAGE_KEYS } from "./types";

interface InitProps {
    currentUserInitialized: boolean;
    currentUser: ApiUser;
}

export const Init: React.FC<InitProps> = ({
    currentUserInitialized,
    currentUser,
}) => {
    const [initInProgress, setInitInProgress] = useState(true);
    const [initAuthFailed, setInitAuthFailed] = useState(false);

    const location = useLocation();
    const navigate = useNavigate();
    const initStarted = useRef(false);

    useEffect(() => {
        if (!currentUserInitialized) return;
        if (initStarted.current) return;
        initStarted.current = true;

        setInitInProgress(true);
        let loadTasksCount = 0;

        const fetchAppLoadData = async (
            callable: () => Promise<void>,
            errorMessage: string
        ) => {
            loadTasksCount++;
            try {
                await callable();
                loadTasksCount--;
                if (loadTasksCount === 0) setInitInProgress(false);
            } catch (err) {
                console.error(errorMessage, err);
            }
        };

        const fetchPartsRegistry = async () => await fetchAppLoadData(
            async () => {
                const res = await fetch('/api/v1/parts');
                const data = await res.json();
                localStorage.setItem(LOCAL_STORAGE_KEYS.partsRegistry, JSON.stringify(data));
            },
            'Failed to fetch parts registry: ',
        );

        const fetchDesignTemplates = async () => await fetchAppLoadData(
            async () => {
                const res = await fetch('/api/v1/design-templates');
                const data = await res.json();
                localStorage.setItem(LOCAL_STORAGE_KEYS.designTemplatesRegistry, JSON.stringify(data));
            },
            'Failed to fetch design templates registry: ',
        );

        const fetchUserDesigns = async () => await fetchAppLoadData(
            async () => {
                const res = await fetch('/api/v1/designs');
                const data = await res.json();
                const currentUserDesignId = sessionStorage.getItem(SESSION_STORAGE_KEYS.currentUserActiveDesignId) !== null
                    ? parseInt(sessionStorage.getItem(SESSION_STORAGE_KEYS.currentUserActiveDesignId), 10)
                    : null;
                const slotsToClear = [1, 2, 3, 4, 5];
                for (const d: ApiDesign of data) {
                    localStorage.setItem(`${LOCAL_STORAGE_KEYS.designSlot_PREFIX}${d.slot}`, JSON.stringify(d));
                    const designSlotIndex = slotsToClear.indexOf(d.slot);
                    if (designSlotIndex > -1) slotsToClear.splice(designSlotIndex, 1);
                    if (currentUserDesignId && currentUserDesignId === d.id) {
                        localStorage.setItem(LOCAL_STORAGE_KEYS.currentUserActiveDesign, JSON.stringify(d));
                    }
                }
                for (const i: number of slotsToClear) {
                    localStorage.removeItem(`${LOCAL_STORAGE_KEYS.designSlot_PREFIX}${i}`);
                }
                if (data.length === 0 || currentUserDesignId === null) {
                    localStorage.removeItem(LOCAL_STORAGE_KEYS.currentUserActiveDesign);
                }
            },
            "Failed to fetch user's designs: ",
        );

        const fetchUserParticipations = async () => await fetchAppLoadData(
            async () => {
                const res = await fetch('/api/v1/participations');
                if (!res.ok && res.status === 401) {
                    setInitAuthFailed(true);
                    navigate('/login', { replace: true });
                    return;
                }
                const data = await res.json();
                if (data.length > 0) {
                    const participation: ApiParticipation = data[0];
                    localStorage.setItem(LOCAL_STORAGE_KEYS.currentUserParticipation, JSON.stringify(participation));
                    sessionStorage.setItem(SESSION_STORAGE_KEYS.currentUserActiveDesignId, participation.design_id.toString());
                } else {
                    localStorage.removeItem(LOCAL_STORAGE_KEYS.currentUserParticipation);
                    sessionStorage.removeItem(SESSION_STORAGE_KEYS.currentUserActiveDesignId);
                }
                await fetchUserDesigns();
            },
            "Failed to fetch user's participations: ",
        );

        if (currentUser) {
            setTimeout(() => {
                fetchPartsRegistry();
                fetchDesignTemplates();
                fetchUserParticipations();
            }, 1000);
        } else {
            navigate('/login', { replace: true });
        }
    }, [currentUserInitialized]);

    useEffect(() => {
        if (!initInProgress && !initAuthFailed) {
            if (location.pathname === '/') navigate('/dashboard', { replace: true });
        }
    }, [initInProgress, location, initAuthFailed]);

    return initInProgress ? (
        <Loader message="Initializing App" />
    ) : (
        <Outlet />
    );
};
