export default function ApplicationLogo({
    className = 'h-10 w-auto',
    variant = 'emblem', // 'emblem' | 'horizontal'
    showText = false,
    textClassName = 'text-slate-900',
    ...props
}) {
    if (variant === 'horizontal') {
        return (
            <img
                src="/images/logo_lalampah_horizontal.png"
                alt="Lalampah Transit Bandung"
                className={`object-contain ${className}`}
                onError={(e) => {
                    // Fallback to text + svg if image fails
                    e.currentTarget.style.display = 'none';
                }}
                {...props}
            />
        );
    }

    if (!showText) {
        return (
            <img
                src="/images/logo_lalampah.png"
                alt="Lalampah Logo"
                className={`object-contain ${className}`}
                {...props}
            />
        );
    }

    return (
        <div className={`inline-flex items-center gap-3 ${props.containerClassName || ''}`}>
            <img
                src="/images/logo_lalampah.png"
                alt="Lalampah Logo"
                className={`object-contain ${className}`}
                {...props}
            />

            <div className="flex flex-col text-left">
                <div className="flex items-center gap-1.5">
                    <span className={`text-xl font-black tracking-tight font-sans ${textClassName}`}>
                        LALAMPAH
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#0C4A9E]/10 text-[#0C4A9E] tracking-wide">
                        BANDUNG
                    </span>
                </div>
                <span className="text-[9px] font-semibold tracking-wider text-slate-500 uppercase -mt-0.5">
                    Layanan Lacak Mobilitas Pangangkutan Harian
                </span>
            </div>
        </div>
    );
}
