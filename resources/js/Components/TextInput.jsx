import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export default forwardRef(function TextInput(
    { type = 'text', className = '', isFocused = false, ...props },
    ref,
) {
    const localRef = useRef(null);

    useImperativeHandle(ref, () => ({
        focus: () => localRef.current?.focus(),
    }));

    useEffect(() => {
        if (isFocused) {
            localRef.current?.focus();
        }
    }, [isFocused]);

    return (
        <input
            {...props}
            type={type}
            className={
                'rounded-xl border-slate-300 bg-white text-slate-800 shadow-sm transition-colors duration-150 placeholder-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 ' +
                className
            }
            ref={localRef}
        />
    );
});
