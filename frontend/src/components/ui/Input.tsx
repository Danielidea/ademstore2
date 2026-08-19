import { forwardRef, type InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", id, ...props }, ref) => {
    const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;

    return (
      <div className="flex flex-col">
        {label && (
          <label htmlFor={inputId} className="mb-1 text-sm font-medium text-slate-700">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={[
            "rounded-md border border-slate-300 px-3 py-2 text-sm transition-colors",
            "focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500/20",
            "disabled:cursor-not-allowed disabled:opacity-50",
            error ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : "",
            className,
          ].join(" ")}
          {...props}
        />
        {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
