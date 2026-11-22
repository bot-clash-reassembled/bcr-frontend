import React, { useState } from 'react';

export interface InfoBannerProps {
    storageKey: string;
    title?: string;
    items?: string[];
    children?: React.ReactNode;
    icon?: React.ReactNode;
    className?: string;
    onClose?: () => void;
}

export const InfoBanner: React.FC<InfoBannerProps> = ({
    storageKey,
    title,
    items,
    children,
    icon,
    className = '',
    onClose,
}) => {
    const [isDismissed, setIsDismissed] = useState<boolean>(() => {
        try {
            return localStorage.getItem(storageKey) === 'true';
        } catch {
            return false;
        }
    });

    const handleClose = () => {
        try {
            localStorage.setItem(storageKey, 'true');
        } catch (e) {
            console.error('Failed to save banner dismissal state to localStorage:', e);
        }
        setIsDismissed(true);
        if (onClose) {
            onClose();
        }
    };

    if (isDismissed) {
        return null;
    }

    return (
        <div className={`bg-gradient-to-r from-gray-800/95 via-gray-800 to-gray-800/95 border border-blue-500/30 rounded-xl p-4 sm:p-5 shadow-lg shadow-blue-500/5 relative overflow-hidden backdrop-blur-sm ${className}`}>
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 flex-1">
                    {icon !== undefined ? (
                        icon
                    ) : (
                        <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex-shrink-0 mt-0.5">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                    )}
                    <div className="flex-1">
                        {title && (
                            <h2 className="text-base sm:text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
                                {title}
                            </h2>
                        )}
                        {items && items.length > 0 && (
                            <ul className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm text-gray-300">
                                {items.map((item, index) => (
                                    <li key={index} className="flex items-start gap-2">
                                        <span className="text-blue-400 font-bold select-none text-base leading-5">•</span>
                                        <span className="leading-5">{item}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                        {children}
                    </div>
                </div>
                <button
                    onClick={handleClose}
                    className="text-gray-400 hover:text-white hover:bg-gray-700/60 p-1.5 rounded-lg transition-colors flex-shrink-0 cursor-pointer"
                    title="Dismiss banner"
                    aria-label="Dismiss banner"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
        </div>
    );
};
