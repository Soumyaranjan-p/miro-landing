import * as React from "react";

export type ButtonVariant = "primary" | "secondary";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ variant = "primary", className, ...props }, ref) {
    const variantClass = variant === "primary" ? "btn-primary" : "btn-secondary";
    return (
      <button
        ref={ref}
        type="button"
        className={["btn", variantClass, className].filter(Boolean).join(" ")}
        {...props}
      />
    );
  },
);

export const PrimaryButton = React.forwardRef<
  HTMLButtonElement,
  Omit<ButtonProps, "variant">
>(function PrimaryButton(props, ref) {
  return <Button ref={ref} variant="primary" {...props} />;
});

export const SecondaryButton = React.forwardRef<
  HTMLButtonElement,
  Omit<ButtonProps, "variant">
>(function SecondaryButton(props, ref) {
  return <Button ref={ref} variant="secondary" {...props} />;
});

export default Button;
