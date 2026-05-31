import React from 'react';

const Card = ({
  children,
  className = '',
  variant = 'default',
  ...props
}) => {
  const styles = {
    default: 'glass-panel rounded-lg overflow-hidden',
    heavy: 'glass-panel-heavy rounded-lg overflow-hidden',
    outline: 'border border-gray-200 rounded-lg bg-white overflow-hidden shadow-sm',
    glow: 'glass-panel rounded-lg overflow-hidden border border-blue-100 glow-blue',
  };

  return (
    <div className={`${styles[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className = '', ...props }) => (
  <div className={`px-6 py-4 border-b border-brand-border/60 ${className}`} {...props}>
    {children}
  </div>
);

export const CardContent = ({ children, className = '', ...props }) => (
  <div className={`px-6 py-5 ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter = ({ children, className = '', ...props }) => (
  <div className={`px-6 py-4 bg-brand-bg/30 border-t border-brand-border/40 ${className}`} {...props}>
    {children}
  </div>
);

export default Card;
