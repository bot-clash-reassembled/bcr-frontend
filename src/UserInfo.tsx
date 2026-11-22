import React from 'react';
import { ApiUser, LOCAL_STORAGE_KEYS } from "./types";
import { ButtonType } from "./Button";
import { SpinnerButton, SpinnerButtonState, fetchApiReponse } from "./SpinnerButton";

interface UserInfoProps {
    currentUser: ApiUser;
    resetCurrentUser: () => void;
}

export const UserInfo: React.FC<UserInfoProps> = ({
    currentUser,
    resetCurrentUser,
}) => {
    const handleLogoutClick = async () => {
        return await fetchApiReponse(
            () => fetch('/api/v1/auth/logout', { method: 'POST' }),
            'logging out',
            false,
        );
    };

    const handleLogoutResult = () => {
        resetCurrentUser();
        window.location.reload();
    };

    const renderLogoutButtonContent = (state: SpinnerButtonState) => {
        if (state === SpinnerButtonState.Default) {
            return "Logout";
        } else if (state === SpinnerButtonState.Spinning) {
            return "Logging out...";
        } else if (state === SpinnerButtonState.Finished) {
            return "Logged out!";
        } else if (state === SpinnerButtonState.Error) {
            return "FAILED !!!";
        } else {
            throw new Error("Unexpected SpinnerButtonState value: " + state);
        }
    };

    return !currentUser ? null : (
        <div className="flex gap-3 items-center">
            <span>Logged in as <span className="text-blue-400 font-bold">{currentUser.telegram_username}</span></span>
            <SpinnerButton
                handleClick={handleLogoutClick}
                handleResult={handleLogoutResult}
                buttonType={ButtonType.Red}>
                {renderLogoutButtonContent}
            </SpinnerButton>
        </div>
    );
};
