import React from "react";
import { SpinnerButton, SpinnerButtonState } from "../SpinnerButton";
import { Button, ButtonType } from "../Button";

interface ControlsPaneButtonProps {
    canUse: boolean;
    handleClick?: () => any;
    handleResult?: (result) => void;
    isDisabled: boolean;
    disabledTooltip?: string;
}

interface ControlsPaneProps {
    selectedSlot: number;
    isSlotSelectionEnabled: boolean;
    onNewSlotSelected: (slot: number) => void;
    saveButtonProps: ControlsPaneButtonProps;
    tryInBattleButtonProps: ControlsPaneButtonProps;
    enterTournamentButtonProps: ControlsPaneButtonProps;
    exitTournamentButtonProps: ControlsPaneButtonProps;
    clearButtonProps: ControlsPaneButtonProps;
    copyButtonProps: ControlsPaneButtonProps;
    pasteButtonProps: ControlsPaneButtonProps;
}

export const ControlsPane: React.FC<ControlsPaneProps> = ({
    selectedSlot,
    isSlotSelectionEnabled,
    onNewSlotSelected,
    saveButtonProps,
    tryInBattleButtonProps,
    enterTournamentButtonProps,
    exitTournamentButtonProps,
    clearButtonProps,
    copyButtonProps,
    pasteButtonProps,
}) => {
    const renderSaveButtonContent = (state: SpinnerButtonState) => {
        if (state === SpinnerButtonState.Default) {
            return "Save";
        } else if (state === SpinnerButtonState.Spinning) {
            return "Saving...";
        } else if (state === SpinnerButtonState.Finished) {
            return "Saved!";
        } else if (state === SpinnerButtonState.Error) {
            return "FAILED !!!";
        } else {
            throw new Error("Unexpected SpinnerButtonState value: " + state);
        }
    };

    const renderEnterTournamentButtonContent = (state: SpinnerButtonState) => {
        if (state === SpinnerButtonState.Default) {
            return "Enter Tournament";
        } else if (state === SpinnerButtonState.Spinning) {
            return "Entering...";
        } else if (state === SpinnerButtonState.Finished) {
            return "Tournament entered!";
        } else if (state === SpinnerButtonState.Error) {
            return "FAILED !!!";
        } else {
            throw new Error("Unexpected SpinnerButtonState value: " + state);
        }
    };

    const renderExitTournamentButtonContent = (state: SpinnerButtonState) => {
        if (state === SpinnerButtonState.Default) {
            return "Exit Tournament";
        } else if (state === SpinnerButtonState.Spinning) {
            return "Exiting...";
        } else if (state === SpinnerButtonState.Finished) {
            return "Tournament exited!";
        } else if (state === SpinnerButtonState.Error) {
            return "FAILED !!!";
        } else {
            throw new Error("Unexpected SpinnerButtonState value: " + state);
        }
    };

    const renderCopyButtonContent = (state: SpinnerButtonState) => {
        if (state === SpinnerButtonState.Default) {
            return "Copy";
        } else if (state === SpinnerButtonState.Finished) {
            return "Copied!";
        } else {
            throw new Error("Unexpected SpinnerButtonState value: " + state);
        }
    };

    return (
        <div className="flex items-center justify-between p-2 bg-[#222] border-b border-[#444] sticky top-0 z-[100]">
            <div className="flex gap-2.5 items-center">
                <select
                    value={selectedSlot.toString()}
                    onChange={(e) => onNewSlotSelected(parseInt(e.target.value, 10))}
                    className="p-[7px] bg-[#333] text-white border border-[#555] rounded-[3px] disabled:bg-gray-600 disabled:text-gray-400 disabled:cursor-not-allowed"
                    disabled={!isSlotSelectionEnabled}
                >
                    <option value="1">Slot 1</option>
                    <option value="2">Slot 2</option>
                    <option value="3">Slot 3</option>
                    <option value="4">Slot 4</option>
                    <option value="5">Slot 5</option>
                </select>
                {saveButtonProps.canUse && <SpinnerButton
                    handleClick={saveButtonProps.handleClick}
                    handleResult={saveButtonProps.handleResult}
                    buttonType={ButtonType.Blue}
                    isDisabled={saveButtonProps.isDisabled}
                    tooltip={saveButtonProps.isDisabled ? saveButtonProps.disabledTooltip : undefined}
                >
                    {renderSaveButtonContent}
                </SpinnerButton>}
                {clearButtonProps.canUse && <Button
                    handleClick={clearButtonProps.handleClick}
                    buttonType={ButtonType.Red}
                >
                    Clear
                </Button>}
                {copyButtonProps.canUse && <SpinnerButton
                    handleClick={copyButtonProps.handleClick}
                    handleResult={copyButtonProps.handleResult}
                    buttonType={ButtonType.Gold}>
                    {renderCopyButtonContent}
                </SpinnerButton>}
                {pasteButtonProps.canUse && <Button
                    handleClick={pasteButtonProps.handleClick}
                    buttonType={ButtonType.Gold}
                    isDisabled={pasteButtonProps.isDisabled}
                    tooltip={pasteButtonProps.isDisabled ? pasteButtonProps.disabledTooltip : undefined}>
                    Paste
                </Button>}
            </div>
            <div className="flex gap-2.5 items-center">
                {tryInBattleButtonProps.canUse && (
                    <Button
                        handleClick={tryInBattleButtonProps.handleClick}
                        buttonType={ButtonType.Green}
                        isDisabled={tryInBattleButtonProps.isDisabled}
                        tooltip={tryInBattleButtonProps.isDisabled ? tryInBattleButtonProps.disabledTooltip : undefined}
                    >
                        Try in Battle
                    </Button>
                )}
                {enterTournamentButtonProps.canUse && (
                    <SpinnerButton
                        handleClick={enterTournamentButtonProps.handleClick}
                        handleResult={enterTournamentButtonProps.handleResult}
                        buttonType={ButtonType.Gold}
                        isDisabled={enterTournamentButtonProps.isDisabled}
                        tooltip={enterTournamentButtonProps.isDisabled ? enterTournamentButtonProps.disabledTooltip : undefined}
                    >
                        {renderEnterTournamentButtonContent}
                    </SpinnerButton>
                )}
                {exitTournamentButtonProps.canUse && (
                    <SpinnerButton
                        handleClick={exitTournamentButtonProps.handleClick}
                        handleResult={exitTournamentButtonProps.handleResult}
                        buttonType={ButtonType.Red}
                    >
                        {renderExitTournamentButtonContent}
                    </SpinnerButton>
                )}
            </div>
        </div>
    );
};
