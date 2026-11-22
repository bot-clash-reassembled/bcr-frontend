import React from "react";

interface ButtonProps {
    handleClick: () => void;
    buttonType: ButtonType;
    auxClassNames?: string;
    isDisabled?: boolean;
    children: React.ReactNode;
    tooltip?: string;
}

export enum ButtonType {
    Blue = "BLUE",
    Gold = "GOLD",
    Red = "RED",
    Green = "GREEN",
}

// NOTE: This is required for Tailwind to generate the CSS classes
const SUPPORTED_BUTTON_COLOR_CLASSES = [
    "bg-[#3498db]",
    "bg-[#cda314]",
    "bg-[#e74c3c]",
    "bg-[#2ecc71]",
    "hover:bg-[#2980b9]",
    "hover:bg-[#b78f11]",
    "hover:bg-[#c0392b]",
    "hover:bg-[#27ae60]",
];

function getButtonBgColor(buttonType: ButtonType): string {
    switch (buttonType) {
        case ButtonType.Blue:
            return "#3498db";
        case ButtonType.Gold:
            return "#cda314";
        case ButtonType.Red:
            return "#e74c3c";
        case ButtonType.Green:
            return "#2ecc71";
        default:
            throw new Error("Unexpected ButtonType value: " + buttonType);
    }
}

function getButtonHoverColor(buttonType: ButtonType): string {
    switch (buttonType) {
        case ButtonType.Blue:
            return "#2980b9";
        case ButtonType.Gold:
            return "#b78f11";
        case ButtonType.Red:
            return "#c0392b";
        case ButtonType.Green:
            return "#27ae60";
        default:
            throw new Error("Unexpected ButtonType value: " + buttonType);
    }
}

export const Button: React.FC<ButtonProps> = ({
    handleClick,
    buttonType,
    auxClassNames,
    isDisabled = false,
    children,
    tooltip,
}) => {
    const baseButtonClassName = `px-[15px] py-[5px] cursor-pointer bg-[${getButtonBgColor(buttonType)}] border-none text-white rounded-[3px] hover:bg-[${getButtonHoverColor(buttonType)}] disabled:bg-gray-600 disabled:text-gray-400 disabled:cursor-not-allowed`;

    return (
        <button
            onClick={handleClick}
            className={auxClassNames ? `${baseButtonClassName} ${auxClassNames}` : baseButtonClassName}
            disabled={isDisabled}
            title={tooltip}
        >
            {children}
        </button>
    );
};
