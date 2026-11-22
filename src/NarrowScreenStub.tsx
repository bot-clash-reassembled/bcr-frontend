import React from "react";

interface NarrowScreenStubProps {
    subheader: string
    children: React.ReactNode;
}

export const NarrowScreenStub: React.FC<NarrowScreenStubProps> = ({
    subheader,
    children,
}) => {
    return (
        <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
            <h1 className="text-6xl font-black mb-4 tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-[#ff4757] via-[#cda314] to-[#2ed573] uppercase animate-pulse">
                {children}
            </h1>
            <div className="h-1 w-24 bg-gradient-to-r from-[#ff4757] to-[#2ed573] mb-6 rounded-full" />
            <p className="text-gray-400 font-mono text-sm uppercase tracking-[0.2em] max-w-[250px]">
                {subheader}
            </p>
        </div>
    );
};
