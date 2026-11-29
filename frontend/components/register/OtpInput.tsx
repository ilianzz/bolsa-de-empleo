interface OtpInputProps {
    otp: string;
    onOtpChange: (index: number, value: string) => void;
    onOtpKeyDown: (index: number, e: React.KeyboardEvent) => void;
    otpRefs: React.MutableRefObject<(HTMLInputElement | null)[]>;
    isConfirming: boolean;
}

export const OtpInput = ({ 
    otp, 
    onOtpChange, 
    onOtpKeyDown, 
    otpRefs, 
    isConfirming 
}: OtpInputProps) => {
    return (
        <div className="flex justify-center gap-2">
            {["otp-0", "otp-1", "otp-2", "otp-3", "otp-4", "otp-5"].map((fieldId, i) => (
                <div key={fieldId}>
                    <label htmlFor={`otp-digit-${i}`} className="sr-only">
                        Dígito {i + 1} del código de verificación
                    </label>
                    <input
                        id={`otp-digit-${i}`}
                        ref={el => { otpRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]"
                        maxLength={1}
                        value={otp[i] || ""}
                        onChange={e => onOtpChange(i, e.target.value)}
                        onKeyDown={e => onOtpKeyDown(i, e)}
                        autoComplete="one-time-code"
                        onPaste={e => {
                            e.preventDefault();
                            const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                            // Esta lógica se maneja mejor en el padre o pasando el setOtp
                        }}
                        disabled={isConfirming}
                        className={`size-12 text-center text-lg font-bold border-2 rounded-xl transition-all duration-200
                            ${otp[i] 
                                ? `border-green-400 bg-green-50 text-green-800 shadow-lg shadow-green-200` 
                                : `border-gray-500 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100`
                            }
                            ${isConfirming ? 'opacity-50 cursor-not-allowed' : 'hover:border-gray-400'}
                            focus:outline-none
                        `}
                    />
                </div>
            ))}
        </div>
    );
};
