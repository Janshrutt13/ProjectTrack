import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
export const Accordion = AccordionPrimitive.Root;
export function AccordionItem({
  value,
  title,
  children,
}: {
  value: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <AccordionPrimitive.Item value={value} className="faq-item">
      <AccordionPrimitive.Header>
        <AccordionPrimitive.Trigger className="faq-trigger">
          {title}
          <Plus size={19} className="faq-plus" />
        </AccordionPrimitive.Trigger>
      </AccordionPrimitive.Header>
      <AccordionPrimitive.Content className="faq-content">
        <div>{children}</div>
      </AccordionPrimitive.Content>
    </AccordionPrimitive.Item>
  );
}
