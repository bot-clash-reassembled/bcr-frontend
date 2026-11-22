import React from "react";

interface LoaderProps {
    message?: string;
}

export const Loader: React.FC<LoaderProps> = ({
    message,
}) => {
    return (
        <div className="flex flex-col items-center justify-center py-24">
            <div className="relative w-24 h-24">
                {/* Outer Glow */}
                <div className="absolute inset-0 bg-blue-500/10 blur-2xl rounded-full animate-pulse"></div>
                {/* Outer Rotating Ring */}
                <div className="absolute inset-0 border-b-2 border-l-2 border-blue-500 rounded-full animate-spin"></div>
                {/* Inner Rotating Ring (Counter-Clockwise) */}
                <div className="absolute inset-4 border-t-2 border-r-2 border-indigo-500 rounded-full animate-[spin_1.5s_linear_infinite_reverse]"></div>
                {/* Core */}
                <div className="absolute inset-8 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-full animate-pulse shadow-[0_0_20px_rgba(96,165,250,0.5)] flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
                </div>
            </div>
            <div className="mt-10 flex flex-col items-center">
                {message && <p className="text-blue-400 font-mono text-xs tracking-[0.3em] uppercase animate-pulse">
                    {message}
                </p>}
                <div className="flex gap-1.5 mt-4">
                    <div className="w-1.5 h-1.5 bg-blue-500/40 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    <div className="w-1.5 h-1.5 bg-blue-500/60 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"></div>
                </div>
            </div>
        </div>
    );
};
