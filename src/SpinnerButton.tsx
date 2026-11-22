import React, {useState} from "react";
import { Spinner } from "./Spinner";
import { Button, ButtonType } from "./Button";

interface SpinnerButtonProps {
    handleClick?: () => any;
    handleResult: (result) => void;
    buttonType: ButtonType;
    auxClassNames?: string;
    isDisabled?: boolean;
    children: (spinnerState: SpinnerButtonState) => React.ReactNode;
    tooltip?: string;
}

export enum SpinnerButtonState {
    Default = "DEFAULT",
    Spinning = "SPINNING",
    Finished = "FINISHED",
    Error = "ERROR",
}

const BASE_AUX_CLASSNAME = "flex items-center gap-2";

export async function fetchApiReponse(
    getResponseCallable: () => Promise<Response>,
    operationName: string,
    parseBody: boolean = true,
) {
    let errorMessage = null;
    try {
        const response = await getResponseCallable();
        if (response.ok) {
            return parseBody ? await response.json() : null;
        } else {
            errorMessage = `Unsuccessful status code ${response.status} during ${operationName}: ${await response.text()}`;
        }
    } catch (error) {
        console.error(`Error while ${operationName}:`, error);
        throw error;
    }
    if (errorMessage) {
        console.error(errorMessage);
        throw new Error(errorMessage);
    }
}

export const SpinnerButton: React.FC<SpinnerButtonProps> = ({
    handleClick,
    handleResult,
    buttonType,
    auxClassNames,
    isDisabled = false,
    children,
    tooltip,
}) => {
    const [spinnerButtonState, setSpinnerButtonState] = useState(SpinnerButtonState.Default);

    const internalHandleClick = async () => {
        if (!!handleClick) {
            setSpinnerButtonState(SpinnerButtonState.Spinning);
            try {
                const result = await handleClick();
                setTimeout(() => {
                    setSpinnerButtonState(SpinnerButtonState.Finished);
                    setTimeout(() => {
                        setSpinnerButtonState(SpinnerButtonState.Default);
                        handleResult(result);
                    }, 1500);
                }, 1000);
            }
            // NOTE: This suppresses errors' propagation
            catch (error) {
                setSpinnerButtonState(SpinnerButtonState.Error);
                setTimeout(() => setSpinnerButtonState(SpinnerButtonState.Default), 5000);
            }
        } else {
            setSpinnerButtonState(SpinnerButtonState.Finished);
            handleResult();
            setTimeout(() => setSpinnerButtonState(SpinnerButtonState.Default), 1500);
        }
    };

    const isDisabledInternal = isDisabled || spinnerButtonState !== SpinnerButtonState.Default;

    return (
        <Button
            handleClick={internalHandleClick}
            buttonType={buttonType}
            auxClassNames={auxClassNames ? `${BASE_AUX_CLASSNAME} ${auxClassNames}` : BASE_AUX_CLASSNAME}
            isDisabled={isDisabledInternal}
            tooltip={tooltip}>
            {spinnerButtonState === SpinnerButtonState.Spinning && <Spinner />}
            {children(spinnerButtonState)}
        </Button>
    );
};
