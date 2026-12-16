export default function PrimaryButton({
    className = '',
    disabled,
    children,
    ...props
}) {
    return (
        <button
            {...props}
            className={
                `inline-flex items-center justify-center rounded-xl border border-transparent bg-[#0C4A9E] px-5 py-2.5 text-sm font-bold tracking-wide text-white shadow-sm transition-all duration-200 hover:bg-[#093570] active:bg-[#072856] focus:outline-none focus:ring-2 focus:ring-[#0C4A9E] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                    disabled && 'opacity-50'
                } ` + className
            }
            disabled={disabled}
        >
            {children}
        </button>
    );
}
