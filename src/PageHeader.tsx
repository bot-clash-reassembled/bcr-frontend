import React from "react";

interface PageHeaderProps {
    header: string;
    buttonCaption: string;
    buttonIcon: PageHeaderButtonIcon;
    onButtonClick: () => void;
    auxClassNames?: string;
    children: React.ReactNode;
}

export enum PageHeaderButtonIcon {
    Back = "BACK",
    Close = "CLOSE",
}

const BASE_CONTAINER_CLASSNAME = "flex justify-between items-center";

function getButtonIconText(icon: PageHeaderButtonIcon): string {
    switch (icon) {
        case PageHeaderButtonIcon.Back:
            return "←";
        case PageHeaderButtonIcon.Close:
            return "✕";
        default:
            throw new Error("Unexpected PageHeaderButtonIcon value: " + icon);
    }
}

export const PageHeader: React.FC<PageHeaderProps> = ({
    header,
    buttonCaption,
    buttonIcon,
    onButtonClick,
    auxClassNames,
    children,
}) => {
    return (
        <div className={auxClassNames ? `${BASE_CONTAINER_CLASSNAME} ${auxClassNames}` : BASE_CONTAINER_CLASSNAME}>
            <div>
                <h1 className="text-lg sm:text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">
                    {header}
                </h1>
                <div className="text-gray-400 text-sm mt-1">
                    {children}
                </div>
            </div>
            <button
                onClick={onButtonClick}
                className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg border border-gray-700 transition"
            >
                <span>{getButtonIconText(buttonIcon)}</span> {buttonCaption}
            </button>
        </div>
    );
};
