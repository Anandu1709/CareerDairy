/**
 * A Button that renders as a Next.js Link (anchor element).
 *
 * Base UI's Button requires nativeButton={false} when the render prop
 * is not a <button>. This wrapper handles that so callers don't have to.
 */
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import type { VariantProps } from "class-variance-authority";
import type { ComponentPropsWithoutRef } from "react";

type LinkButtonProps = ComponentPropsWithoutRef<typeof Link> &
  VariantProps<typeof buttonVariants> & {
    children: React.ReactNode;
  };

export function LinkButton({
  href,
  variant,
  size,
  className,
  children,
  ...rest
}: LinkButtonProps) {
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      nativeButton={false}
      render={<Link href={href} {...rest} />}
    >
      {children}
    </Button>
  );
}
