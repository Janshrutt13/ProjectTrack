import {
  useId,
  useState,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ChevronDown } from "lucide-react";
import "./BranchedMenu.css";

export interface BranchedMenuLeaf {
  value: string;
  label: string;
  icon?: ComponentProps<typeof HugeiconsIcon>["icon"];
}
interface BranchedMenuSection {
  label: string;
  children: BranchedMenuLeaf[];
}
interface BranchedMenuProps {
  items: BranchedMenuSection[];
  active: string;
  onSelect: (value: string, item: BranchedMenuLeaf) => void;
  defaultOpen?: number[];
  className?: string;
}

// Adapted from the user-supplied React Bits BranchedMenu.
// Controlled selection keeps the animated branch synchronized with the scroll story.
export function BranchedMenu({
  items,
  active,
  onSelect,
  defaultOpen = [0],
  className = "",
}: BranchedMenuProps) {
  const id = useId();
  const [open, setOpen] = useState(() => new Set(defaultOpen));
  const rowHeight = 44;
  const pad = 6;
  const trunk = 14;
  const radius = 10;
  const endX = 32;
  const rowY = (index: number) => pad + index * rowHeight + rowHeight / 2;
  return (
    <nav
      className={`branched-menu ${className}`}
      aria-label="How it works shortcuts"
      style={{ "--bm-row": `${rowHeight}px` } as CSSProperties}
    >
      {items.map((item, index) => {
        const isOpen = open.has(index);
        const selected = item.children.some((child) => child.value === active);
        const bodyId = `${id}-${index}`;
        const height = pad * 2 + item.children.length * rowHeight;
        return (
          <div
            key={item.label}
            className="branched-menu__section"
            data-open={isOpen ? "" : undefined}
          >
            <button
              type="button"
              className="branched-menu__head"
              aria-expanded={isOpen}
              aria-controls={bodyId}
              onClick={() =>
                setOpen((previous) => {
                  const next = new Set(previous);
                  if (next.has(index)) next.delete(index);
                  else next.add(index);
                  return next;
                })
              }
            >
              {selected && (
                <span
                  className="branched-menu__marker"
                  aria-hidden="true"
                  data-on=""
                />
              )}
              {item.label}
              <ChevronDown size={15} aria-hidden="true" />
            </button>
            <div
              id={bodyId}
              className="branched-menu__body"
              inert={!isOpen}
              aria-hidden={!isOpen}
            >
              <div className="branched-menu__fold">
                <div className="branched-menu__tree" style={{ height }}>
                  <svg
                    className="branched-menu__lines"
                    width={40}
                    height={height}
                    aria-hidden="true"
                  >
                    <path
                      className="branched-menu__base"
                      d={`M ${trunk} 0 V ${rowY(item.children.length - 1) - radius}`}
                    />
                    {item.children.map((child, k) => {
                      const curve = `A ${radius} ${radius} 0 0 0 ${trunk + radius} ${rowY(k)} H ${endX}`;
                      const length =
                        rowY(k) -
                        radius +
                        (Math.PI * radius) / 2 +
                        endX -
                        trunk -
                        radius;
                      return (
                        <g key={child.value}>
                          <path
                            className="branched-menu__base"
                            d={`M ${trunk} ${rowY(k) - radius} ${curve}`}
                          />
                          <path
                            className="branched-menu__reach"
                            d={`M ${trunk} 0 V ${rowY(k) - radius} ${curve}`}
                            style={{
                              strokeDasharray: length,
                              strokeDashoffset:
                                child.value === active ? 0 : length,
                            }}
                          />
                        </g>
                      );
                    })}
                  </svg>
                  {item.children.map((child) => (
                    <a
                      key={child.value}
                      href={`#${child.value}`}
                      className="branched-menu__item"
                      aria-current={child.value === active ? "step" : undefined}
                      data-active={child.value === active ? "" : undefined}
                      tabIndex={isOpen ? 0 : -1}
                      onClick={(event) => {
                        if (
                          event.ctrlKey ||
                          event.metaKey ||
                          event.shiftKey ||
                          event.altKey
                        )
                          return;
                        event.preventDefault();
                        event.stopPropagation();
                        onSelect(child.value, child);
                      }}
                    >
                      {child.icon && (
                        <HugeiconsIcon
                          icon={child.icon}
                          size={16}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                      )}
                      <span className="branched-menu__label">
                        {child.label}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
