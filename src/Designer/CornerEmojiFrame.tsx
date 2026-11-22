import React, { useId, useMemo } from 'react';

export interface CornerEmojiFrameProps extends React.HTMLAttributes<HTMLDivElement> {
    /**
     * Solid color for the frame, corner triangle, and emoji shading.
     * Accepts hex (#ff4757, #3498db), rgb(), rgba(), hsl(), or standard CSS color names.
     * Default: '#3498db'
     */
    color?: string;

    /**
     * Emoji character to render in the left lower triangle corner.
     */
    emoji?: string;

    /**
     * Size (width & height) of the square frame.
     * Numbers are treated as pixels; strings can be any valid CSS dimension ('80px', '100%', '5rem').
     */
    size?: number | string;

    /**
     * Thickness of the thin frame border in SVG coordinate space (0-100 scale).
     * Default: 1.5
     */
    borderWidth?: number;

    /**
     * Size of the corner triangle as a percentage of the frame (0-100).
     * Default: 48
     */
    cornerSize?: number;

    /**
     * Background color for the interior of the frame when no children are provided.
     * Default: 'transparent'
     */
    backgroundColor?: string;

    /**
     * Whether the emoji should be grayscaled with the frame color used for shades.
     * Default: true
     */
    grayscaleShades?: boolean;

    /**
     * Additional CSS classes for the outer container.
     */
    className?: string;

    /**
     * Additional inline styles for the outer container.
     */
    style?: React.CSSProperties;

    /**
     * Optional content to be rendered inside the frame (e.g. PartCanvas, images, icons).
     */
    children?: React.ReactNode;
}

/**
 * Converts any CSS color string into normalized [r, g, b] values in range [0, 1].
 * Supports Hex, RGB, HSL, named colors, and is safe for SSR/Node environments.
 */
export function parseColorToRgb(color: string): [number, number, number] {
    if (!color || typeof color !== 'string') {
        return [0.2, 0.6, 0.86]; // Default fallback blue (#3498db)
    }

    const trimmed = color.trim().toLowerCase();

    // 1. Hex format (#rgb, #rgba, #rrggbb, #rrggbbaa)
    if (trimmed.startsWith('#')) {
        const hex = trimmed.slice(1);
        if (hex.length === 3 || hex.length === 4) {
            const r = parseInt(hex[0] + hex[0], 16) / 255;
            const g = parseInt(hex[1] + hex[1], 16) / 255;
            const b = parseInt(hex[2] + hex[2], 16) / 255;
            if (!isNaN(r) && !isNaN(g) && !isNaN(b)) return [r, g, b];
        } else if (hex.length >= 6) {
            const r = parseInt(hex.slice(0, 2), 16) / 255;
            const g = parseInt(hex.slice(2, 4), 16) / 255;
            const b = parseInt(hex.slice(4, 6), 16) / 255;
            if (!isNaN(r) && !isNaN(g) && !isNaN(b)) return [r, g, b];
        }
    }

    // 2. rgb/rgba format
    const rgbMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (rgbMatch) {
        const r = Math.min(255, Math.max(0, parseInt(rgbMatch[1], 10))) / 255;
        const g = Math.min(255, Math.max(0, parseInt(rgbMatch[2], 10))) / 255;
        const b = Math.min(255, Math.max(0, parseInt(rgbMatch[3], 10))) / 255;
        return [r, g, b];
    }

    // 3. Named colors dictionary for fast lookup
    const NAMED_COLORS: Record<string, [number, number, number]> = {
        red: [1, 0, 0],
        green: [0, 0.502, 0],
        blue: [0, 0, 1],
        yellow: [1, 1, 0],
        gold: [1, 0.843, 0],
        cyan: [0, 1, 1],
        magenta: [1, 0, 1],
        purple: [0.502, 0, 0.502],
        pink: [1, 0.753, 0.796],
        orange: [1, 0.647, 0],
        lime: [0, 1, 0],
        teal: [0, 0.502, 0.502],
        white: [1, 1, 1],
        black: [0, 0, 0],
        gray: [0.502, 0.502, 0.502],
        grey: [0.502, 0.502, 0.502],
        transparent: [0, 0, 0],
    };

    if (NAMED_COLORS[trimmed]) {
        return NAMED_COLORS[trimmed];
    }

    // 4. Browser DOM Canvas computation for arbitrary CSS colors (HSL, CSS keywords)
    if (typeof document !== 'undefined') {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 1;
            canvas.height = 1;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.fillStyle = trimmed;
                const computed = ctx.fillStyle;
                if (computed.startsWith('#')) {
                    return parseColorToRgb(computed);
                }
                const match = computed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
                if (match) {
                    return [
                        parseInt(match[1], 10) / 255,
                        parseInt(match[2], 10) / 255,
                        parseInt(match[3], 10) / 255,
                    ];
                }
            }
        } catch {
            // fallback
        }
    }

    return [0.2, 0.6, 0.86];
}

/**
 * Solid color thin square frame with the left lower corner filled with a matching triangle,
 * and an optional emoji in the corner grayscaled with the frame color used for shades.
 */
export const CornerEmojiFrame: React.FC<CornerEmojiFrameProps> = ({
    color = '#3498db',
    emoji,
    size,
    borderWidth = 1.5,
    cornerSize = 48,
    backgroundColor = 'transparent',
    grayscaleShades = true,
    className = '',
    style = {},
    children,
    ...restProps
}) => {
    const rawId = useId();
    const filterId = useMemo(() => `corner-emoji-filter-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`, [rawId]);

    const [r, g, b] = useMemo(() => parseColorToRgb(color), [color]);

    // Color matrix mapping emoji grayscale luminance (0.2126R + 0.7152G + 0.0722B) to frame color shades
    const matrixValues = useMemo(() => {
        return `
            ${(0.2126 * r).toFixed(4)} ${(0.7152 * r).toFixed(4)} ${(0.0722 * r).toFixed(4)} 0 0
            ${(0.2126 * g).toFixed(4)} ${(0.7152 * g).toFixed(4)} ${(0.0722 * g).toFixed(4)} 0 0
            ${(0.2126 * b).toFixed(4)} ${(0.7152 * b).toFixed(4)} ${(0.0722 * b).toFixed(4)} 0 0
            0 0 0 1 0
        `.trim().replace(/\s+/g, ' ');
    }, [r, g, b]);

    const cx = cornerSize * 0.28;
    const cy = 100 - cornerSize * 0.28;
    const fontSize = cornerSize * 0.3;

    const containerStyle: React.CSSProperties = {
        width: typeof size === 'number' ? `${size}px` : size,
        height: typeof size === 'number' ? `${size}px` : size,
        aspectRatio: '1 / 1',
        ...style,
    };

    return (
        <div
            className={`relative inline-flex items-center justify-center overflow-hidden ${className}`}
            style={containerStyle}
            {...restProps}
        >
            {children && (
                <div className="absolute inset-0 w-full h-full flex items-center justify-center">
                    {children}
                </div>
            )}
            <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                xmlns="http://www.w3.org/2000/svg"
            >
                {grayscaleShades && (
                    <defs>
                        <filter id={filterId} colorInterpolationFilters="sRGB">
                            <feColorMatrix type="matrix" values={matrixValues} />
                        </filter>
                    </defs>
                )}
                {/* Thin square frame border */}
                <rect
                    x={borderWidth / 2}
                    y={borderWidth / 2}
                    width={100 - borderWidth}
                    height={100 - borderWidth}
                    fill={children ? 'none' : backgroundColor}
                    stroke={color}
                    strokeWidth={borderWidth}
                />
                {/* Left lower corner filled triangle */}
                <polygon
                    points={`0,100 0,${100 - cornerSize} ${cornerSize},100`}
                    fill={color}
                />
                {/* Tinted corner emoji */}
                {emoji && (
                    <text
                        x={cx}
                        y={cy}
                        fontSize={fontSize}
                        filter={grayscaleShades ? `url(#${filterId})` : undefined}
                        textAnchor="middle"
                        dominantBaseline="central"
                        style={{ userSelect: 'none' }}
                    >
                        {emoji}
                    </text>
                )}
            </svg>
        </div>
    );
};

export default CornerEmojiFrame;
