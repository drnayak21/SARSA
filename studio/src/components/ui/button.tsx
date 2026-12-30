import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant: "outline";
  size: "icon";
};

export function Button({ variant, size, className, ...props }: Props) {
  return (
    <button
      type="button"
      data-variant={variant}
      data-size={size}
      className={cn("inline-flex size-9 items-center justify-center rounded-md border border-input hover:bg-accent [&_svg]:size-4", className)}
      {...props}
    />
  );
}
