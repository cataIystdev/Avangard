/**
 * Компонент Select (shadcn/ui)
 *
 * Выпадающий список на базе Radix UI Select.
 * Используется для выбора типа канала (TEXT/VOICE).
 *
 * @module components/ui/select
 */

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Корневой компонент Select */
const Select = SelectPrimitive.Root;

/** Группа опций */
const SelectGroup = SelectPrimitive.Group;

/** Значение */
const SelectValue = SelectPrimitive.Value;

/** Триггер (кнопка раскрытия) */
const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      "flex h-10 w-full items-center justify-between rounded-lg border border-border",
      "bg-card text-sm text-foreground",
      "focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary",
      "disabled:cursor-not-allowed disabled:opacity-50",
      "transition-all duration-200 cursor-pointer",
      className
    )}
    style={{ padding: '8px 12px' }}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <ChevronDown style={{ width: '16px', height: '16px', opacity: 0.5 }} />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

/** Контент выпадающего списка */
const SelectContent = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = "popper", ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      className={cn(
        "relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-xl",
        "shadow-xl border border-border",
        className
      )}
      style={{
        backgroundColor: '#1e1f22',
        backdropFilter: 'blur(20px)',
      }}
      position={position}
      {...props}
    >
      <SelectPrimitive.Viewport
        className={cn(
          position === "popper" &&
            "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"
        )}
        style={{ padding: '4px' }}
      >
        {children}
      </SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
));
SelectContent.displayName = SelectPrimitive.Content.displayName;

/** Элемент (опция) списка — выбранный подсвечивается акцентным фоном */
const SelectItem = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-pointer select-none items-center rounded-lg",
      "text-sm text-foreground outline-none",
      "transition-colors duration-150",
      className
    )}
    style={{ padding: '10px 12px' }}
    {...props}
  >
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
};
