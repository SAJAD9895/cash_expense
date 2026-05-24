import { cn } from '../../lib/utils';

export function Button({ variant = 'primary', className, ...props }) {
  const variants = {
    primary: 'btn-primary',
    outline: 'btn-outline',
    ghost: 'btn-ghost',
    danger: 'btn-danger',
  };
  return <button className={cn(variants[variant] || 'btn-primary', className)} {...props} />;
}
