import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button font-display inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-semibold tracking-[0.08em] uppercase whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-60 disabled:saturate-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-[linear-gradient(180deg,var(--gold-soft),var(--gold)_55%,#a8862a)] text-night shadow-[inset_0_1px_0_rgb(255_255_255/0.55),0_3px_0_#7a611c] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.55),0_3px_0_#7a611c,0_0_18px_rgb(212_175_55/0.4)]",
        outline:
          "border-gold/70 bg-black/40 text-gold-soft hover:bg-gold/10 hover:shadow-[0_0_14px_rgb(212_175_55/0.3)] aria-expanded:bg-gold/10",
        secondary:
          "border-gold/60 bg-velvet text-ivory shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_3px_0_#2c060c] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_3px_0_#2c060c,0_0_14px_rgb(212_175_55/0.25)]",
        ghost: "text-gold-soft hover:bg-gold/10 aria-expanded:bg-gold/10",
        destructive:
          "border-neon-red/70 bg-neon-red/10 text-neon-red-text hover:bg-neon-red/20 focus-visible:ring-neon-red/30",
        link: "text-gold-soft normal-case tracking-normal underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-11 gap-2 px-5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-14 gap-2 px-8 text-lg has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-11",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-14",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
