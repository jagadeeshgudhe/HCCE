import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const Input = React.forwardRef(({
  label,
  type = 'text',
  placeholder,
  error,
  className = '',
  icon: Icon,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="w-full flex flex-col space-y-1.5">
      {label && (
        <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <div className="absolute left-3.5 text-gray-500 pointer-events-none">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          type={inputType}
          placeholder={placeholder}
          ref={ref}
          className={`w-full bg-white border rounded-md px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 disabled:opacity-50 disabled:cursor-not-allowed ${
            Icon ? 'pl-11' : ''
          } ${
            isPassword ? 'pr-11' : ''
          } ${
            error ? 'border-red-500/80 focus:ring-red-100 focus:border-red-500/80' : 'border-gray-200 hover:border-gray-300'
          } ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            tabIndex="-1"
            className="absolute right-3.5 p-1 rounded-md text-gray-500 hover:text-gray-300 focus:outline-none"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        )}
      </div>
      {error && (
        <span className="text-xs text-red-400 font-mono tracking-wide animate-pulse">
          {error.message || 'Required field'}
        </span>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
